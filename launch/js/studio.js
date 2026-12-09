"use strict";
/* ================= STARKPAD LAUNCH STUDIO =================
   Preserved behaviour from the Phase-2 launch form (app/js/create.js + app.js):
   - name/ticker live preview, uppercase ticker transform
   - ticker rules: 2–12 chars, starts with a letter, established tickers blocked
   - description 280 max, initial buy in STRK with the 5-minute / 79% cap rules
   - honest preview-only deploy language (extended into a labelled simulation) */
function $(s){ return document.querySelector(s); }
function $$(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function fmtInt(n){ return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,","); }
function fmtSTRK(n){ return (Math.round(n*100)/100).toFixed(2); }

/* ---- locked protocol model ---- */
var PROTOCOL = {
  supply: 1000000000,
  curvePct: 79.31, reservePct: 20.69, creatorPct: 0,
  curveTokens: 793100000, reserveTokens: 206900000,
  feeTotal: 1.0, feeCurvePlatform: 0.4, feeCurveCreator: 0.6,
  feeGradPlatform: 0.2, feeGradCreator: 0.2, feeGradLP: 0.6,
  gradTarget: 5,            /* STRK — testnet placeholder */
  gasEstimate: 0.42,        /* STRK — labelled estimate */
  vQuote: 2.0               /* virtual STRK reserve used for the first-buy estimate */
};
var BLOCKED_TICKS = ["STRK","ETH","BTC","USDC","USDT"];
var LIVE_TICKS = ["ORBIT","VOID","ATLAS","PULSE","MOONBAG","PHARAOH","GOBLIN","FROCKET","STARKPUP","CAIROCAT","NOODLE","BLOB","ZKROLL","TINY"];
var STEPS = ["Identity","Tokenomics","Configuration","Preview","Deploy"];

/* first-buy estimate on the constant-product curve (virtual reserves) */
function estTokens(strk){
  var b = Math.max(0, strk || 0);
  return PROTOCOL.curveTokens * b / (PROTOCOL.vQuote + b);
}

/* ================= state + drafts ================= */
var LS_DRAFTS = "sp-studio-drafts-v1";
function blankData(){
  return { name:"", symbol:"", desc:"", website:"", x:"", telegram:"", discord:"",
           img:"", imgKind:"", firstBuy:"" };
}
var S = { step:0, draftId:null, data:blankData(), touched:{}, imgName:"" };

function loadDrafts(){
  try{ var d = JSON.parse(localStorage.getItem(LS_DRAFTS) || "[]"); return Array.isArray(d) ? d : []; }
  catch(e){ return []; }
}
function saveDrafts(d){ try{ localStorage.setItem(LS_DRAFTS, JSON.stringify(d)); }catch(e){} }
var saveTimer = null;
function autosave(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function(){
    var drafts = loadDrafts();
    var rec = null;
    for(var i=0;i<drafts.length;i++) if(drafts[i].id === S.draftId) rec = drafts[i];
    var data = JSON.parse(JSON.stringify(S.data));
    if(data.imgKind === "data" && data.img.length > 180000){ data.img = ""; data.imgKind = ""; } /* keep localStorage lean */
    if(!rec){
      rec = { id:S.draftId, updatedAt:Date.now(), data:data };
      drafts.unshift(rec);
    } else { rec.data = data; rec.updatedAt = Date.now(); }
    drafts.sort(function(a,b){ return b.updatedAt - a.updatedAt; });
    saveDrafts(drafts.slice(0,6));
    var t = new Date();
    var hh = ("0"+t.getHours()).slice(-2), mm = ("0"+t.getMinutes()).slice(-2);
    $("#draftStatus").textContent = "Draft saved · " + hh + ":" + mm;
  }, 450);
}

/* ================= validation (preserved rules) ================= */
function looksLikeUrl(v){ return /^https?:\/\/[^\s]+\.[^\s]+/i.test(v) || /^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(v); }
function validateField(key){
  var d = S.data, v = (d[key] || "").trim();
  switch(key){
    case "name":
      if(!v) return "Give the token a name — it is written into the metadata at deployment.";
      if(v.length < 2) return "Name is too short — at least 2 characters.";
      return "";
    case "symbol":
      var s = v.toUpperCase();
      if(!s) return "Choose a symbol — 2–12 characters, starting with a letter.";
      if(s.length < 2) return "Symbol is too short — at least 2 characters.";
      if(s.length > 12) return "Symbol is too long — 12 characters maximum.";
      if(!/^[A-Za-z]/.test(s)) return "Symbol must start with a letter.";
      if(!/^[A-Za-z0-9]+$/.test(s)) return "Letters and numbers only — no spaces or symbols.";
      if(BLOCKED_TICKS.indexOf(s) >= 0) return "$" + s + " is an established ticker and is blocked.";
      if(LIVE_TICKS.indexOf(s) >= 0) return "$" + s + " is already claimed on the pad — tickers are claimed once, for good.";
      return "";
    case "desc":
      if(v.length > 280) return "Description is over the 280-character limit.";
      return "";
    case "imgurl":
      if(v && !looksLikeUrl(v)) return "That does not look like an image URL.";
      return "";
    case "website": case "x": case "telegram": case "discord":
      if(v && !looksLikeUrl(v) && v.charAt(0) !== "@") return "That does not look like a link — include the full URL, or leave it empty.";
      return "";
    case "buy":
      if(v === "") return "";
      var n = parseFloat(v);
      if(isNaN(n) || n < 0) return "Enter an amount of 0 or more STRK.";
      if(n > 1000) return "That exceeds any plausible first buy — check the amount.";
      if(estTokens(n) > PROTOCOL.supply * 0.79) return "That buy would exceed the 79%-of-supply cap enforced by the contract.";
      return "";
  }
  return "";
}
function identityValid(){
  return !validateField("name") && !validateField("symbol") && !validateField("desc") &&
         !validateField("website") && !validateField("x") && !validateField("telegram") &&
         !validateField("discord") && !validateField("imgurl");
}
function paintField(key){
  var msg = S.touched[key] ? validateField(key) : "";
  var m = document.querySelector('[data-msg="'+key+'"]');
  if(m) m.textContent = msg;
  var input = { name:"#f-name", symbol:"#f-symbol", desc:"#f-desc", imgurl:"#f-imgurl",
    website:"#f-web", x:"#f-x", telegram:"#f-tg", discord:"#f-dc", buy:"#f-buy" }[key];
  if(input){ var f = $(input); var wrap = f && f.closest(".field"); if(wrap) wrap.classList.toggle("invalid", !!msg); }
}

/* ================= home ================= */
var TICKER_SRC = [
  ["MOONBAG","BUY",96.47,"2m"],["ORBIT","BUY",184.23,"6m"],["VOID","SELL",412.86,"11m"],
  ["PHARAOH","BUY",230.14,"18m"],["BLOB","SELL",58.93,"24m"],["ATLAS","BUY",521.08,"31m"],
  ["STARKPUP","BUY",12.37,"38m"]
];
var HANDLES = { "0x07f3…9c2A":"@cairoking", "0x51bD…04e7":"@zkqueen", "0x09Aa…F311":"@starkboy",
  "0x6C2e…88bD":"@memelord_sn", "0x3D77…1a90":"@l2larry", "0x48F0…c6E2":"@saharadune" };
var SAMPLE_DRAFT = { id:"sample-ccat", sample:true, updatedAt:Date.now()-1000*60*60*26,
  data:{ name:"Cairo Cat", symbol:"CCAT", desc:"Nine lives, one curve. Written in Cairo, powered by naps and spite.",
    website:"", x:"", telegram:"", discord:"", img:"assets/tok-cairocat.jpg", imgKind:"asset", firstBuy:"0.50" } };

function agoStr(ts){
  var m = Math.max(1, Math.round((Date.now()-ts)/60000));
  if(m < 60) return m + "m ago";
  if(m < 1440) return Math.round(m/60) + "h ago";
  return Math.round(m/1440) + "d ago";
}
function renderHome(){
  /* activity */
  $("#activityFeed").innerHTML = TICKER_SRC.map(function(r){
    return '<div class="act-row"><span class="act-side '+r[1].toLowerCase()+'">'+r[1]+'</span>' +
      '<span><b>'+fmtSTRK(r[2])+' STRK</b> of $'+r[0]+' — curve trade</span>' +
      '<span class="act-time">'+r[3]+'</span></div>';
  }).join("");
  /* previous launches (demo data) */
  var launches = [
    { img:"assets/tok-orbit.jpg", name:"Orbit", tick:"ORBIT", sub:"Graduated · LP locked on Ekubo", badge:"GRADUATED", cls:"", pct:100, raised:"5.00 STRK", fees:"71.05 STRK" },
    { img:"assets/tok-moonbag.jpg", name:"Moonbag", tick:"MOONBAG", sub:"On the curve · 3,119 trades", badge:"ON CURVE", cls:"open", pct:96.4, raised:"4.82 STRK", fees:"41.77 STRK" }
  ];
  $("#launchRows").innerHTML = launches.map(function(l){
    return '<div class="launch-row"><img class="lr-art" src="'+l.img+'" alt="">' +
      '<div class="lr-main"><div class="lr-name">'+l.name+'</div><div class="lr-sub">$'+l.tick+' · '+l.sub+'</div></div>' +
      '<div class="lr-stat"><span>RAISED</span><b>'+l.raised+'</b></div>' +
      '<div class="lr-stat keep"><span>CREATOR FEES</span><b>'+l.fees+'</b></div>' +
      '<div class="lr-prog"><i style="width:'+l.pct+'%"></i></div>' +
      '<span class="lr-badge '+l.cls+'">'+l.badge+'</span></div>';
  }).join("");
  /* drafts */
  var drafts = loadDrafts();
  var hasReal = drafts.length > 0;
  var list = hasReal ? drafts.slice() : [SAMPLE_DRAFT];
  $("#draftCount").textContent = hasReal ? drafts.length + (drafts.length===1 ? " draft" : " drafts") + " · stored in this browser" : "sample shown — yours will live here";
  $("#draftList").innerHTML = list.map(function(d){
    var data = d.data || {};
    var art = data.img ? '<img class="draft-art" src="'+esc(data.img)+'" alt="">'
      : '<span class="draft-init">'+esc((data.name || "?").trim().charAt(0).toUpperCase() || "?")+'</span>';
    var stepName = d.step != null ? STEPS[d.step] : "Identity";
    return '<button class="draft-row" data-draft="'+esc(d.id)+'">' + art +
      '<span class="draft-main"><span class="draft-name">'+esc(data.name || "Untitled token")+'</span>' +
      '<span class="draft-meta" style="display:block">$'+esc((data.symbol||"—").toUpperCase())+' · Stage: '+stepName+' · Edited '+agoStr(d.updatedAt)+'</span></span>' +
      (d.sample ? '<span class="draft-tag">SAMPLE</span>' : '<span class="draft-tag real">DRAFT</span>') +
      '<span class="draft-arr">&#8594;</span></button>';
  }).join("");
  $$("#draftList [data-draft]").forEach(function(b){
    b.addEventListener("click", function(){ openDraft(b.getAttribute("data-draft")); });
  });
  $("#btnResume").hidden = !hasReal;
}
function openDraft(id){
  if(id === SAMPLE_DRAFT.id){
    S.draftId = "draft-" + Date.now();
    S.data = JSON.parse(JSON.stringify(SAMPLE_DRAFT.data));
    S.step = 0;
  } else {
    var drafts = loadDrafts(), rec = null;
    for(var i=0;i<drafts.length;i++) if(drafts[i].id === id) rec = drafts[i];
    if(!rec) return;
    S.draftId = rec.id;
    S.data = Object.assign(blankData(), rec.data);
    S.step = rec.step || 0;
  }
  S.touched = {};
  enterWorkspace();
}
function newDraft(){
  S.draftId = "draft-" + Date.now();
  S.data = blankData();
  S.step = 0; S.touched = {};
  enterWorkspace();
  autosave();
}

/* ================= router ================= */
function show(view){
  $("#view-home").hidden = view !== "home";
  $("#view-create").hidden = view !== "create";
  window.scrollTo(0,0);
}
function route(){
  var h = (location.hash || "#home").replace(/^#\/?/, "");
  var parts = h.split("/");
  if(parts[0] === "create"){
    var idx = STEPS.indexOf(cap(parts[1] || ""));
    if(S.draftId == null){ newDraftSilent(); }
    show("create");
    if(idx >= 0 && idx !== S.step) setStep(idx, true);
    syncWorkspace();
  } else {
    show("home");
    renderHome();
  }
}
function cap(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s; }
function newDraftSilent(){
  var drafts = loadDrafts();
  if(drafts.length){ var r = drafts[0]; S.draftId = r.id; S.data = Object.assign(blankData(), r.data); S.step = r.step || 0; }
  else { S.draftId = "draft-" + Date.now(); S.data = blankData(); S.step = 0; }
}
function enterWorkspace(){
  syncWorkspace();
  location.hash = "#create/" + STEPS[S.step].toLowerCase();
  show("create");
}

/* ================= workspace sync ================= */
function artHTML(cls){
  var d = S.data;
  if(d.img) return '<img class="'+cls+'" src="'+esc(d.img)+'" alt="">';
  var ch = (d.name || d.symbol || "?").trim().charAt(0).toUpperCase() || "?";
  return '<span class="'+cls.replace("pv-art","pv-init")+'">'+esc(ch)+'</span>';
}
function previewHTML(large){
  var d = S.data;
  var name = d.name.trim() || "Your Token";
  var tick = (d.symbol.trim() || "TOKEN").toUpperCase();
  var buy = parseFloat(d.firstBuy) || 0;
  var grid = "";
  var rows = 5, cols = 12;
  for(var r2=1;r2<rows;r2++) grid += '<line x1="0" y1="'+(r2*118/rows)+'" x2="100%" y2="'+(r2*118/rows)+'" stroke="rgba(242,238,227,.05)"/>';
  for(var c=1;c<cols;c++) grid += '<line x1="'+(c*100/cols)+'%" y1="0" x2="'+(c*100/cols)+'%" y2="100%" stroke="rgba(242,238,227,.04)"/>';
  return '<div class="pv'+(large ? " large" : "")+'">' +
    '<div class="pv-head">' + artHTML("pv-art") +
      '<div style="min-width:0"><div class="pv-name">'+esc(name)+'</div><div class="pv-tick">$'+esc(tick)+' · STARKNET</div></div>' +
      '<span class="pv-tag">PREVIEW</span></div>' +
    '<div class="pv-chart"><svg preserveAspectRatio="none" viewBox="0 0 300 118">' + grid +
      '<path d="M0,104 C60,100 110,92 160,74 C210,56 250,40 300,18" fill="none" stroke="rgba(155,161,168,.4)" stroke-width="1.4" stroke-dasharray="4 4"/></svg>' +
      '<div class="pv-watermark">PREVIEW — NO TRADES YET</div></div>' +
    '<div class="pv-stats"><div><span>PRICE</span><b>—</b></div><div><span>MARKET CAP</span><b>—</b></div><div><span>HOLDERS</span><b>0</b></div><div><span>CURVE</span><b>0.0%</b></div></div>' +
    '<div class="pv-trade"><div class="pv-tabs"><span class="on">Buy</span><span>Sell</span></div>' +
      '<div class="pv-amount"><span>0.00</span><span>STRK</span></div>' +
      '<button class="pv-buybtn" disabled>Buy $'+esc(tick)+' — preview only</button></div>' +
    '<div class="pv-bar"><i style="width:79.31%;background:#2E6BFF"></i><i style="width:20.69%;background:#B9BDC7"></i></div>' +
    '<div class="pv-nomics">' +
      '<div class="kv"><span>Supply</span><b>1,000,000,000</b></div>' +
      '<div class="kv"><span>Curve / Reserve / Creator</span><b>79.31 / 20.69 / 0</b></div>' +
      '<div class="kv"><span>Trade fee</span><b>1% · 0.4 / 0.6</b></div>' +
      (buy > 0 ? '<div class="kv"><span>Creator first buy</span><b>'+fmtSTRK(buy)+' STRK</b></div>' : '') +
    '</div>' +
    '<div class="pv-creator"><span>Creator</span><b>You · wallet connects at deploy</b></div>' +
  '</div>';
}
function summaryHTML(){
  var d = S.data;
  var buy = parseFloat(d.firstBuy) || 0;
  var rows = [
    ["Token", '<b class="txt">'+esc(d.name.trim() || "Untitled")+' · $'+esc((d.symbol.trim()||"—").toUpperCase())+'</b>'],
    ["Total supply", "<b>1,000,000,000</b>"],
    ["On the curve", "<b>79.31%</b>"],
    ["Graduation reserve", "<b>20.69%</b>"],
    ["Creator allocation", "<b>0</b>"],
    ["Trade fee", "<b>1% · 0.4 / 0.6</b>"],
    ["Graduation", "<b>5 STRK</b>"],
    ["First buy", "<b>"+fmtSTRK(buy)+" STRK</b>"],
    ["Launch fee", "<b>None</b>"]
  ];
  return rows.map(function(r){ return '<div class="kv"><span>'+r[0]+'</span>'+r[1]+'</div>'; }).join("") +
    '<div class="sum-note">Every figure above is fixed by the protocol except your first buy. Summary updates live as you work.</div>';
}
function syncWorkspace(){
  var d = S.data;
  $("#f-name").value = d.name; $("#f-symbol").value = d.symbol; $("#f-desc").value = d.desc;
  $("#f-web").value = d.website; $("#f-x").value = d.x; $("#f-tg").value = d.telegram; $("#f-dc").value = d.discord;
  $("#f-buy").value = d.firstBuy; $("#f-buy2").value = d.firstBuy;
  $("#f-imgurl").value = d.imgKind === "url" ? d.img : "";
  $("#descCount").textContent = d.desc.length + " / 280";
  syncArt(); syncBuy(false); renderPreviews(); paintAll();
  $("#wsTokenName").textContent = d.name.trim() || "Untitled";
  setStep(S.step, true);
}
function syncArt(){
  var d = S.data, has = !!d.img;
  $("#upImg").hidden = !has;
  $("#upEmpty").style.display = has ? "none" : "";
  $("#upBar").hidden = !has;
  if(has){ $("#upImg").src = d.img; $("#upName").textContent = S.imgName || "artwork"; }
}
function renderPreviews(){
  $("#previewRail").innerHTML = previewHTML(false);
  $("#previewLarge").innerHTML = previewHTML(true);
  $("#summaryCard").innerHTML = summaryHTML();
  var buy = parseFloat(S.data.firstBuy) || 0;
  $("#buyEst").textContent = "≈ " + fmtInt(estTokens(buy)) + " tokens";
  $("#buyEst2").textContent = "≈ " + fmtInt(estTokens(buy)) + " tokens (estimate)";
  $("#buyShare").textContent = (estTokens(buy)/PROTOCOL.supply*100).toFixed(2) + "%";
}
function paintAll(){
  ["name","symbol","desc","imgurl","website","x","telegram","discord","buy"].forEach(paintField);
}

/* ================= steps ================= */
function setStep(n, silent){
  S.step = Math.max(0, Math.min(4, n));
  $$(".step").forEach(function(p){ p.hidden = parseInt(p.getAttribute("data-panel"),10) !== S.step; });
  $$("#tlList li").forEach(function(li){
    var i = parseInt(li.getAttribute("data-step"),10);
    li.classList.toggle("current", i === S.step);
    li.classList.toggle("done", i < S.step);
    li.querySelector(".tl-state").textContent = i === S.step ? "Current" : (i < S.step ? "Complete" : "Upcoming");
  });
  $("#tlFill").style.width = ((S.step+1)/5*100) + "%";
  var active = $(".step:not([hidden])");
  if(active && !silent){ active.style.animation = "none"; void active.offsetWidth; active.style.animation = ""; }
  if(S.step === 4) renderDeploy();
  if(S.step === 1) requestAnimationFrame(drawDonut);
  persistStep();
  if(!silent) window.scrollTo({ top:0, behavior:"smooth" });
}
function persistStep(){
  var drafts = loadDrafts();
  for(var i=0;i<drafts.length;i++) if(drafts[i].id === S.draftId) drafts[i].step = S.step;
  saveDrafts(drafts);
}
function gotoStep(n){
  if(n > S.step && S.step === 0 && n >= 1){
    ["name","symbol"].forEach(function(k){ S.touched[k] = true; paintField(k); });
    if(validateField("name") || validateField("symbol")){
      setStep(0, true);
      var bad = validateField("name") ? "#f-name" : "#f-symbol";
      $(bad).focus();
      return;
    }
  }
  S.step = n;
  location.hash = "#create/" + STEPS[n].toLowerCase();
  setStep(n);
}

/* ================= tokenomics visuals ================= */
var DONUT_C = 2 * Math.PI * 84;
function drawDonut(){
  var curve = $("#segCurve"), res = $("#segReserve");
  if(!curve) return;
  var gap = 3;
  var curveLen = DONUT_C * PROTOCOL.curvePct/100;
  var resLen = DONUT_C * PROTOCOL.reservePct/100;
  curve.style.strokeDasharray = "0 " + DONUT_C;
  res.style.strokeDasharray = "0 " + DONUT_C;
  requestAnimationFrame(function(){ requestAnimationFrame(function(){
    curve.style.strokeDasharray = Math.max(0, curveLen - gap) + " " + DONUT_C;
    res.style.strokeDasharray = Math.max(0, resLen - gap) + " " + DONUT_C;
    res.style.strokeDashoffset = -curveLen;
  }); });
}
/* constant-product price curve: price(x) ∝ (V + x)^2, x = STRK raised 0..5 */
function drawCurve(){
  var svg = $("#curveSvg"); if(!svg) return;
  var W = 640, H = 300, L = 54, R = 18, T = 22, B = 36;
  var iw = W - L - R, ih = H - T - B;
  var V = PROTOCOL.vQuote, X = PROTOCOL.gradTarget;
  function price(x){ var p = Math.pow(V + x, 2); return p / Math.pow(V + X, 2); } /* 0..1 */
  function px(x){ return L + iw * x / X; }
  function py(p){ return T + ih * (1 - p); }
  var out = "";
  for(var g=0; g<=4; g++){
    var gy = T + ih * g/4;
    out += '<line x1="'+L+'" y1="'+gy+'" x2="'+(W-R)+'" y2="'+gy+'" stroke="rgba(242,238,227,.06)"/>';
    out += '<text x="'+(L-9)+'" y="'+(gy+3)+'" text-anchor="end" font-size="9.5" fill="#9BA1A8" font-family="IBM Plex Mono">'+(100 - g*25)+'%</text>';
  }
  for(var gx=0; gx<=5; gx++){
    var xx = px(gx);
    out += '<text x="'+xx+'" y="'+(H-14)+'" text-anchor="middle" font-size="9.5" fill="#9BA1A8" font-family="IBM Plex Mono">'+gx+'</text>';
  }
  out += '<text x="'+(L+iw/2)+'" y="'+(H-1)+'" text-anchor="middle" font-size="8.5" letter-spacing="2" fill="#9BA1A8" font-family="Manrope" font-weight="700">STRK RAISED</text>';
  var d = "";
  for(var i=0;i<=60;i++){ var x = X * i/60; d += (i===0 ? "M" : "L") + px(x).toFixed(1) + "," + py(price(x)).toFixed(1) + " "; }
  out += '<path d="'+d+'L'+px(X)+','+(T+ih)+' L'+L+','+(T+ih)+' Z" fill="rgba(46,107,255,.10)"/>';
  out += '<path d="'+d+'" fill="none" stroke="#2E6BFF" stroke-width="2"/>';
  /* graduation threshold */
  out += '<line x1="'+px(X)+'" y1="'+T+'" x2="'+px(X)+'" y2="'+(T+ih)+'" stroke="rgba(200,169,110,.55)" stroke-dasharray="3 4"/>';
  out += '<text x="'+(px(X)-6)+'" y="'+(T-8)+'" text-anchor="end" font-size="9.5" fill="#C8A96E" font-family="IBM Plex Mono">GRADUATION · 5 STRK</text>';
  /* creator first-buy marker */
  var buy = parseFloat(S.data.firstBuy) || 0;
  var bx = Math.min(buy, X), bp = price(bx);
  out += '<line x1="'+px(bx)+'" y1="'+py(bp)+'" x2="'+px(bx)+'" y2="'+(T+ih)+'" stroke="rgba(242,238,227,.25)" stroke-dasharray="2 3"/>';
  out += '<circle cx="'+px(bx)+'" cy="'+py(bp)+'" r="9" fill="none" stroke="#2E6BFF" stroke-width="1.4"/>';
  out += '<circle cx="'+px(bx)+'" cy="'+py(bp)+'" r="4" fill="#F2EEE3"/>';
  out += '<text x="'+Math.min(px(bx)+14, W-150)+'" y="'+Math.max(py(bp)-12, 14)+'" font-size="10" fill="#F2EEE3" font-family="IBM Plex Mono">YOUR FIRST BUY · '+fmtSTRK(buy)+' STRK</text>';
  svg.innerHTML = out;
  var pct = Math.min(100, buy / X * 100);
  $("#curveProgFill").style.width = pct + "%";
  $("#curveProgMarker").style.left = pct + "%";
  $("#curveProgText").textContent = fmtSTRK(buy) + " STRK of 5 STRK · " + pct.toFixed(1) + "%";
}

/* ================= first buy binding ================= */
function syncBuy(fromRange){
  var buy = parseFloat(S.data.firstBuy) || 0;
  var r = $("#f-buy-range");
  r.value = Math.min(5, buy);
  r.style.setProperty("--fill", (Math.min(5, buy)/5*100) + "%");
  $("#f-buy").value = S.data.firstBuy;
  $("#f-buy2").value = S.data.firstBuy;
  drawCurve();
  renderPreviews();
  paintField("buy");
}
function setBuy(v){
  S.data.firstBuy = v;
  S.touched.buy = true;
  syncBuy(false);
  autosave();
}

/* ================= deploy ================= */
function reviewRow(k, v, mono){
  return '<div class="rt-row"><span>'+k+'</span><b'+(mono ? ' class="mono"' : '')+'>'+v+'</b></div>';
}
function renderDeploy(){
  var d = S.data;
  var buy = parseFloat(d.firstBuy) || 0;
  var links = [d.website, d.x, d.telegram, d.discord].filter(function(v){ return v && v.trim(); }).length;
  $("#reviewTable").innerHTML =
    reviewRow("Token", esc(d.name.trim() || "—") + " · $" + esc((d.symbol.trim()||"—").toUpperCase())) +
    reviewRow("Artwork", d.img ? "Attached — written to token metadata" : "Initial-letter tile (no artwork uploaded)") +
    reviewRow("Description", esc(d.desc.trim() ? (d.desc.trim().length > 64 ? d.desc.trim().slice(0,64) + "…" : d.desc.trim()) : "—")) +
    reviewRow("Links", links + " of 4 provided") +
    reviewRow("Total supply", "1,000,000,000 — fixed, no second mint", true) +
    reviewRow("Allocation", "79.31% curve · 20.69% reserve · 0% creator", true) +
    reviewRow("Creator rewards", "0.6% of curve trades · 0.2% after graduation") +
    reviewRow("Creator first buy", buy > 0 ? fmtSTRK(buy) + " STRK ≈ " + fmtInt(estTokens(buy)) + " tokens (est.)" : "None — launch without buying", true) +
    reviewRow("Graduation", "Automatic at 5 STRK · Ekubo · LP locked forever");
  $("#costTable").innerHTML =
    reviewRow("Deployment gas (estimate)", "≈ " + fmtSTRK(PROTOCOL.gasEstimate) + " STRK", true) +
    reviewRow("Network fee", "Included in the gas estimate") +
    reviewRow("Launch fee", "None — the protocol earns from the 1% trade fee") +
    (buy > 0 ? reviewRow("Your first buy", fmtSTRK(buy) + " STRK", true) : "") +
    reviewRow("Total due at signing", "≈ " + fmtSTRK(PROTOCOL.gasEstimate + buy) + " STRK", true);
  var issues = [];
  if(validateField("name")) issues.push(["Identity", validateField("name")]);
  if(validateField("symbol")) issues.push(["Identity", validateField("symbol")]);
  if(validateField("buy")) issues.push(["Configuration", validateField("buy")]);
  var box = $("#deployIssues");
  if(issues.length){
    box.innerHTML = '<div class="issues"><b>Not deploy-ready yet</b>' + issues.map(function(i){
      return '<div>· '+esc(i[1])+' <button data-goto="'+i[0]+'">Fix in '+i[0]+'</button></div>';
    }).join("") + '</div>';
    $$("#deployIssues [data-goto]").forEach(function(b){
      b.addEventListener("click", function(){ gotoStep(STEPS.indexOf(b.getAttribute("data-goto"))); });
    });
  } else box.innerHTML = "";
  $("#btnDeploy").disabled = issues.length > 0;
}

/* ================= simulation (honest — never a fake tx) ================= */
function openSim(){
  var ov = $("#simOverlay"), st = $("#simStage");
  ov.hidden = false;
  var d = S.data, buy = parseFloat(d.firstBuy) || 0;
  st.innerHTML =
    '<div class="sim-k">WALLET CONFIRMATION — SIMULATION</div>' +
    '<div class="sim-h">Approve in Argent / Braavos</div>' +
    '<p class="sim-p">Your wallet would now show this transaction for signature. In the studio preview, this window is a mock — no wallet is connected.</p>' +
    '<div class="sim-wallet">' +
      reviewRow("Action", "Deploy " + esc(d.name.trim() || "token") + " ($" + esc((d.symbol.trim()||"—").toUpperCase()) + ")") +
      reviewRow("Network", "Starknet Sepolia") +
      reviewRow("Total", "≈ " + fmtSTRK(PROTOCOL.gasEstimate + buy) + " STRK", true) +
    '</div>' +
    '<div class="sim-actions"><button class="btn-ghost-d" id="simCancel">Cancel</button>' +
    '<button class="btn-cobalt" id="simApprove" style="justify-content:center">Approve (simulation)</button></div>';
  $("#simCancel").addEventListener("click", closeSim);
  $("#simApprove").addEventListener("click", runSimTx);
}
function runSimTx(){
  var st = $("#simStage");
  st.innerHTML =
    '<div class="sim-k">BROADCASTING — SIMULATION</div>' +
    '<div class="sim-spinner"></div>' +
    '<div class="sim-steps">' +
      '<div class="done"><span class="ss-ic">&#10003;</span>Calldata built against the factory</div>' +
      '<div class="done"><span class="ss-ic">&#10003;</span>Simulation passed — no errors</div>' +
      '<div><span class="ss-ic">3</span>Sending to wallet…</div>' +
    '</div>';
  setTimeout(finishSim, 1500);
}
function finishSim(){
  var st = $("#simStage"), d = S.data;
  st.innerHTML =
    '<div class="sim-k">SIMULATION COMPLETE</div>' +
    '<div class="sim-h">'+esc(d.name.trim() || "Your token")+' is <em style="color:#2E6BFF">deploy-ready.</em></div>' +
    '<p class="sim-p">The full sequence ran end to end — review, wallet confirmation and broadcast — as a simulation. <b style="color:#F2EEE3">Nothing was signed and nothing was deployed.</b> Real deployment arrives with the Sepolia contract phase, where this same screen ends in one real signature.</p>' +
    '<div class="sim-final-badge"><span>SIMULATED — NO TRANSACTION EXISTS</span></div>' +
    '<div class="sim-actions"><button class="btn-ghost-d" id="simStudio">Back to studio</button>' +
    '<button class="btn-cobalt" id="simDone" style="justify-content:center">Done</button></div>';
  $("#simDone").addEventListener("click", closeSim);
  $("#simStudio").addEventListener("click", function(){ closeSim(); location.hash = "#home"; });
}
function closeSim(){ $("#simOverlay").hidden = true; }

/* ================= bindings ================= */
function bindField(id, key, transform){
  var el = $(id);
  el.addEventListener("input", function(){
    var v = el.value;
    if(transform) v = transform(v);
    if(transform && el.value !== v) el.value = v;
    S.data[key] = v;
    if(key === "desc") $("#descCount").textContent = v.length + " / 280";
    if(key === "name") $("#wsTokenName").textContent = v.trim() || "Untitled";
    paintField(key);
    renderPreviews();
    autosave();
  });
  el.addEventListener("blur", function(){ S.touched[key] = true; paintField(key); });
}
function init(){
  renderHome();
  /* home actions */
  $("#btnStart").addEventListener("click", newDraft);
  $("#tileNew").addEventListener("click", newDraft);
  $("#btnResume").addEventListener("click", function(){
    var drafts = loadDrafts(); if(drafts.length) openDraft(drafts[0].id);
  });
  /* workspace chrome */
  $("#btnBack").addEventListener("click", function(){ location.hash = "#home"; });
  $("#btnExit").addEventListener("click", function(){ autosave(); location.hash = "#home"; });
  $("#btnPreviewToggle").addEventListener("click", function(){ $("#wsGrid").classList.toggle("show-preview"); });
  $$("#tlList li").forEach(function(li){
    li.addEventListener("click", function(){ gotoStep(parseInt(li.getAttribute("data-step"),10)); });
  });
  $$("[data-next]").forEach(function(b){ b.addEventListener("click", function(){ gotoStep(S.step + 1); }); });
  $$("[data-back]").forEach(function(b){ b.addEventListener("click", function(){ gotoStep(S.step - 1); }); });
  /* identity fields */
  bindField("#f-name", "name");
  bindField("#f-symbol", "symbol", function(v){ return v.toUpperCase(); });
  bindField("#f-desc", "desc");
  bindField("#f-web", "website");
  bindField("#f-x", "x");
  bindField("#f-tg", "telegram");
  bindField("#f-dc", "discord");
  bindField("#f-imgurl", "imgurl");
  $("#f-imgurl").addEventListener("input", function(){
    var v = this.value.trim();
    if(v && looksLikeUrl(v)){ S.data.img = v; S.data.imgKind = "url"; S.imgName = "Linked image"; }
    else if(S.data.imgKind === "url"){ S.data.img = ""; S.data.imgKind = ""; }
    syncArt(); renderPreviews();
  });
  /* uploader */
  var up = $("#uploader"), fp = $("#filePick");
  up.addEventListener("click", function(e){ if(e.target.id !== "upRemove") fp.click(); });
  up.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); fp.click(); } });
  ["dragover","dragenter"].forEach(function(ev){ up.addEventListener(ev, function(e){ e.preventDefault(); up.classList.add("drag"); }); });
  ["dragleave","drop"].forEach(function(ev){ up.addEventListener(ev, function(e){ e.preventDefault(); up.classList.remove("drag"); }); });
  up.addEventListener("drop", function(e){ var f = e.dataTransfer.files && e.dataTransfer.files[0]; if(f) readArtwork(f); });
  fp.addEventListener("change", function(){ if(fp.files && fp.files[0]) readArtwork(fp.files[0]); fp.value = ""; });
  $("#upRemove").addEventListener("click", function(e){
    e.stopPropagation();
    S.data.img = ""; S.data.imgKind = ""; S.imgName = "";
    $("#f-imgurl").value = "";
    syncArt(); renderPreviews(); autosave();
  });
  function readArtwork(file){
    if(!/^image\//.test(file.type)) return;
    var rd = new FileReader();
    rd.onload = function(){
      S.data.img = rd.result; S.data.imgKind = "data"; S.imgName = file.name;
      syncArt(); renderPreviews(); autosave();
    };
    rd.readAsDataURL(file);
  }
  /* first buy */
  $("#f-buy").addEventListener("input", function(){ setBuy(this.value); });
  $("#f-buy").addEventListener("blur", function(){ S.touched.buy = true; paintField("buy"); });
  $("#f-buy2").addEventListener("input", function(){ setBuy(this.value); });
  $("#f-buy-range").addEventListener("input", function(){
    S.data.firstBuy = this.value; S.touched.buy = true;
    syncBuy(true); renderPreviews(); autosave();
  });
  /* deploy */
  $("#btnDeploy").addEventListener("click", openSim);
  $("#simOverlay").addEventListener("click", function(e){ if(e.target === this) closeSim(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeSim(); });
  /* donut initial (in case tokenomics is deep-linked) */
  drawDonut();
  window.addEventListener("hashchange", route);
  route();
}
document.addEventListener("DOMContentLoaded", init);
