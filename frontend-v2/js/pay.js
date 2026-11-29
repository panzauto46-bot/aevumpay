/* AevumPay — halaman bayar publik (pay.html?link=<id>)
   Sumber data berurutan: kontrak on-chain (bila ter-deploy) → backend API → mock demo.
   Keadaan: memuat / tidak ditemukan / nonaktif / cap tercapai / siap bayar / sukses. */
(function () {
  "use strict";
  var CFG = window.AEVUMPAY_CONFIG, W = window.AevumWallet, API = window.AevumAPI, D = window.AEVUMPAY_DATA;
  var root = document.getElementById("payScroll");
  var params = new URLSearchParams(location.search);
  var linkParam = params.get("link") || params.get("id") || "1";
  var link = null, txState = { phase: "idle", msg: "", hash: null };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function short(a) { return a && a.length > 14 ? a.slice(0, 8) + "…" + a.slice(-6) : (a || ""); }
  function demoMode() { return !W.contractReady(); }

  function mockLink(id) {
    var map = { "1": 0, "2": 1, "3": 2, "lnk-7642": 0, "lnk-5123": 1, "lnk-3413": 2 };
    var i = map[String(id)];
    if (i === undefined) {
      var f = D.links.filter(function (l) { return l.id === id; })[0];
      if (!f) return null; i = D.links.indexOf(f);
    }
    var l = D.links[i];
    return {
      id: String(id), title: l.title, amount: l.amount, spendCap: l.spendCap,
      totalReceived: l.totalReceived, active: l.active, creator: "",
      recipients: l.recipients.map(function (r) { return { address: r.address, name: r.name, percent: r.pct }; }),
      source: "demo",
    };
  }

  async function loadLink() {
    if (W.contractReady() && /^\d+$/.test(linkParam)) {
      try { var on = await W.readLinkOnChain(linkParam); if (on) return on; } catch (e) {}
    }
    try { var b = await API.getLink(linkParam); if (b) { b.source = "backend"; return b; } } catch (e) {}
    return mockLink(linkParam);
  }

  function statusbar() {
    return '<div class="statusbar"><span class="time">1:01</span><span class="island"></span><span class="sicons"></span></div>';
  }
  function walletBar() {
    var s = W.state;
    if (s.address) {
      return '<div class="pay-wallet"><span class="pw-dot"></span><span class="pw-addr">' + esc(W.short(s.address)) + '</span>' +
        '<span class="pw-bal">' + (s.balance != null ? fmt(s.balance) + " tUSD8" : "saldo…") + '</span>' +
        (s.chainOk ? "" : '<button class="pw-switch" id="btnSwitch">Pindah ke Aevum</button>') + "</div>";
    }
    return '<div class="pay-wallet"><span class="pw-addr">Wallet belum terhubung</span></div>';
  }
  function splitRows() {
    return link.recipients.map(function (r) {
      var pct = (r.percent != null ? r.percent : (r.pct != null ? r.pct : (r.bps ? r.bps / 100 : 0)));
      var share = link.amount * pct / 100;
      return '<div class="kv"><span class="k">' + esc(r.name || short(r.address)) + " · " + pct + '%</span><span class="v">' + fmt(share) + " tUSD8</span></div>";
    }).join("");
  }
  function capNote() {
    if (!link.spendCap) return "";
    var pct = Math.min(100, Math.round(link.totalReceived / link.spendCap * 100));
    return '<div class="cap-bar"><div class="cap-fill" style="width:' + pct + '%"></div></div>' +
      '<p class="pay-small">Sudah diterima ' + fmt(link.totalReceived) + " dari batas " + fmt(link.spendCap) + " tUSD8 (" + pct + "%)</p>";
  }
  function stateBox(icon, title, msg, extra) {
    return statusbar() + '<div class="pay-state"><div class="ps-icon">' + icon + "</div><h2>" + esc(title) + "</h2><p>" + esc(msg) + "</p>" + (extra || "") + "</div>";
  }

  function render() {
    if (!link) {
      root.innerHTML = stateBox("?", "Tautan tidak ditemukan", "Tautan pembayaran ini tidak ada atau sudah dihapus. Minta tautan baru ke pengirimnya.",
        '<a class="btn btn-black btn-block" href="index.html">Ke AevumPay</a>');
      return;
    }
    var capReached = link.spendCap > 0 && (link.totalReceived + link.amount > link.spendCap);
    if (!link.active) {
      root.innerHTML = statusbar() + '<div class="pay-main">' + walletBar() +
        '<div class="pay-card yellow"><div class="pc-lbl">Tautan pembayaran</div><h2>' + esc(link.title) + '</h2><div class="pc-amt">$ ' + fmt(link.amount) + ' <span>tUSD8</span></div></div>' +
        '<div class="pay-state inline"><div class="ps-icon">⏸</div><h3>Tautan tidak aktif</h3><p>Pembuat sudah menonaktifkan tautan ini, jadi tidak bisa dibayar lagi.</p></div></div>';
      bind(); return;
    }
    if (capReached) {
      root.innerHTML = statusbar() + '<div class="pay-main">' + walletBar() +
        '<div class="pay-card teal"><div class="pc-lbl">Tautan pembayaran</div><h2>' + esc(link.title) + '</h2><div class="pc-amt">$ ' + fmt(link.amount) + ' <span>tUSD8</span></div></div>' +
        capNote() +
        '<div class="pay-state inline"><div class="ps-icon">⛔</div><h3>Batas tercapai</h3><p>Tautan ini sudah menerima sampai batas maksimumnya. Kontrak menolak pembayaran berikutnya.</p></div></div>';
      bind(); return;
    }
    if (txState.phase === "success") {
      root.innerHTML = '<div class="success-screen" style="min-height:100%"><div class="ck-wrap"><svg class="ck-svg" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 28.5 22 37.5 40 15.5"/></svg></div>' +
        '<div class="s-amt">$ ' + fmt(link.amount) + '</div><div class="s-to">Pembayaran berhasil</div>' +
        '<div class="s-sub">Dana langsung terbagi otomatis ke semua penerima dalam satu transaksi.' +
        (txState.hash ? '<br><a class="s-link" target="_blank" rel="noopener" href="' + W.explorerTx(txState.hash) + '">Lihat di explorer ↗</a>' : (demoMode() ? "<br>(Mode demo — tidak ada transaksi nyata)" : "")) + "</div>" +
        '<div class="s-tap"><a class="s-link" href="index.html">Kembali ke AevumPay</a></div></div>';
      return;
    }
    var s = W.state;
    var busy = txState.phase === "working";
    var payBtn = !s.address
      ? '<button class="btn btn-black btn-block" id="btnConnect" ' + (busy ? "disabled" : "") + ">Hubungkan Wallet</button>" +
        (W.hasWallet() ? "" : '<p class="pay-small center">Belum ada wallet di browser ini. <a target="_blank" rel="noopener" href="https://metamask.io/download/">Pasang MetaMask</a> lalu buka lagi tautan ini.</p>')
      : '<button class="btn btn-black btn-block" id="btnPay" ' + (busy ? "disabled" : "") + ">" + (busy ? '<span class="spinner"></span> ' + esc(txState.msg || "Memproses…") : "Bayar " + fmt(link.amount) + " tUSD8") + "</button>";
    var statusMsg = "";
    if (txState.phase === "error") statusMsg = '<div class="pay-alert err">' + esc(txState.msg) + "</div>";
    if (txState.phase === "working") statusMsg = '<div class="pay-alert info">' + esc(txState.msg) + "</div>";
    if (!s.chainOk && s.address) statusMsg += '<div class="pay-alert err">Jaringan wallet salah. Kamu harus di <b>QDay Aevum (44005)</b>. Ketuk “Pindah ke Aevum” di atas, atau ganti manual di MetaMask.</div>';

    root.innerHTML = statusbar() + '<div class="pay-main">' + walletBar() +
      '<div class="pay-card yellow"><div class="pc-lbl">Tautan pembayaran · AevumPay</div><h2>' + esc(link.title) + '</h2><div class="pc-amt">$ ' + fmt(link.amount) + ' <span>tUSD8</span></div>' +
      '<div class="pc-meta">Testnet Aevum · sekali bayar, langsung terbagi otomatis</div></div>' +
      (demoMode() ? '<div class="pay-alert demo">Mode demo — kontrak belum ter-deploy, pembayaran disimulasikan.</div>' : "") +
      '<div class="pay-section"><h3>Siapa dapat berapa</h3>' + splitRows() + capNote() + "</div>" +
      statusMsg + payBtn +
      '<p class="pay-small center">Bayar = setujui token (approve) lalu kontrak membagi otomatis. Dana tidak pernah mengendap di kontrak.</p>' +
      "</div>";
    bind();
  }

  function bind() {
    var c = document.getElementById("btnConnect");
    if (c) c.addEventListener("click", onConnect);
    var p = document.getElementById("btnPay");
    if (p) p.addEventListener("click", onPay);
    var sw = document.getElementById("btnSwitch");
    if (sw) sw.addEventListener("click", async function () { await W.ensureChain(); render(); });
  }
  async function onConnect() {
    txState = { phase: "working", msg: "Menghubungkan wallet…" }; render();
    try { await W.connect(); txState = { phase: "idle", msg: "" }; }
    catch (e) {
      txState = { phase: "error", msg: e.message === "NO_WALLET" ? "Tidak ada wallet terdeteksi. Pasang MetaMask dulu ya." : W.friendlyError(e) };
    }
    render();
  }
  async function onPay() {
    if (demoMode()) {
      txState = { phase: "working", msg: "Memproses pembayaran (demo)…" }; render();
      setTimeout(function () {
        link.totalReceived += link.amount;
        txState = { phase: "success", msg: "", hash: null }; render();
      }, 900);
      return;
    }
    txState = { phase: "working", msg: "Menunggu persetujuan di wallet…" }; render();
    try {
      txState.msg = "Menyetujui token (approve) + membayar…"; render();
      var r = await W.payOnChain(link.id);
      txState = { phase: "success", msg: "", hash: r.txHash };
    } catch (e) { txState = { phase: "error", msg: W.friendlyError(e) }; }
    render();
  }

  W.onChange(function () { if (txState.phase !== "success") render(); });
  loadLink().then(function (l) { link = l; render(); });
})();
