/* AevumPay — lapisan data backend (Express :3001) dengan fallback mock.
   Backend mati / kosong → UI tetap jalan persis seperti demo (mock-data.js). */
(function () {
  "use strict";
  var CFG = window.AEVUMPAY_CONFIG;
  var COLORS = ["yellow", "teal", "blue"];
  var status = { online: false, checked: false, lastError: null };

  function fetchJSON(path, opts) {
    opts = opts || {};
    var ctrl = new AbortController();
    var t = setTimeout(function () { ctrl.abort(); }, opts.timeout || 3000);
    return fetch(CFG.backend.url + path, { signal: ctrl.signal, headers: { "Content-Type": "application/json" }, method: opts.method || "GET", body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .catch(function (e) { clearTimeout(t); throw e; });
  }
  function shortAddr(a) { return a && a.length > 12 ? a.slice(0, 6) + "…" + a.slice(-4) : (a || ""); }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(String(iso).replace(" ", "T"));
    if (isNaN(d)) return String(iso).slice(0, 10);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }
  function fmtTime(iso) {
    if (!iso) return "";
    var d = new Date(String(iso).replace(" ", "T"));
    if (isNaN(d)) return String(iso);
    return d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  /* Backend link → bentuk kartu frontend-v2 */
  function mapLink(l, idx) {
    var n = parseInt(l.id, 10);
    return {
      id: String(l.id),
      onchainId: isNaN(n) ? null : n,
      last4: String(isNaN(n) ? 1000 + idx : 1000 + (n % 9000)).slice(-4),
      color: COLORS[(isNaN(n) ? idx : n - 1) % 3],
      title: l.title || ("Tautan #" + l.id),
      amount: Number(l.amount) || 0,
      spendCap: Number(l.spendCap) || 0,
      totalReceived: Number(l.totalReceived) || 0,
      payments: l.paymentCount || 0,
      active: !!l.active, frozen: !l.active,
      created: fmtDate(l.createdAt),
      creator: l.creator || "",
      txHash: l.txHash || null,
      recipients: (l.recipients || []).map(function (r) {
        return { name: shortAddr(r.address), address: r.address, pct: r.percent != null ? r.percent : (r.bps / 100) };
      }),
      source: "backend",
    };
  }

  async function health() {
    try { var h = await fetchJSON("/api/health"); status.online = true; status.checked = true; status.lastError = null; return h; }
    catch (e) { status.online = false; status.checked = true; status.lastError = String(e.message || e); return null; }
  }
  async function getLinks(creator) {
    var q = creator ? ("?creator=" + encodeURIComponent(creator)) : "";
    var d = await fetchJSON("/api/links" + q);
    return (d.links || []).map(mapLink);
  }
  async function getLink(id) {
    var d = await fetchJSON("/api/links/" + encodeURIComponent(id));
    return d.link ? mapLink(d.link, 0) : null;
  }
  async function getLinkPayments(id) {
    var d = await fetchJSON("/api/links/" + encodeURIComponent(id) + "/payments");
    return d.payments || [];
  }
  async function getPayments(address) {
    var d = await fetchJSON("/api/payments?address=" + encodeURIComponent(address));
    return d.payments || [];
  }
  async function getNotifications(address) {
    var d = await fetchJSON("/api/notifications?address=" + encodeURIComponent(address));
    return d.notifications || [];
  }
  async function subscribe(address) {
    return fetchJSON("/api/notify/subscribe", { method: "POST", body: { address: address } });
  }

  /* Muat data nyata ke window.AEVUMPAY_DATA bila backend hidup; kembalikan true bila diganti. */
  async function hydrate(D) {
    var h = await health();
    if (!h) return false;
    try {
      var links = await getLinks();
      if (links.length) D.links = links;
      var addr = window.AevumWallet && window.AevumWallet.state.address;
      /* Tanpa wallet (mode demo): pakai alamat pembuat demo dari seed agar
         notifikasi + riwayat backend tetap terlihat. */
      if (!addr && links.length) {
        /* Pembuat dengan tautan terbanyak (demo: Pandu) agar notifikasinya ada. */
        var counts = {};
        links.forEach(function (l) { if (l.creator) counts[l.creator] = (counts[l.creator] || 0) + 1; });
        addr = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0] || null;
      }
      if (addr) {
        var pays = await getPayments(addr);
        if (pays.length) {
          D.transactions = pays.map(function (p) {
            return {
              name: p.linkTitle || ("Tautan #" + p.linkId), amount: Number(p.receivedShare || p.amount) || 0,
              icon: (p.linkTitle || "A").slice(0, 1).toUpperCase(), bg: "#25DDB8", dot: "#F7D117",
              when: fmtTime(p.createdAt), payer: p.payer, txHash: p.txHash, linkId: p.linkId, fullAmount: p.amount,
            };
          });
        }
        D.notifications = await getNotifications(addr);
      }
      D.backendOnline = true;
      return true;
    } catch (e) { status.lastError = String(e.message || e); return false; }
  }

  window.AevumAPI = {
    status: status, health: health, getLinks: getLinks, getLink: getLink,
    getLinkPayments: getLinkPayments, getPayments: getPayments,
    getNotifications: getNotifications, subscribe: subscribe, hydrate: hydrate,
    shortAddr: shortAddr, fmtTime: fmtTime, fmtDate: fmtDate,
  };
})();
