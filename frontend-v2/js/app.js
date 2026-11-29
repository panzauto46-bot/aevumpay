/* AevumPay v3 — reference-faithful interactive mockup (mock data only)
   Animation pass (29 Nov 2026): motion replicated 1:1 from Pandu's reference
   video — directional tab slides, card-strip morph settle, Send bottom-sheet,
   calculator expression + "= result" collapse, swipe-to-confirm with green
   amount, circular green success reveal, sliding nav indicator. */
(function () {
  "use strict";
  var D = window.AEVUMPAY_DATA;
  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ic(p, vb) { return '<svg viewBox="' + (vb || "0 0 24 24") + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var I = {
    bell: ic('<path d="M6 16.5v-5a6 6 0 0 1 12 0v5l1.6 2.8H4.4Z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>'),
    arrowL: ic('<path d="M20 12H5M10.5 6 4.5 12l6 6"/>'),
    arrowR: ic('<path d="M4 12h15M13.5 6l6 6-6 6"/>'),
    people: ic('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16.5 15.2c2.2.2 3.6 1.6 4 4"/>'),
    home: ic('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/>'),
    card: ic('<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18"/>'),
    freeze: ic('<path d="M12 3v18M5.2 7.5l13.6 9M18.8 7.5l-13.6 9M12 3l-2 2.5M12 3l2 2.5M12 21l-2-2.5M12 21l2-2.5"/>'),
    limit: ic('<rect x="3" y="7" width="18" height="11" rx="2.5"/><path d="M7 14.5h4M7 11.5h7"/>'),
    gear: ic('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>'),
    search: ic('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.8-3.8"/>'),
    filter: ic('<path d="M4 7h16M7 12h10M10 17h4"/>'),
    check: ic('<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>'),
    chevD: ic('<path d="m6 9.5 6 6 6-6"/>'),
    del: ic('<path d="M9.5 5.5H20a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 18.5H9.5L3 12Z"/><path d="m12.5 9.5 5 5M17.5 9.5l-5 5"/>'),
    copy: ic('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>'),
    shield: ic('<path d="M12 3.5 5 5.8v5.4c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V5.8Z"/><path d="m9 11.6 2.2 2.2 4-4.2"/>'),
    signal: '<svg viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="7" width="3" height="5" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1" opacity=".35"/></svg>',
    wifi: '<svg viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 4a10 10 0 0 1 13 0M4 7a6.5 6.5 0 0 1 8 0"/><circle cx="8" cy="10.2" r="1" fill="currentColor" stroke="none"/></svg>',
    battery: '<svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor"/><path d="M25 4v4a2.2 2.2 0 0 0 0-4Z" fill="currentColor" opacity=".4"/></svg>',
    checkBig: '<svg class="ck-svg" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 28.5 22 37.5 40 15.5"/></svg>',
  };

  function fmt(n) { return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fmt0(n) { return Number(n).toLocaleString("en-US"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function initials(name) { return name.replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase() || "?"; }

  function statusbar(light) {
    return '<div class="statusbar' + (light ? " light" : "") + '"><span class="time">1:01</span><span class="island"></span><span class="sicons">' + I.signal + I.wifi + I.battery + "</span></div>";
  }
  var NAV_ITEMS = [
    { id: "recipients", icon: I.people, label: "Recipients" },
    { id: "home", icon: I.home, label: "Home" },
    { id: "links", icon: I.card, label: "Links" },
  ];
  function floatNav(active) {
    var idx = 0;
    NAV_ITEMS.forEach(function (n, i) { if (n.id === active) idx = i; });
    return '<nav class="float-nav" aria-label="App navigation"><span class="nav-ind" style="transform:translateX(' + (idx * 62) + 'px)"></span>' + NAV_ITEMS.map(function (n) {
      return '<button data-act="goto" data-to="' + n.id + '" class="' + (active === n.id ? "on" : "") + '" aria-label="' + n.label + '">' + n.icon + "</button>";
    }).join("") + "</nav>";
  }
  function txRow(t) {
    var pos = t.amount > 0;
    return '<button class="tx-row" data-act="tx-detail" data-name="' + esc(t.name) + '"><span class="tx-ava" style="background:' + t.bg + '">' + esc(t.icon) + '<span class="dot" style="background:' + t.dot + '"></span></span>' +
      '<span class="nm">' + esc(t.name) + '</span><span class="amt' + (pos ? " pos" : "") + '">' + (pos ? "" : "-") + fmt0(Math.abs(t.amount)) + " $</span></button>";
  }

  var qrIcon = ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h3v3h-3z"/>');
  function notifCount() { return (D.notifications || []).filter(function (n) { return !n.isRead; }).length; }

  /* ---------------- HOME ---------------- */
  function scrHome(withNav) {
    var W = window.AevumWallet;
    var shownBal = (W && W.state.address && W.state.balance != null) ? W.state.balance : D.balance;
    var bal = Number(shownBal).toFixed(2).split(".");
    var txs = D.transactions.length ? D.transactions.map(txRow).join("") :
      '<div class="empty-state"><div class="es-icon">🧾</div><h4>Belum ada transaksi</h4><p>Pembayaran masuk akan muncul di sini. Buat tautan pembayaran pertamamu lewat tombol Request.</p></div>';
    var nc = notifCount();
    return '<div class="screen-scroll">' + statusbar(false) +
      '<div class="home-top">' +
      '<div class="home-head"><span class="avatar-photo" style="background:#E8DCC8">' + D.user.initials + '</span>' +
      '<span class="home-head-right"><button class="qr-btn" data-act="open-qr" aria-label="Terima / QR">' + qrIcon + '</button>' +
      '<span class="bell-wrap"><button class="bell-btn" data-act="bell" aria-label="Notifications">' + I.bell + "</button>" + (nc ? '<span class="bell-badge">' + nc + "</span>" : "") + "</span></span></div>" +
      '<div class="bal-lbl">Total balance</div>' +
      '<div class="bal-big">$ ' + fmt0(Number(bal[0])) + ' <span class="dec">.' + bal[1] + '</span> <span class="unit">tUSD8</span></div>' +
      '<div class="pill-row"><button class="pill-btn pill-white" data-act="open-send" data-mode="send"><span class="send-arrow">' + I.arrowL + '</span>Send</button>' +
      '<button class="pill-btn pill-dark" data-act="open-send" data-mode="request">Request</button></div>' +
      '<div class="card-strips" data-act="goto" data-to="links" role="button" aria-label="View payment links"><i></i><i></i><i></i></div>' +
      '<div class="spend-card"><div class="grow"><div class="s-lbl">Spending</div><div class="s-amt">$' + fmt0(D.spending) + '</div></div>' +
      '<div class="spend-icons"><span class="si">@</span><span class="si">A</span><span class="si">◉</span><span class="si">31</span><span class="si">PD</span><span class="plus2">+2</span></div></div>' +
      "</div>" +
      '<div class="white-sheet"><div class="grab"></div>' +
      '<div class="sheet-head"><button class="sheet-ic" data-act="toast" data-msg="Filters — coming with on-chain history" aria-label="Filter">' + I.filter + '</button><h3>Transactions</h3>' +
      '<button class="sheet-ic" data-act="toast" data-msg="Search transactions" aria-label="Search">' + I.search + "</button></div>" +
      txs + "</div>" +
      "</div>" + (withNav === false ? "" : floatNav("home"));
  }

  /* ---------------- LINKS (cards) ---------------- */
  function dcard(l, i) {
    return '<div class="dcard ' + l.color + '" style="animation-delay:' + (i * 70) + 'ms">' +
      '<div class="dc-top"><span class="dc-name">Payment link</span><span class="dc-num">•••• ' + l.last4 + "</span></div>" +
      '<div class="dc-title">' + esc(l.title) + " · " + fmt(l.amount) + " tUSD8 / payment</div>" +
      '<div class="dc-actions">' +
      '<button class="dc-act' + (l.frozen ? " on" : "") + '" data-act="freeze" data-id="' + l.id + '" aria-label="Freeze link">' + I.freeze + "</button>" +
      '<button class="dc-act" data-act="limit" data-id="' + l.id + '" aria-label="Spend cap">' + I.limit + "</button>" +
      '<button class="dc-act" data-act="link-settings" data-id="' + l.id + '" aria-label="Link settings">' + I.gear + "</button></div>" +
      '<div class="dc-meta"><span>Received <b>' + fmt0(l.totalReceived) + ' tUSD8</b></span><span>' + (l.spendCap ? "Cap <b>" + fmt0(l.spendCap) + "</b>" : "No cap") + '</span><span>' + (l.active ? "Active" : "Off") + "</span></div>" +
      '<button class="toggle dc-toggle' + (l.active ? " on" : "") + '" data-act="toggle-link" data-id="' + l.id + '" role="switch" aria-checked="' + l.active + '" aria-label="Toggle link active"></button>' +
      "</div>";
  }
  function scrLinks(withNav) {
    var body = D.links.length ? D.links.map(dcard).join("") :
      '<div class="empty-state"><div class="es-icon">🔗</div><h4>Belum ada tautan</h4><p>Kamu belum punya tautan pembayaran. Ketuk New link untuk membuat yang pertama — pembayaran akan terbagi otomatis ke penerima.</p></div>';
    return '<div class="screen-scroll">' + statusbar(false) +
      '<div class="page-head"><h2>Links</h2><button class="pill-btn pill-white" data-act="open-send" data-mode="request">New link</button></div>' +
      body +
      '<div style="height:96px"></div></div>' + (withNav === false ? "" : floatNav("links"));
  }

  /* ---------------- NOTIFICATIONS + RECEIVE (QR) + ONBOARDING ---------------- */
  function scrNotifications(withNav) {
    var list = D.notifications || [];
    var rows = list.length ? list.map(function (n) {
      return '<button class="notif-row" data-act="notif-detail" data-id="' + n.id + '"><span class="tx-ava" style="background:#25DDB8">↓<span class="dot" style="background:#F7D117"></span></span>' +
        '<span class="nm">Pembayaran masuk<span class="sub" style="display:block">' + esc(n.message || ("Tautan #" + n.linkId)) + " · " + esc(window.AevumAPI ? window.AevumAPI.fmtTime(n.createdAt) : "") + '</span></span>' +
        '<span class="amt">+' + fmt0(Number(n.amount) || 0) + " $</span></button>";
    }).join("") :
      '<div class="empty-state"><div class="es-icon">🔔</div><h4>Belum ada notifikasi</h4><p>' + (window.AevumWallet && window.AevumWallet.state.address ? "Pembayaran masuk ke wallet kamu akan diberitahukan di sini." : "Hubungkan wallet dulu — pembayaran masuk akan diberitahukan di sini.") + "</p></div>";
    return '<div class="screen-scroll">' + statusbar(false) +
      '<div class="page-head"><h2>Notifikasi</h2><button class="pill-btn pill-dark" data-act="goto" data-to="home">Kembali</button></div>' +
      '<div class="white-sheet" style="margin-top:16px"><div class="grab"></div><div class="sheet-head"><h3>Pembayaran masuk</h3></div>' + rows + "</div></div>" +
      (withNav === false ? "" : floatNav("home"));
  }
  function scrReceive(withNav) {
    var W = window.AevumWallet;
    var addr = (W && W.state.address) || "0x7a3F000000000000000000000000000000003f9c";
    return '<div class="screen-scroll">' + statusbar(false) +
      '<div class="page-head"><h2>Terima</h2><button class="pill-btn pill-dark" data-act="goto" data-to="home">Kembali</button></div>' +
      '<div class="white-sheet" style="margin-top:16px;text-align:center"><div class="grab"></div>' +
      '<h3 style="font-size:16px;font-weight:700">Pindai untuk membayar saya</h3>' +
      '<div class="qr-box" id="qrBox" data-addr="' + esc(addr) + '"></div>' +
      '<p style="color:#8E8E93;font-size:13px;line-height:1.6">Alamat wallet kamu di testnet Aevum. Pengirim bisa memindai QR ini dari wallet-nya.</p>' +
      '<div class="addr-code" style="margin-top:12px">' + esc(addr) + '</div>' +
      '<div class="btn-stack"><button class="btn btn-black btn-block" data-act="copy-addr">Salin alamat</button></div></div></div>' +
      (withNav === false ? "" : floatNav("home"));
  }
  function scrOnboarding(withNav) {
    return '<div class="screen-scroll"><div class="send-screen">' + statusbar(true) +
      '<div style="padding:26px 24px"><div style="font-size:30px;font-weight:800;letter-spacing:-.02em">Selamat datang di AevumPay</div>' +
      '<p style="color:#6E6E73;font-size:14.5px;line-height:1.65;margin-top:8px">Buat tautan pembayaran tUSD8, bagikan ke siapa saja, dan dana langsung terbagi otomatis ke penerima — semua di testnet Aevum.</p>' +
      '<div class="onboard"><div class="ob-step"><span class="ob-num">1</span><div><b>Hubungkan wallet</b><span>MetaMask di jaringan QDay Aevum (44005). Saldo tUSD8 asli langsung terbaca.</span></div></div>' +
      '<div class="ob-step"><span class="ob-num">2</span><div><b>Buat tautan + atur split</b><span>Tentukan nominal dan siapa dapat berapa persen. Total harus 100%.</span></div></div>' +
      '<div class="ob-step"><span class="ob-num">3</span><div><b>Bagikan &amp; terima</b><span>Pembayar membuka tautan, membayar sekali, kontrak membagi otomatis.</span></div></div></div>' +
      '<div class="btn-stack" style="display:grid;gap:10px;margin-top:22px">' +
      '<button class="btn btn-black btn-block" data-act="onboard-connect">Hubungkan Wallet</button>' +
      '<button class="btn btn-light btn-block" data-act="onboard-demo">Lanjut Mode Demo</button>' +
      '<button class="btn btn-light btn-block" data-act="onboard-new">Belum punya wallet? Buat di MetaMask ↗</button></div>' +
      '<p style="color:#AEAEB2;font-size:12px;line-height:1.6;margin-top:14px;text-align:center">Mode demo memakai data contoh — tidak ada transaksi nyata.</p></div></div></div>' +
      (withNav === false ? "" : "");
  }

  /* ---------------- RECIPIENTS ---------------- */
  function scrRecipients(tab, withNav) {
    tab = tab || "all";
    var grid = D.contacts.map(function (c, i) {
      return '<button class="recip-cell" style="animation-delay:' + (i * 40) + 'ms" data-act="pick-recipient" data-name="' + esc(c.name) + '"><span class="avatar-photo" style="background:' + c.color + '">' + initials(c.name) + '</span><div class="rn">' + esc(c.name) + '</div><div class="rh">' + esc(c.handle) + "</div></button>";
    }).join("");
    var accts = D.accounts.map(function (a) {
      return '<button class="acct-row" data-act="pick-recipient" data-name="' + esc(a.name.split(" ")[0]) + '"><span class="tx-ava" style="background:' + a.color + '">' + initials(a.name) + '<span class="dot" style="background:' + a.dot + '"></span></span><span class="nm">' + esc(a.name) + '</span><span class="bank">' + esc(a.bank) + "</span></button>";
    }).join("");
    return '<div class="screen-scroll">' + statusbar(false) +
      '<div class="page-head"><h2>Recipients</h2><button class="pill-btn pill-white" data-act="add-recipient">Add</button></div>' +
      '<div class="recip-grid">' + grid + "</div>" +
      '<div class="white-sheet"><div class="grab"></div>' +
      '<div class="sheet-head"><span class="seg"><button class="' + (tab === "all" ? "on" : "") + '" data-act="recip-tab" data-t="all">All</button><button class="' + (tab === "mine" ? "on" : "") + '" data-act="recip-tab" data-t="mine">My accounts</button></span>' +
      '<button class="sheet-ic" data-act="toast" data-msg="Search recipients" aria-label="Search">' + I.search + "</button></div>" +
      accts + "</div></div>" + (withNav === false ? "" : floatNav("recipients"));
  }

  /* ---------------- SEND / REQUEST ---------------- */
  var send = null;
  var prevDisplay = "";
  var prevReady = false;
  function freshSend(mode, to) {
    return { mode: mode || "send", to: to || "Rani", toColor: "#F472B6", cur: "0", acc: null, op: null, fresh: true, done: false };
  }
  function calcVal() {
    var cur = parseFloat(send.cur) || 0;
    if (send.acc === null || !send.op) return cur;
    if (send.fresh) return send.acc;
    switch (send.op) {
      case "+": return send.acc + cur;
      case "−": return send.acc - cur;
      case "×": return send.acc * cur;
      case "÷": return cur === 0 ? 0 : send.acc / cur;
    }
    return cur;
  }
  function fmtAmt(n) {
    var r = Math.round(n * 100) / 100;
    return r.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  function sendInner(asSheet) {
    var val = calcVal();
    var hasExpr = send.acc !== null && !!send.op && !send.fresh;
    var pendingOp = send.acc !== null && !!send.op && send.fresh;
    var ready = !hasExpr && !pendingOp && val > 0;
    var display, displayKey;
    if (hasExpr) {
      display = "$" + fmtAmt(send.acc) + '<span class="op-g">' + send.op + "</span>" + fmtAmt(parseFloat(send.cur) || 0);
      displayKey = "expr" + send.acc + send.op + send.cur;
    } else if (pendingOp) {
      display = "$" + fmtAmt(send.acc) + '<span class="op-g">' + send.op + "</span>";
      displayKey = "pend" + send.acc + send.op;
    } else {
      display = "$" + (send.cur === "0" && !send.op ? "0" : fmtAmt(parseFloat(send.cur) || 0));
      displayKey = "num" + send.cur;
    }
    var pop = displayKey !== prevDisplay ? " pop" : "";
    prevDisplay = displayKey;
    var avaPop = ready && !prevReady ? " pop-in" : "";
    prevReady = ready;
    var preview = hasExpr ? '<button class="eq-pill" data-act="collapse-expr" aria-label="Use result">= ' + fmtAmt(val) + "</button>" : "";
    var splitPreview = "";
    if (send.mode === "request" && ready) {
      splitPreview = '<div class="split-note"><b>Automatic split</b> — every payment to this link is divided instantly:<div class="sn-line"><span>You (Pandu) · 70%</span><span>' + fmt(val * 0.7) + ' tUSD8</span></div><div class="sn-line"><span>' + esc(send.to) + ' · 30%</span><span>' + fmt(val * 0.3) + " tUSD8</span></div></div>";
    }
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"].map(function (k) {
      return '<button class="key" data-act="key" data-k="' + k + '">' + (k === "del" ? I.del : k) + "</button>";
    }).join("");
    var ops = ["+", "−", "×", "÷"].map(function (o) {
      return '<button data-act="op" data-o="' + o + '" class="' + (send.op === o && send.fresh ? "on" : "") + '">' + o + "</button>";
    }).join("");
    var swipe = ready ? '<div class="swipe-zone"><div class="swipe-track" id="swipeTrack"><div class="swipe-thumb" id="swipeThumb">' + I.arrowR + '</div></div><div class="swipe-lbl" id="swipeLbl">' + (send.mode === "send" ? "Swipe right to confirm" : "Swipe right to create link") + "</div></div>" : "";
    var body = '<div class="send-top"><span class="send-seg"><button class="' + (send.mode === "send" ? "on" : "") + '" data-act="send-mode" data-m="send">Send</button><button class="' + (send.mode === "request" ? "on" : "") + '" data-act="send-mode" data-m="request">Request</button></span><br>' +
      '<button class="send-to" data-act="goto" data-to="recipients">' + esc(send.to) + " • 7642 tUSD8 " + I.chevD + "</button></div>" +
      '<div class="send-amt" id="sendAmt"><span class="num' + pop + '">' + display + '</span>' + (ready ? '<span class="to-ava' + avaPop + '" style="background:' + send.toColor + '">' + initials(send.to) + "</span>" : "") + "</div>" +
      (hasExpr ? preview : '<div class="send-avail">Available <b>$' + fmt(D.balance) + "</b> tUSD8</div>") +
      splitPreview + swipe +
      '<div class="ops-row">' + ops + "</div>" +
      '<div class="keypad">' + keys + "</div>" +
      '<button class="btn btn-light btn-block" style="margin:6px 22px 20px;width:auto" data-act="close-send">Cancel</button>';
    if (asSheet) return '<div class="send-sheet"><div class="grab"></div>' + body + "</div>";
    return '<div class="send-screen">' + statusbar(true) + body + "</div>";
  }
  function scrSend() { return '<div class="screen-scroll">' + sendInner(false) + "</div>"; }

  function successInner() {
    var val = calcVal();
    var isReq = send.mode === "request";
    return '<div class="ck-wrap">' + I.checkBig + '</div><div class="s-amt">$ ' + fmtAmt(val) + "</div>" +
      '<div class="s-to">' + (isReq ? "Payment link created" : "Sent to " + esc(send.to)) + "</div>" +
      (isReq ? '<div class="s-sub">Share it anywhere — payments split automatically 70 / 30. Link: aevumpay.app/pay/lnk-new</div>' : '<div class="s-sub">Delivered on Aevum testnet · tx 0x9f2c…a41d</div>') +
      '<div class="s-tap">Tap anywhere to close</div>';
  }
  function scrSuccess() {
    return '<div class="screen-scroll"><div class="success-screen" data-act="success-close">' + successInner() + "</div></div>";
  }

  var SCREENS = {
    home: { label: "Home", desc: "Balance, Send / Request, spending card, Transactions sheet.", render: function () { return scrHome(true); } },
    links: { label: "Links (cards)", desc: "Payment links as digital cards — freeze, cap, settings, toggle.", render: function () { return scrLinks(true); } },
    recipients: { label: "Recipients", desc: "Split contacts grid + accounts sheet.", render: function () { return scrRecipients("all", true); } },
    send: { label: "Send — calculator", desc: "Working keypad: try 143 × 2, tap = 286, then swipe to confirm.", render: function () { var keep = send; send = freshSend("send", "Rani"); send.acc = 143; send.op = "×"; send.cur = "2"; send.fresh = false; prevDisplay = ""; prevReady = false; var h = scrSend(); send = keep || freshSend("send", "Rani"); return h; } },
    request: { label: "Request — new link", desc: "Create a payment link with automatic split preview.", render: function () { var keep = send; send = freshSend("request", "Rani"); send.cur = "100"; prevDisplay = ""; prevReady = false; var h = scrSend(); send = keep || freshSend("send", "Rani"); return h; } },
    success: { label: "Success", desc: "Full-green confirmation, tap anywhere to close.", render: function () { var keep = send; send = freshSend("send", "Rani"); send.cur = "286"; var h = scrSuccess(); send = keep || freshSend("send", "Rani"); return h; } },
    onboarding: { label: "Onboarding", desc: "Layar awal: hubungkan wallet, lanjut mode demo, atau buat wallet baru.", render: function () { return scrOnboarding(false); } },
    notifications: { label: "Notifications", desc: "Notifikasi pembayaran masuk dari backend.", render: function () { return scrNotifications(true); } },
    receive: { label: "Receive — QR", desc: "QR alamat wallet untuk menerima pembayaran.", render: function () { return scrReceive(true); } },
  };

  /* ---------------- live demo: layers + navigation ---------------- */
  var liveScreen = document.getElementById("liveScreen");
  var sheetRoot = document.getElementById("sheetRoot");
  var toastRoot = document.getElementById("toastRoot");
  var jumpRow = document.getElementById("jumpRow");
  var NAV_ORDER = { recipients: 0, home: 1, links: 2 };
  var current = "home";
  var recipTab = "all";
  var currentLayer = null;
  var sendOverlay = null;
  var successOverlay = null;
  var liveNav = null;
  send = freshSend("send", "Rani");

  function renderLive(name) {
    if (name === "home") return scrHome(false);
    if (name === "links") return scrLinks(false);
    if (name === "recipients") return scrRecipients(recipTab, false);
    if (name === "notifications") return scrNotifications(false);
    if (name === "receive") return scrReceive(false);
    if (name === "onboarding") return scrOnboarding(false);
    return SCREENS[name].render();
  }
  function paintQR() {
    var box = document.getElementById("qrBox");
    if (!box || box.dataset.done) return;
    box.dataset.done = "1";
    var addr = box.getAttribute("data-addr");
    if (window.QRCode) { new QRCode(box, { text: addr, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M }); }
    else { box.innerHTML = '<span style="font-family:var(--mono);font-size:11px;color:#111;word-break:break-all">' + esc(addr) + "</span>"; }
  }
  function makeLayer(html, enter) {
    var d = document.createElement("div");
    d.className = "scr-layer" + (enter ? " enter" : "");
    d.innerHTML = html;
    return d;
  }
  function updateNav(name) {
    if (!liveNav) return;
    var ind = liveNav.querySelector(".nav-ind");
    var btns = liveNav.querySelectorAll("button");
    btns.forEach(function (b) {
      var on = b.getAttribute("data-to") === name;
      b.classList.toggle("on", on);
      if (on && ind) ind.style.transform = "translateX(" + (b.offsetLeft - 6) + "px)";
    });
  }
  function renderJump() {
    jumpRow.innerHTML = Object.keys(SCREENS).map(function (k) {
      return '<button class="jump-chip' + (current === k ? " on" : "") + '" data-act="jump" data-to="' + k + '">' + SCREENS[k].label + "</button>";
    }).join("");
  }
  function navigate(to) {
    if (to === current && currentLayer) { renderJump(); return; }
    closeSendOverlay(true);
    var html = renderLive(to);
    var layer = makeLayer(html, true);
    liveScreen.insertBefore(layer, liveNav);
    var fromIdx = NAV_ORDER[current], toIdx = NAV_ORDER[to];
    var old = currentLayer;
    if (RM || !old || fromIdx === undefined || toIdx === undefined) {
      if (old) old.remove();
    } else {
      var dir = toIdx > fromIdx ? 1 : -1;
      layer.style.transform = "translateX(" + (dir * 100) + "%)";
      layer.classList.add("sliding");
      old.classList.add("sliding");
      // force reflow so the transition runs
      void layer.offsetWidth;
      layer.style.transform = "translateX(0)";
      old.style.transform = "translateX(" + (-dir * 26) + "%)";
      old.classList.add("dim-out");
      setTimeout(function () { old.remove(); }, 470);
    }
    currentLayer = layer;
    current = to;
    var sc = layer.querySelector(".screen-scroll");
    if (sc) sc.scrollTop = 0;
    updateNav(to);
    renderJump();
    paintQR();
  }
  function rerenderCurrent() {
    if (!currentLayer) return;
    currentLayer.classList.remove("enter");
    currentLayer.innerHTML = renderLive(current);
    paintQR();
  }
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = I.check + "<span>" + msg + "</span>";
    toastRoot.appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 220); }, 2400);
  }
  function openSheet(html) {
    sheetRoot.innerHTML = '<div class="sheet-back" data-act="close-sheet"></div><div class="sheet"><div class="grab"></div>' + html + "</div>";
    requestAnimationFrame(function () { sheetRoot.classList.add("open"); });
  }
  function closeSheet() {
    sheetRoot.classList.remove("open");
    setTimeout(function () { sheetRoot.innerHTML = ""; }, 380);
  }
  function findLink(id) { return D.links.filter(function (l) { return l.id === id; })[0]; }

  /* ---------------- Send overlay (bottom sheet, reference style) ---------------- */
  function openSendOverlay(mode) {
    closeSendOverlay(true);
    prevDisplay = ""; prevReady = false;
    sendOverlay = document.createElement("div");
    sendOverlay.className = "send-overlay";
    sendOverlay.innerHTML = '<div class="send-dim" data-act="close-send"></div>' + sendInner(true);
    liveScreen.appendChild(sendOverlay);
    if (currentLayer) currentLayer.classList.add("under-sheet");
    requestAnimationFrame(function () { sendOverlay.classList.add("open"); });
    bindSwipe();
  }
  function rerenderSend() {
    if (!sendOverlay) return;
    var sheet = sendOverlay.querySelector(".send-sheet");
    if (sheet) sheet.outerHTML = sendInner(true);
    bindSwipe();
  }
  function closeSendOverlay(instant) {
    if (!sendOverlay) return;
    var ov = sendOverlay;
    sendOverlay = null;
    if (currentLayer) currentLayer.classList.remove("under-sheet");
    if (instant || RM) { ov.remove(); return; }
    ov.classList.remove("open");
    setTimeout(function () { ov.remove(); }, 380);
  }

  /* ---------------- swipe-to-confirm (reference: centered circle) ---------------- */
  function bindSwipe() {
    var thumb = document.getElementById("swipeThumb");
    var track = document.getElementById("swipeTrack");
    var lbl = document.getElementById("swipeLbl");
    var amt = document.getElementById("sendAmt");
    if (!thumb || !track) return;
    var dragging = false, startX = 0, maxX = 0, dx = 0;
    function down(e) {
      dragging = true; startX = e.clientX; dx = 0;
      maxX = Math.max(40, track.clientWidth / 2 - 28);
      thumb.style.transition = "none";
      try { thumb.setPointerCapture(e.pointerId); } catch (err) {}
    }
    function move(e) {
      if (!dragging) return;
      dx = Math.max(0, Math.min(maxX, e.clientX - startX));
      thumb.style.transform = "translateX(" + dx + "px)";
      var p = maxX ? dx / maxX : 0;
      if (lbl) lbl.style.opacity = String(1 - p);
      if (amt) amt.classList.toggle("green", p > 0.12);
      if (dx >= maxX - 2) { dragging = false; confirmSend(thumb); }
    }
    function up() {
      if (!dragging) return;
      dragging = false;
      thumb.style.transition = "transform .38s cubic-bezier(.34,1.4,.64,1)";
      thumb.style.transform = "translateX(0)";
      if (lbl) lbl.style.opacity = "1";
      if (amt) amt.classList.remove("green");
    }
    thumb.addEventListener("pointerdown", down);
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", up);
    thumb.addEventListener("pointercancel", up);
  }
  function fullAddrOf(name) {
    var c = D.contacts.filter(function (x) { return x.name === name; })[0];
    var a = c && c.address;
    return (a && /^0x[0-9a-fA-F]{40}$/.test(a)) ? a : null;
  }
  function confirmSend(thumbEl) {
    var val = calcVal();
    var W = window.AevumWallet;
    /* Mode nyata: wallet terhubung + jaringan benar → transaksi asli.
       Gagal → pesan bahasa sederhana, TIDAK diam-diam jadi demo. */
    if (W && W.state.address && W.state.chainOk && send.mode === "send") {
      var to = fullAddrOf(send.to);
      if (to) {
        toast("Mengirim " + fmtAmt(val) + " tUSD8… setujui di wallet");
        W.transferToken(to, val).then(function (r) {
          D.transactions.unshift({ name: "Sent to " + send.to, amount: -val, icon: initials(send.to), bg: send.toColor, dot: "#25DDB8", when: "Just now", txHash: r.txHash });
          showSuccessReveal(thumbEl);
        }).catch(function (e) { toast(W.friendlyError(e)); });
        return;
      }
    }
    if (W && W.isRealMode() && send.mode === "request") {
      var other = fullAddrOf(send.to);
      var recips = other ? [W.state.address, other] : [W.state.address];
      var bps = other ? [7000, 3000] : [10000];
      toast("Membuat tautan di kontrak… setujui di wallet");
      W.createLinkOnChain("Payment request — " + send.to, val, recips, bps, 0).then(function (r) {
        D.links.unshift({
          id: r.linkId || ("lnk-" + Math.floor(Math.random() * 9000 + 1000)), onchainId: r.linkId ? Number(r.linkId) : null,
          last4: String(1000 + (Number(r.linkId || 1) % 9000)).slice(-4), color: ["yellow", "teal", "blue"][D.links.length % 3],
          title: "Payment request — " + send.to, amount: val, spendCap: 0, totalReceived: 0, payments: 0,
          active: true, frozen: false, created: "Today", txHash: r.txHash,
          recipients: recips.map(function (a, i) { return { name: i === 0 ? "You" : send.to, address: a, pct: bps[i] / 100 }; }),
        });
        showSuccessReveal(thumbEl);
      }).catch(function (e) { toast(W.friendlyError(e)); });
      return;
    }
    if (send.mode === "send") {
      D.balance = Math.max(0, D.balance - val);
      D.transactions.unshift({ name: "Sent to " + send.to, amount: -val, icon: initials(send.to), bg: send.toColor, dot: "#25DDB8", when: "Just now" });
    } else {
      D.links.unshift({
        id: "lnk-new" + Math.floor(Math.random() * 900 + 100), last4: String(Math.floor(Math.random() * 9000 + 1000)),
        color: ["yellow", "teal", "blue"][D.links.length % 3],
        title: "Payment request — " + send.to, amount: val, spendCap: 0, totalReceived: 0, payments: 0,
        active: true, frozen: false, created: "Today",
        recipients: [
          { name: "You (Pandu)", address: "0x7a3F…3f9c", pct: 70 },
          { name: send.to, address: "0x…", pct: 30 },
        ],
      });
    }
    showSuccessReveal(thumbEl);
  }
  function showSuccessReveal(thumbEl) {
    var sr = liveScreen.getBoundingClientRect();
    var x = 50, y = 45;
    if (thumbEl) {
      var tr = thumbEl.getBoundingClientRect();
      x = ((tr.left + tr.width / 2 - sr.left) / sr.width) * 100;
      y = ((tr.top + tr.height / 2 - sr.top) / sr.height) * 100;
    }
    successOverlay = document.createElement("div");
    successOverlay.className = "success-overlay";
    successOverlay.setAttribute("data-act", "success-close");
    successOverlay.innerHTML = successInner();
    if (!RM) successOverlay.style.clipPath = "circle(28px at " + x + "% " + y + "%)";
    liveScreen.appendChild(successOverlay);
    // force style recalc so the clip-path transition actually runs
    void successOverlay.offsetWidth;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        successOverlay.classList.add("open");
        if (!RM) successOverlay.style.clipPath = "circle(150% at " + x + "% " + y + "%)";
      });
    });
    current = "success";
    renderJump();
  }
  function closeSuccess() {
    if (successOverlay) {
      var ov = successOverlay;
      successOverlay = null;
      ov.classList.add("fade-out");
      setTimeout(function () { ov.remove(); }, 320);
    }
    closeSendOverlay(true);
    current = "home";
    // rebuild home layer fresh (balance/tx updated) with slide-free swap
    var layer = makeLayer(renderLive("home"), true);
    liveScreen.insertBefore(layer, liveNav);
    if (currentLayer) currentLayer.remove();
    currentLayer = layer;
    updateNav("home");
    renderJump();
  }

  function handleAct(act, el) {
    var id = el.getAttribute("data-id");
    if (act === "goto" || act === "jump") {
      var to = el.getAttribute("data-to");
      if (to === "send" || to === "request") {
        if (act === "jump") { send = freshSend(to, send.to); }
        openSendOverlay(to);
        current = to; renderJump();
      } else if (to === "success") {
        send = freshSend("send", "Rani"); send.cur = "286";
        showSuccessReveal(null);
      } else {
        navigate(to);
      }
    } else if (act === "open-send") {
      send = freshSend(el.getAttribute("data-mode"), "Rani");
      openSendOverlay(el.getAttribute("data-mode"));
      current = el.getAttribute("data-mode"); renderJump();
    } else if (act === "close-send") {
      closeSendOverlay(false);
      if (current === "send" || current === "request") { current = "home"; updateNav("home"); renderJump(); }
    } else if (act === "send-mode") {
      send.mode = el.getAttribute("data-m");
      current = send.mode;
      rerenderSend(); renderJump();
    } else if (act === "key") {
      var k = el.getAttribute("data-k");
      if (k === "del") {
        if (send.fresh && send.op) { send.op = null; send.fresh = false; send.cur = String(send.acc); send.acc = null; }
        else send.cur = send.cur.length > 1 ? send.cur.slice(0, -1) : "0";
      } else if (k === ".") {
        if (send.fresh) { send.cur = "0."; send.fresh = false; }
        else if (send.cur.indexOf(".") === -1) send.cur += ".";
      } else {
        if (send.fresh) { send.cur = k; send.fresh = false; }
        else send.cur = send.cur === "0" ? k : (send.cur.replace(".", "").length < 9 ? send.cur + k : send.cur);
      }
      rerenderSend();
    } else if (act === "op") {
      var o = el.getAttribute("data-o");
      if (send.acc !== null && send.op && !send.fresh) { send.acc = calcVal(); }
      else if (send.acc === null) { send.acc = parseFloat(send.cur) || 0; }
      send.op = o; send.fresh = true;
      rerenderSend();
    } else if (act === "collapse-expr") {
      send.cur = String(Math.round(calcVal() * 100) / 100);
      send.acc = null; send.op = null; send.fresh = false;
      rerenderSend();
    } else if (act === "success-close") {
      closeSuccess();
    } else if (act === "pick-recipient") {
      var nm = el.getAttribute("data-name");
      var c = D.contacts.filter(function (x) { return x.name === nm; })[0];
      send = freshSend("send", nm);
      if (c) send.toColor = c.color;
      openSendOverlay("send");
      current = "send"; renderJump();
    } else if (act === "recip-tab") {
      recipTab = el.getAttribute("data-t"); rerenderCurrent();
    } else if (act === "add-recipient") {
      openSheet("<h3>Add recipient</h3><p>Saved recipients can receive splits and direct sends.</p>" +
        '<div class="field" style="margin-top:16px"><label for="nr-name">Name</label><input class="input" id="nr-name" placeholder="e.g. Maya"></div>' +
        '<div class="field"><label for="nr-addr">Wallet address</label><input class="input input-mono" id="nr-addr" placeholder="0x…"></div>' +
        '<div class="btn-stack"><button class="btn btn-black btn-block" data-act="save-recipient">Save recipient</button><button class="btn btn-light btn-block" data-act="close-sheet">Cancel</button></div>');
    } else if (act === "save-recipient") {
      var nm2 = document.getElementById("nr-name").value.trim() || "New contact";
      D.contacts.push({ name: nm2, handle: "@" + nm2.toLowerCase().replace(/\s+/g, ""), address: document.getElementById("nr-addr").value.trim() || "0x…", color: ["#F472B6", "#4CC3E6", "#A3E635", "#F5B544"][D.contacts.length % 4] });
      closeSheet(); rerenderCurrent(); toast(nm2 + " added to recipients");
    } else if (act === "toggle-link") {
      var l = findLink(id);
      var Wt = window.AevumWallet;
      if (Wt && Wt.isRealMode() && l.onchainId != null && l.active) {
        toast("Menonaktifkan tautan di kontrak…");
        Wt.revokeOnChain(l.onchainId).then(function () { l.active = false; l.frozen = false; rerenderCurrent(); toast("Link off — pay page is inactive"); })
          .catch(function (e) { toast(Wt.friendlyError(e)); });
        return;
      }
      l.active = !l.active; if (!l.active) l.frozen = false;
      rerenderCurrent(); toast(l.active ? "Link active — accepting payments" : "Link off — pay page is inactive");
    } else if (act === "freeze") {
      var l2 = findLink(id); l2.frozen = !l2.frozen; if (l2.frozen) l2.active = false;
      rerenderCurrent(); toast(l2.frozen ? "Link frozen" : "Link unfrozen");
    } else if (act === "limit") {
      var l3 = findLink(id);
      openSheet("<h3>Spend cap — •••• " + l3.last4 + "</h3><p>Once this link has received the cap, the contract rejects further payments. Received so far: <b>" + fmt0(l3.totalReceived) + " tUSD8</b>.</p>" +
        '<div class="field" style="margin-top:16px"><label for="cap-in">Maximum total received (tUSD8)</label><input class="input" id="cap-in" type="number" min="0" placeholder="500" value="' + (l3.spendCap || "") + '"></div>' +
        '<div class="btn-stack"><button class="btn btn-black btn-block" data-act="save-cap" data-id="' + l3.id + '">Save spend cap</button><button class="btn btn-light btn-block" data-act="close-sheet">Cancel</button></div>');
    } else if (act === "save-cap") {
      var l4 = findLink(id);
      var newCap = Number(document.getElementById("cap-in").value) || 0;
      var Wc = window.AevumWallet;
      if (Wc && Wc.isRealMode() && l4.onchainId != null) {
        toast("Mengubah spend cap di kontrak…");
        Wc.setCapOnChain(l4.onchainId, newCap).then(function () { l4.spendCap = newCap; closeSheet(); rerenderCurrent(); toast(newCap ? "Spend cap set to " + fmt0(newCap) + " tUSD8" : "Spend cap removed"); })
          .catch(function (e) { toast(Wc.friendlyError(e)); });
        return;
      }
      l4.spendCap = newCap;
      closeSheet(); rerenderCurrent(); toast(l4.spendCap ? "Spend cap set to " + fmt0(l4.spendCap) + " tUSD8" : "Spend cap removed");
    } else if (act === "link-settings") {
      var l5 = findLink(id);
      var split = l5.recipients.map(function (r) {
        return '<div class="kv"><span class="k">' + esc(r.name) + " · " + r.pct + '%</span><span class="v">' + fmt(l5.amount * r.pct / 100) + " tUSD8</span></div>";
      }).join("");
      openSheet("<h3>" + esc(l5.title) + "</h3><p>Payment link •••• " + l5.last4 + " · created " + l5.created + " · Aevum testnet</p>" +
        '<div style="margin-top:12px">' + split +
        '<div class="kv"><span class="k">Received</span><span class="v">' + fmt(l5.totalReceived) + " tUSD8 · " + l5.payments + ' payments</span></div>' +
        '<div class="kv"><span class="k">Spend cap</span><span class="v">' + (l5.spendCap ? fmt0(l5.spendCap) + " tUSD8" : "None") + "</span></div></div>" +
        '<div class="copy-row"><code>pay.html?link=' + l5.id + '</code><button class="btn btn-light" style="min-height:40px;padding:8px 14px" data-act="copy-link">' + I.copy + " Copy</button></div>" +
        '<a class="btn btn-light btn-block" style="margin-top:10px;text-decoration:none" target="_blank" rel="noopener" href="pay.html?link=' + l5.id + '">Buka halaman bayar ↗</a>' +
        '<div class="btn-stack"><button class="btn btn-black btn-block" data-act="open-send" data-mode="request">Create similar link</button>' +
        (l5.active ? '<button class="btn btn-red btn-block" data-act="revoke" data-id="' + l5.id + '">Revoke link</button>' : "") +
        '<button class="btn btn-light btn-block" data-act="close-sheet">Close</button></div>');
    } else if (act === "revoke") {
      var l6 = findLink(id);
      var Wr = window.AevumWallet;
      if (Wr && Wr.isRealMode() && l6.onchainId != null) {
        toast("Mencabut tautan di kontrak…");
        Wr.revokeOnChain(l6.onchainId).then(function () { l6.active = false; closeSheet(); rerenderCurrent(); toast("Link revoked — pay page is now inactive"); })
          .catch(function (e) { toast(Wr.friendlyError(e)); });
        return;
      }
      l6.active = false;
      closeSheet(); rerenderCurrent(); toast("Link revoked — pay page is now inactive");
    } else if (act === "copy-link") {
      toast("Payment link copied");
    } else if (act === "copy-addr") {
      var wa = window.AevumWallet;
      var addrC = (wa && wa.state.address) || "0x7a3F000000000000000000000000000000003f9c";
      if (navigator.clipboard) navigator.clipboard.writeText(addrC).catch(function () {});
      toast("Alamat wallet disalin");
    } else if (act === "open-qr") {
      navigate("receive");
    } else if (act === "notif-detail") {
      var nid = el.getAttribute("data-id");
      var n = (D.notifications || []).filter(function (x) { return String(x.id) === String(nid); })[0] || {};
      var Wx = window.AevumWallet;
      openSheet("<h3>Pembayaran masuk</h3><p>" + esc(n.message || "Pembayaran ke tautan kamu.") + "</p>" +
        '<div style="margin-top:12px"><div class="kv"><span class="k">Nominal diterima</span><span class="v">' + fmt(Number(n.amount) || 0) + ' tUSD8</span></div>' +
        '<div class="kv"><span class="k">Pembayar</span><span class="v" style="font-family:var(--mono);font-size:12px">' + esc(window.AevumAPI ? window.AevumAPI.shortAddr(n.payer) : (n.payer || "-")) + "</span></div>" +
        '<div class="kv"><span class="k">Waktu</span><span class="v">' + esc(window.AevumAPI ? window.AevumAPI.fmtTime(n.createdAt) : "") + "</span></div>" +
        '<div class="kv"><span class="k">Tx hash</span><span class="v" style="font-family:var(--mono);font-size:12px">' + esc(n.txHash ? (n.txHash.slice(0, 10) + "…" + n.txHash.slice(-6)) : "-") + "</span></div></div>" +
        '<div class="btn-stack">' + (n.txHash && Wx ? '<a class="btn btn-black btn-block" target="_blank" rel="noopener" href="' + Wx.explorerTx(n.txHash) + '">Lihat di explorer ↗</a>' : "") +
        '<button class="btn btn-light btn-block" data-act="close-sheet">Tutup</button></div>');
    } else if (act === "onboard-connect") {
      connectWalletUI();
    } else if (act === "onboard-demo") {
      try { sessionStorage.setItem("aevumpay-onboarded", "1"); } catch (e) {}
      navigate("home");
    } else if (act === "onboard-new") {
      window.open("https://metamask.io/download/", "_blank", "noopener");
      toast("Pasang MetaMask, buat wallet, lalu kembali & hubungkan");
    } else if (act === "tx-detail") {
      var tname = el.getAttribute("data-name");
      var tx = D.transactions.filter(function (t) { return t.name === tname; })[0] || {};
      var W2 = window.AevumWallet;
      var hash = tx.txHash || "0x9f2c…a41d";
      openSheet("<h3>" + esc(tname) + "</h3><p>Confirmed on Aevum testnet. Splits were delivered to all recipients in a single transaction.</p>" +
        '<div style="margin-top:12px"><div class="kv"><span class="k">Network</span><span class="v">Aevum testnet</span></div>' +
        '<div class="kv"><span class="k">Token</span><span class="v">tUSD8</span></div>' +
        (tx.payer ? '<div class="kv"><span class="k">Pembayar</span><span class="v" style="font-family:var(--mono);font-size:12px">' + esc(window.AevumAPI ? window.AevumAPI.shortAddr(tx.payer) : tx.payer) + "</span></div>" : "") +
        '<div class="kv"><span class="k">Waktu</span><span class="v">' + esc(tx.when || "") + "</span></div>" +
        '<div class="kv"><span class="k">Tx hash</span><span class="v" style="font-family:var(--mono);font-size:12.5px">' + esc(hash.length > 20 ? hash.slice(0, 10) + "…" + hash.slice(-6) : hash) + '</span></div>' +
        '<div class="kv"><span class="k">Status</span><span class="v" style="color:var(--green-tx)">Confirmed</span></div></div>' +
        '<div class="btn-stack">' + (tx.txHash && W2 ? '<a class="btn btn-black btn-block" target="_blank" rel="noopener" href="' + W2.explorerTx(tx.txHash) + '">View on explorer ↗</a>' : '<button class="btn btn-black btn-block" data-act="close-sheet">View on explorer (mock)</button>') +
        '<button class="btn btn-light btn-block" data-act="close-sheet">Close</button></div>');
    } else if (act === "bell") {
      navigate("notifications");
    } else if (act === "toast") {
      toast(el.getAttribute("data-msg"));
    } else if (act === "close-sheet") {
      closeSheet();
    }
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    if (el.closest(".grid-item")) return;
    handleAct(el.getAttribute("data-act"), el);
  });

  /* ---------- grid ---------- */
  function gridItem(num, title, desc, html) {
    return '<div class="grid-item"><div class="grid-label"><span class="num">' + num + '</span><div><h3>' + title + "</h3><p>" + desc + '</p></div></div>' +
      '<div class="phone"><div class="phone-screen">' + html + "</div></div></div>";
  }
  document.getElementById("screenGrid").innerHTML = Object.keys(SCREENS).map(function (k, i) {
    return gridItem("0" + (i + 1), SCREENS[k].label, SCREENS[k].desc, SCREENS[k].render());
  }).join("");

  /* ---------- wallet UI (header di luar HP + status mode) ---------- */
  function refreshWalletUI() {
    var W = window.AevumWallet;
    var btn = document.getElementById("btnWallet");
    var chip = document.getElementById("walletChip");
    var badge = document.getElementById("modeBadge");
    var mtext = document.getElementById("modeText");
    if (!W || !btn) return;
    var s = W.state;
    if (s.address) {
      btn.textContent = s.chainOk ? "Wallet Terhubung" : "Pindah ke Aevum";
      btn.disabled = false;
      chip.hidden = false;
      document.getElementById("walletAddr").textContent = W.short(s.address);
      document.getElementById("walletBal").textContent = s.balance != null ? fmt(s.balance) + " tUSD8" : "";
    } else {
      btn.textContent = "Hubungkan Wallet";
      chip.hidden = true;
    }
    var real = W.isRealMode();
    badge.classList.toggle("real", real);
    mtext.textContent = real ? "Mode nyata · Aevum testnet" : (s.address ? "Wallet terhubung · kontrak belum ter-deploy (demo)" : "Mode demo");
  }
  function connectWalletUI() {
    var W = window.AevumWallet;
    if (!W) return;
    if (W.state.address && !W.state.chainOk) {
      W.ensureChain().then(function (ok) { refreshWalletUI(); toast(ok ? "Sudah di jaringan Aevum" : "Ganti jaringan manual di MetaMask ke QDay Aevum (44005)"); });
      return;
    }
    if (W.state.address) { toast("Wallet sudah terhubung: " + W.short(W.state.address)); return; }
    if (!W.hasWallet()) {
      openSheet("<h3>Belum ada wallet</h3><p>Browser ini belum punya wallet. Pasang MetaMask, buat wallet baru, lalu kembali ke sini dan ketuk Hubungkan Wallet. Kamu juga bisa lanjut mode demo tanpa wallet.</p>" +
        '<div class="btn-stack"><a class="btn btn-black btn-block" target="_blank" rel="noopener" href="https://metamask.io/download/">Pasang MetaMask ↗</a><button class="btn btn-light btn-block" data-act="close-sheet">Lanjut mode demo</button></div>');
      return;
    }
    W.connect().then(function () {
      try { sessionStorage.setItem("aevumpay-onboarded", "1"); } catch (e) {}
      refreshWalletUI();
      if (window.AevumAPI && W.state.address) {
        window.AevumAPI.subscribe(W.state.address).catch(function () {});
        window.AevumAPI.hydrate(D).then(function () { rerenderCurrent(); });
      }
      toast("Wallet terhubung " + W.short(W.state.address));
      if (current === "onboarding") navigate("home"); else rerenderCurrent();
    }).catch(function (e) { toast(W.friendlyError(e)); });
  }
  var btnW = document.getElementById("btnWallet");
  if (btnW) btnW.addEventListener("click", connectWalletUI);
  if (window.AevumWallet) window.AevumWallet.onChange(function () { refreshWalletUI(); });

  /* ---------- init live phone ---------- */
  var startScreen = "home";
  try { if (!sessionStorage.getItem("aevumpay-onboarded")) startScreen = "onboarding"; } catch (e) {}
  liveScreen.innerHTML = "";
  currentLayer = makeLayer(renderLive(startScreen), true);
  liveScreen.appendChild(currentLayer);
  var navWrap = document.createElement("div");
  navWrap.innerHTML = floatNav("home");
  liveNav = navWrap.firstChild;
  liveScreen.appendChild(liveNav);
  current = startScreen;
  renderJump();
  refreshWalletUI();
  /* Data nyata dari backend bila hidup; gagal → mock tetap (mode demo utuh). */
  if (window.AevumAPI) {
    window.AevumAPI.hydrate(D).then(function (ok) {
      if (ok && current !== "onboarding") rerenderCurrent();
      if (ok) toast("Data backend terhubung");
    });
  }
})();
