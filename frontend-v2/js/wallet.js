/* AevumPay — koneksi wallet (MetaMask / injected provider) via ethers.js v6.
   Tanpa wallet / tanpa alamat kontrak → mode demo (data mock) tetap jalan.
   Tidak pernah meminta atau menyimpan private key. */
(function () {
  "use strict";
  var CFG = window.AEVUMPAY_CONFIG;
  var state = { address: null, balance: null, chainOk: false, connecting: false };
  var listeners = [];

  function emit() { listeners.forEach(function (fn) { try { fn(state); } catch (e) {} }); }
  function onChange(fn) { listeners.push(fn); }
  function short(a) { return a ? a.slice(0, 6) + "…" + a.slice(-4) : ""; }
  function hasWallet() { return typeof window.ethereum !== "undefined"; }
  function hasEthers() { return typeof window.ethers !== "undefined"; }
  function contractReady() { return !!(CFG.contract.address && CFG.contract.address.length === 42); }
  function isRealMode() { return !!(state.address && state.chainOk && contractReady()); }

  function friendlyError(err) {
    var m = String((err && (err.shortMessage || err.message)) || err || "");
    if (/user rejected|denied|rejected the request/i.test(m)) return "Kamu membatalkan di wallet. Tidak ada yang terkirim.";
    if (/insufficient funds/i.test(m)) return "Saldo tidak cukup untuk gas (tQDAY). Ambil dulu dari faucet Aevum.";
    if (/Spend cap exceeded/i.test(m)) return "Batas pengeluaran tautan ini sudah tercapai, pembayaran ditolak kontrak.";
    if (/Link inactive/i.test(m)) return "Tautan ini sudah nonaktif, tidak bisa dibayar.";
    if (/Link does not exist/i.test(m)) return "Tautan tidak ditemukan di kontrak.";
    if (/Total bps/i.test(m)) return "Total pembagian harus tepat 100%.";
    if (/transfer amount exceeds balance|ERC20: transfer/i.test(m)) return "Saldo tUSD8 tidak cukup untuk pembayaran ini.";
    if (/allowance/i.test(m)) return "Izin token belum cukup. Coba lagi, setujui (approve) dulu di wallet.";
    if (/network|chain/i.test(m)) return "Jaringan wallet salah. Pindah ke QDay Aevum (chain 44005) lalu coba lagi.";
    return "Transaksi gagal. Coba lagi — kalau tetap gagal, cek saldo & jaringan di wallet.";
  }

  function readProvider() {
    if (!hasEthers()) return null;
    return new ethers.JsonRpcProvider(CFG.network.rpcUrl, CFG.network.chainId);
  }
  function browserProvider() {
    if (!hasEthers() || !hasWallet()) return null;
    return new ethers.BrowserProvider(window.ethereum);
  }

  async function refreshBalance() {
    if (!state.address || !hasEthers()) return;
    try {
      var p = readProvider();
      var token = new ethers.Contract(CFG.token.address, window.ERC20_ABI, p);
      var bal = await token.balanceOf(state.address);
      state.balance = Number(ethers.formatUnits(bal, CFG.token.decimals));
    } catch (e) { state.balance = null; }
    emit();
  }

  async function ensureChain() {
    if (!hasWallet()) return false;
    try {
      var chainHex = await window.ethereum.request({ method: "eth_chainId" });
      if (parseInt(chainHex, 16) === CFG.network.chainId) { state.chainOk = true; return true; }
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CFG.network.chainIdHex }] });
      } catch (e) {
        if (e && e.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: CFG.network.chainIdHex, chainName: CFG.network.name,
              rpcUrls: [CFG.network.rpcUrl], blockExplorerUrls: [CFG.network.explorerUrl],
              nativeCurrency: CFG.network.nativeCurrency,
            }],
          });
        } else { throw e; }
      }
      var after = await window.ethereum.request({ method: "eth_chainId" });
      state.chainOk = parseInt(after, 16) === CFG.network.chainId;
      return state.chainOk;
    } catch (e) { state.chainOk = false; return false; }
  }

  async function connect() {
    if (!hasWallet()) throw new Error("NO_WALLET");
    if (!hasEthers()) throw new Error("NO_ETHERS");
    state.connecting = true; emit();
    try {
      var accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      state.address = accounts && accounts[0] ? ethers.getAddress(accounts[0]) : null;
      await ensureChain();
      await refreshBalance();
      return state;
    } finally { state.connecting = false; emit(); }
  }

  async function signerContracts() {
    var bp = browserProvider();
    var signer = await bp.getSigner();
    return {
      signer: signer,
      token: new ethers.Contract(CFG.token.address, window.ERC20_ABI, signer),
      pay: contractReady() ? new ethers.Contract(CFG.contract.address, window.AEVUMPAY_ABI, signer) : null,
    };
  }

  async function createLinkOnChain(title, amountHuman, recipients, bps, spendCapHuman) {
    var c = await signerContracts();
    if (!c.pay) throw new Error("NO_CONTRACT");
    var amount = ethers.parseUnits(String(amountHuman), CFG.token.decimals);
    var cap = spendCapHuman ? ethers.parseUnits(String(spendCapHuman), CFG.token.decimals) : 0n;
    var tx = await c.pay.createLink(title, amount, recipients, bps, cap);
    var receipt = await tx.wait();
    var linkId = null;
    try {
      for (var i = 0; i < receipt.logs.length; i++) {
        var parsed = c.pay.interface.parseLog(receipt.logs[i]);
        if (parsed && parsed.name === "LinkCreated") { linkId = parsed.args.linkId.toString(); break; }
      }
    } catch (e) {}
    return { txHash: receipt.hash, linkId: linkId };
  }

  async function payOnChain(linkId) {
    var c = await signerContracts();
    if (!c.pay) throw new Error("NO_CONTRACT");
    var link = await c.pay.getLink(linkId);
    var amount = link.amount;
    var allowance = await c.token.allowance(state.address, CFG.contract.address);
    if (allowance < amount) {
      var atx = await c.token.approve(CFG.contract.address, amount);
      await atx.wait();
    }
    var tx = await c.pay.pay(linkId);
    var receipt = await tx.wait();
    await refreshBalance();
    return { txHash: receipt.hash };
  }

  async function transferToken(toAddress, amountHuman) {
    var c = await signerContracts();
    var amount = ethers.parseUnits(String(amountHuman), CFG.token.decimals);
    var tx = await c.token.transfer(toAddress, amount);
    var receipt = await tx.wait();
    await refreshBalance();
    return { txHash: receipt.hash };
  }

  async function revokeOnChain(linkId) {
    var c = await signerContracts();
    var tx = await c.pay.revokeLink(linkId);
    return { txHash: (await tx.wait()).hash };
  }
  async function setCapOnChain(linkId, capHuman) {
    var c = await signerContracts();
    var cap = capHuman ? ethers.parseUnits(String(capHuman), CFG.token.decimals) : 0n;
    var tx = await c.pay.setSpendCap(linkId, cap);
    return { txHash: (await tx.wait()).hash };
  }

  async function readLinkOnChain(linkId) {
    var p = readProvider();
    if (!p || !contractReady()) return null;
    var c = new ethers.Contract(CFG.contract.address, window.AEVUMPAY_ABI, p);
    var l = await c.getLink(linkId);
    return {
      id: String(linkId), creator: l.creator, title: l.title,
      amount: Number(ethers.formatUnits(l.amount, CFG.token.decimals)),
      spendCap: Number(ethers.formatUnits(l.spendCap, CFG.token.decimals)),
      totalReceived: Number(ethers.formatUnits(l.totalReceived, CFG.token.decimals)),
      active: l.active,
      recipients: l.recipients.map(function (r) { return { address: r.wallet, bps: Number(r.bps), percent: Number(r.bps) / 100 }; }),
      source: "contract",
    };
  }

  if (hasWallet() && window.ethereum.on) {
    window.ethereum.on("accountsChanged", function (accs) {
      state.address = accs && accs[0] ? accs[0] : null;
      if (!state.address) { state.balance = null; state.chainOk = false; }
      else { ensureChain().then(refreshBalance); }
      emit();
    });
    window.ethereum.on("chainChanged", function () { ensureChain().then(function () { emit(); }); });
  }

  window.AevumWallet = {
    state: state, onChange: onChange, short: short, hasWallet: hasWallet,
    contractReady: contractReady, isRealMode: isRealMode, friendlyError: friendlyError,
    connect: connect, ensureChain: ensureChain, refreshBalance: refreshBalance,
    createLinkOnChain: createLinkOnChain, payOnChain: payOnChain, transferToken: transferToken,
    revokeOnChain: revokeOnChain, setCapOnChain: setCapOnChain, readLinkOnChain: readLinkOnChain,
    explorerTx: function (h) { return CFG.network.explorerUrl + "/tx/" + h; },
    explorerAddr: function (a) { return CFG.network.explorerUrl + "/address/" + a; },
  };
})();
