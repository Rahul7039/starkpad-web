"use strict";
/* ============================================================
   STARKPAD — shared shell: ticker, masthead, search, notifications,
   currency, wallet modal, footer, mobile bottom nav.
   Loads after data.js, before page JS. Currency is restored on
   DOMContentLoaded here — this handler is registered first, so it
   runs before any page handler.
   ============================================================ */

/* ---------- helpers local to the shell ---------- */
function fakeAddr(seed){ var r = rng(seed*7+3), hex = "0123456789abcdef", s = "0x"; for(var i=0;i<40;i++) s += hex[Math.floor(r()*16)]; return s; }
function openToken(id){ location.href = "token.html?id=" + id; }

var WM_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="2" transform="rotate(45 12 12)" fill="none" stroke="#B9BDC7" stroke-width="1.6"/><rect x="8" y="8" width="8" height="8" rx="1" transform="rotate(45 12 12)" fill="#C8A96E"/></svg>';
var BELL_ICON = '<svg viewBox="0 0 24 24"><path d="M18 9.5a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15.5 18 9.5"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>';
var SEARCH_ICON = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16.7 16.7"/></svg>';

var NAV = [
  ["discover","Discover","discover.html"],
  ["launch","Launch","launch/"],
  ["leaderboard","Leaderboard","leaderboard.html"],
  ["portfolio","Portfolio","portfolio.html"],
  ["watchlist","Watchlist","watchlist.html"],
  ["rewards","Rewards","rewards.html"],
  ["profile","Profile","profile.html"]
];

/* ---------- ticker (ported from app/js/board.js) ---------- */
function renderTicker(){
  var track = $("#tickerTrack"); if(!track) return;
  var items = TICKER_SRC.map(function(x,i){
    var t = null; for(var j=0;j<TOKENS.length;j++) if(TOKENS[j].tick===x[0]) t = TOKENS[j];
    var av = t ? '<span class="av">'+artMedia(t,15)+'</span>' : '';
    return '<span class="tk">'+av+'<b>$'+esc(x[0])+'</b><span class="'+(x[1]==="BUY"?"buy":"sell")+'">'+x[1]+'</span>'+fmtVal(x[2])+'<span class="age">'+((i*37)%58+1)+'s ago</span></span>';
  }).join("");
  track.innerHTML = items + items; /* duplicated track for the marquee loop */
}

/* ---------- shell render ---------- */
function renderShell(){
  var page = document.body.getAttribute("data-page") || "";
  var head = $("#siteHead"); if(!head) return;
  var nav = NAV.map(function(n){
    return '<a href="'+n[2]+'"'+(page===n[0] ? ' class="active"' : '')+'>'+n[1]+'</a>';
  }).join("");
  head.innerHTML =
    '<div class="ticker" aria-hidden="true"><div class="ticker-track" id="tickerTrack"></div></div>' +
    '<header class="masthead"><div class="masthead-in">' +
      '<a class="wm" href="index.html">'+WM_GLYPH+'<span class="wm-name">STARKPAD</span><span class="codetag">Codename</span></a>' +
      '<nav class="mainnav">'+nav+'</nav>' +
      '<div class="head-right">' +
        '<div class="gsearch">'+SEARCH_ICON+'<input id="gsearchInput" type="text" placeholder="Search tokens, creators, addresses" autocomplete="off" spellcheck="false"><div class="gsearch-results hidden" id="gsearchResults"></div></div>' +
        '<button class="icon-btn" id="bellBtn" aria-label="Notifications">'+BELL_ICON+'</button>' +
        '<div class="seg" id="currSeg"><button data-cur="STRK">STRK</button><button data-cur="USD">USD</button></div>' +
        '<button class="btn-primary" id="connectBtn">Connect Wallet</button>' +
      '</div>' +
    '</div></header>' +
    '<div class="notif-panel hidden" id="notifPanel">' +
      '<div class="np-head"><b>Notifications</b><span class="demotag">Demo</span></div>' +
      '<div class="np-empty"><span class="micro">Nothing here yet</span>No notifications. When the Sepolia deploy goes live, graduations, price alerts and launches you follow will land here — nothing is sent in this preview.</div>' +
      '<div class="np-prefs">' +
        '<button class="np-row" data-npref="graduations"><span><span class="np-t">Graduations</span><span class="np-s">When a token fills the curve and moves to Ekubo</span></span><span class="toggle" aria-hidden="true"></span></button>' +
        '<button class="np-row" data-npref="price"><span><span class="np-t">Price alerts</span><span class="np-s">Big moves on tokens you watch</span></span><span class="toggle" aria-hidden="true"></span></button>' +
        '<button class="np-row" data-npref="launches"><span><span class="np-t">New launches</span><span class="np-s">Fresh tokens as they hit the pad</span></span><span class="toggle" aria-hidden="true"></span></button>' +
      '</div>' +
    '</div>';
  renderTicker();
  $("#connectBtn").addEventListener("click", openWallet);
  bindGSearch(); bindNotifs(); bindCurrencySeg();
}

function renderFoot(){
  var foot = $("#siteFoot"); if(!foot) return;
  foot.innerHTML =
    '<footer class="sitefoot"><div class="foot-in">' +
      '<div class="foot-brand"><a class="wm" href="index.html">'+WM_GLYPH+'<span class="wm-name">STARKPAD</span><span class="codetag">Codename</span></a>' +
      '<p>A token launchpad on Starknet. Fixed supply, a public bonding curve, and liquidity that locks itself at graduation.</p></div>' +
      '<div class="foot-col"><h4>Product</h4><a href="discover.html">Discover</a><a href="launch/">Launch a token</a><a href="leaderboard.html">Leaderboard</a><a href="rewards.html">Rewards</a></div>' +
      '<div class="foot-col"><h4>Account</h4><a href="portfolio.html">Portfolio</a><a href="watchlist.html">Watchlist</a><a href="profile.html">Profile</a></div>' +
      '<div class="foot-col"><h4>Protocol — locked terms</h4>' +
        '<span class="fl-line">Total fee 1% on every trade</span>' +
        '<span class="fl-line">On the curve — platform 0.4% · creator 0.6%</span>' +
        '<span class="fl-line">After graduation — platform 0.2% · creator 0.2% · LPs 0.6%</span>' +
        '<span class="fl-line">Supply 1B fixed · creator allocation 0</span>' +
        '<span class="fl-line">79.31% curve / 20.69% pool reserve</span>' +
        '<span class="fl-line">Graduates to Ekubo · LP locked forever</span>' +
      '</div>' +
    '</div>' +
    '<div class="foot-bottom"><span>STARKPAD is a codename · Starknet Sepolia preview · Demo data only · Contracts connect at deploy.</span><span>STRK/USD demo rate $0.142</span></div></footer>';
}

function renderChrome(){
  /* wallet modal */
  var modal = document.createElement("div");
  modal.className = "modal-bg"; modal.id = "walletModal";
  modal.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true" aria-label="Connect wallet">' +
      '<div class="m-head"><h3>Connect a wallet</h3><button class="x" id="walletClose" aria-label="Close">&times;</button></div>' +
      '<div class="m-sub">Starknet wallets only. Connecting activates with the Sepolia deploy — in this preview there is nothing to sign and no transaction is prepared.</div>' +
      '<button class="wallet-row" data-wallet="Argent"><span class="wic">A</span><span><span class="wn">Argent</span><span class="ws">Argent X · Starknet</span></span><span class="warr">&rarr;</span></button>' +
      '<button class="wallet-row" data-wallet="Braavos"><span class="wic">B</span><span><span class="wn">Braavos</span><span class="ws">Braavos · Starknet</span></span><span class="warr">&rarr;</span></button>' +
      '<div class="warn" id="walletMsg"></div>' +
    '</div>';
  document.body.appendChild(modal);
  modal.addEventListener("click", function(e){ if(e.target === modal) closeWallet(); });
  $("#walletClose").addEventListener("click", closeWallet);
  $$("#walletModal [data-wallet]").forEach(function(b){
    b.addEventListener("click", function(){ walletSoon(b.getAttribute("data-wallet")); });
  });

  /* mobile bottom nav */
  var page = document.body.getAttribute("data-page") || "";
  var items = [
    ["discover","Discover","discover.html",'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16.7 16.7"/></svg>'],
    ["launch","Launch","launch/",'<svg viewBox="0 0 24 24"><path d="M12 19V5m0 0l-6 6m6-6l6 6"/></svg>'],
    ["watchlist","Watchlist","watchlist.html",'<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>'],
    ["rewards","Rewards","rewards.html",'<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5.5"/><path d="M8.8 13.5L7 21l5-2.6L17 21l-1.8-7.5"/></svg>'],
    ["profile","Profile","profile.html",'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>']
  ];
  var nav = document.createElement("nav");
  nav.id = "bottomNav";
  nav.innerHTML = items.map(function(it){
    return '<a href="'+it[2]+'"'+(page===it[0] ? ' class="active"' : '')+'>'+it[3]+it[1]+'</a>';
  }).join("");
  document.body.appendChild(nav);
}

/* ---------- wallet (honest stub, ported from app/js/wallet.js) ---------- */
function openWallet(){ var m = $("#walletModal"); if(m) m.classList.add("open"); var msg = $("#walletMsg"); if(msg) msg.textContent = ""; }
function closeWallet(){ var m = $("#walletModal"); if(m) m.classList.remove("open"); }
function walletSoon(name){ var msg = $("#walletMsg"); if(msg) msg.innerHTML = name.toUpperCase() + " CONNECT ACTIVATES WITH THE SEPOLIA DEPLOY.<br>Nothing to sign in this preview."; }

/* ---------- global search (ported from app/js/app.js) ---------- */
function gsearch(q){
  q = q.trim().toLowerCase(); if(!q) return "";
  var toks = TOKENS.filter(function(t){ return t.tick.toLowerCase().indexOf(q) >= 0 || t.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
  var creators = [];
  TOKENS.forEach(function(t){ if(creators.indexOf(t.creator) < 0 && (t.creator.toLowerCase().indexOf(q) >= 0 || handleOf(t).toLowerCase().indexOf(q) >= 0)) creators.push(t.creator); });
  creators = creators.slice(0, 3);
  var byAddr = q.length >= 4 ? TOKENS.filter(function(t){ return fakeAddr(t.seed).toLowerCase().indexOf(q) >= 0; }).slice(0, 3) : [];
  var h = "";
  if(toks.length) h += '<div class="gs-group">Tokens</div>' + toks.map(function(t){
    return '<button class="gs-row" data-gopen="'+t.id+'">'+artMedia(t,26)+'<span class="gs-name">'+esc(t.name)+'</span><span class="gs-sub">$'+esc(t.tick)+' &middot; '+fmtVal(t.mcap)+'</span></button>'; }).join("");
  if(creators.length) h += '<div class="gs-group">Creators</div>' + creators.map(function(cr){
    var tt = null; TOKENS.forEach(function(x){ if(x.creator === cr && (!tt || x.vol > tt.vol)) tt = x; });
    return '<button class="gs-row" data-gopen="'+tt.id+'"><span class="gs-av">'+esc(handleOf(tt).charAt(1).toUpperCase())+'</span><span class="gs-name">'+esc(handleOf(tt))+'</span><span class="gs-sub">'+esc(cr)+' &middot; top token $'+esc(tt.tick)+'</span></button>'; }).join("");
  if(byAddr.length) h += '<div class="gs-group">Contract addresses</div>' + byAddr.map(function(t){
    return '<button class="gs-row" data-gopen="'+t.id+'">'+artMedia(t,26)+'<span class="gs-name">$'+esc(t.tick)+'</span><span class="gs-sub">'+fakeAddr(t.seed).slice(0, 14)+'&hellip; (demo)</span></button>'; }).join("");
  return h || '<div class="gs-none">No matches in the demo set.</div>';
}
function bindGSearch(){
  var inp = $("#gsearchInput"), box = $("#gsearchResults"); if(!inp || !box) return;
  function run(){
    var h = gsearch(inp.value);
    box.innerHTML = h; box.classList.toggle("hidden", !inp.value.trim());
    $$("#gsearchResults [data-gopen]").forEach(function(el){ el.addEventListener("click", function(){
      box.classList.add("hidden"); inp.value = ""; openToken(el.getAttribute("data-gopen"));
    }); });
  }
  inp.addEventListener("input", run);
  inp.addEventListener("focus", run);
  document.addEventListener("click", function(e){ if(!e.target.closest(".gsearch")) box.classList.add("hidden"); });
  inp.addEventListener("keydown", function(e){ if(e.key === "Escape"){ box.classList.add("hidden"); } });
}

/* ---------- notifications (ported from app/js/app.js) ---------- */
var NOTIF_KEYS = ["graduations", "price", "launches"];
function notifPrefs(){ var p = lsGet("starkpad-notifprefs", {}); NOTIF_KEYS.forEach(function(k){ if(p[k] === undefined) p[k] = true; }); return p; }
function bindNotifs(){
  var bell = $("#bellBtn"), panel = $("#notifPanel"); if(!bell || !panel) return;
  bell.addEventListener("click", function(e){ e.stopPropagation(); panel.classList.toggle("hidden"); });
  document.addEventListener("click", function(e){ if(!panel.classList.contains("hidden") && !e.target.closest("#notifPanel") && !e.target.closest("#bellBtn")) panel.classList.add("hidden"); });
  var prefs = notifPrefs();
  $$("#notifPanel [data-npref]").forEach(function(b){
    var k = b.getAttribute("data-npref");
    var tog = b.querySelector(".toggle");
    if(tog) tog.classList.toggle("on", !!prefs[k]);
    b.addEventListener("click", function(){
      prefs[k] = !prefs[k]; if(tog) tog.classList.toggle("on", prefs[k]); lsSet("starkpad-notifprefs", prefs);
    });
  });
}

/* ---------- currency ---------- */
function syncCurrSeg(){
  $$("#currSeg button").forEach(function(b){ b.classList.toggle("active", b.getAttribute("data-cur") === state.currency); });
}
function setCurrency(c){
  if(c !== "STRK" && c !== "USD") return;
  state.currency = c;
  try{ localStorage.setItem("starkpad-currency", c); }catch(e){}
  syncCurrSeg();
  renderTicker();
  if(typeof window.__onCurrencyChange === "function") window.__onCurrencyChange();
}
function bindCurrencySeg(){
  $$("#currSeg button").forEach(function(b){
    b.addEventListener("click", function(){ setCurrency(b.getAttribute("data-cur")); });
  });
}
function restoreCurrency(){
  var c = null;
  try{ c = localStorage.getItem("starkpad-currency"); }catch(e){}
  if(c === "STRK" || c === "USD") state.currency = c;
  syncCurrSeg();
}

/* ---------- global keys ---------- */
document.addEventListener("keydown", function(e){
  if(e.key !== "Escape") return;
  closeWallet();
  var panel = $("#notifPanel"); if(panel) panel.classList.add("hidden");
  var box = $("#gsearchResults"); if(box) box.classList.add("hidden");
});

/* ---------- init (registered before page scripts) ---------- */
document.addEventListener("DOMContentLoaded", function(){
  renderShell();
  renderFoot();
  renderChrome();
  restoreCurrency();
});
