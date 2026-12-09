"use strict";
/* ================= CHART (first-party canvas chart) ================= */
var fc = { mode:null, forceCanvas:false, hover:-1, series:null, tf:5, tfLabel:"5m", type:"candles",
  src:"close", precision:"default", tz:"UTC", lineStyle:"solid",
  ind:{ sma:false, ema:false, bb:false, vol:true } };
var TFS = [ {m:1,l:"1m",full:"1 minute",g:"MINUTES"},{m:5,l:"5m",full:"5 minutes",g:"MINUTES"},
  {m:15,l:"15m",full:"15 minutes",g:"MINUTES"},{m:30,l:"30m",full:"30 minutes",g:"MINUTES"},
  {m:60,l:"1h",full:"1 hour",g:"HOURS"},{m:240,l:"4h",full:"4 hours",g:"HOURS"},{m:1440,l:"1d",full:"1 day",g:"DAYS"} ];
var CTYPES = [ ["candles","Candles"],["bars","Bars"],["hollow","Hollow candles"],["hlc","HLC bars"],
  ["line","Line"],["markers","Line with markers"],["step","Step line"],["area","Area"],
  ["hlcarea","HLC area"],["baseline","Baseline"],["columns","Columns"] ];
var TYPE_ICONS = {
  candles:'<path d="M7 2v4M7 18v4M4 6h6v12H4zM17 4v3M17 17v3M14 7h6v10h-6z"/>',
  bars:'<path d="M6 3v18M6 6h5M6 18h5M18 5v14M18 8h-5M18 16h-5"/>',
  hollow:'<path d="M7 2v4M7 18v4M4 6h6v12H4zM17 4v3M17 17v3M14 7h6v10h-6z"/>',
  hlc:'<path d="M12 3v18M12 7h5M12 17h-5"/>',
  line:'<path d="M3 19l5-7 4 3 6-9 3 4"/>',
  markers:'<path d="M3 19l5-7 4 3 6-9 3 4"/><circle cx="8" cy="12" r="1.4"/><circle cx="18" cy="6" r="1.4"/>',
  step:'<path d="M3 19h5v-6h5v-6h8"/>',
  area:'<path d="M3 19l5-7 4 3 6-9 3 4v11H3z"/>',
  hlcarea:'<path d="M3 8l6 3 4-4 8 3M3 16l6-3 4 4 8-3"/>',
  baseline:'<path d="M3 12h18M4 17l4-8 4 5 5-8 3 4"/>',
  columns:'<path d="M5 12v8M10 7v13M15 10v10M20 5v15"/>' };
var IND_LIVE = [ ["sma","Moving Average (20)"],["ema","EMA (12)"],["bb","Bollinger Bands (20, 2)"],["vol","Volume"] ];
var IND_LIST = [ "52 Week High/Low","Accumulation/Distribution","Aroon","Average True Range","Awesome Oscillator",
  "CCI","Ichimoku Cloud","MACD","Momentum","Parabolic SAR","RSI (14)","Stochastic","VWAP","Williams %R" ];

function mountChart(t){
  /* Phase 2: first-party canvas chart only. The TradingView embed is gone —
     it showed an unrelated exchange pair for every token — simply wrong. */
  var mount = $("#chartMount"); if(!mount) return;
  fc.hover = -1; fc.series = null; fc.mode = "canvas";
  buildFallback(t, mount);
}
function chartUp(){ return (getComputedStyle(document.documentElement).getPropertyValue("--accent") || "").trim() || "#2E6BFF"; }
function chartDown(){ return (getComputedStyle(document.documentElement).getPropertyValue("--red") || "").trim() || "#C4553B"; }
function chartCandleUp(){ return (getComputedStyle(document.documentElement).getPropertyValue("--up") || "").trim() || "#63A87C"; }
function chartInk(){ return (getComputedStyle(document.documentElement).getPropertyValue("--ink") || "").trim() || "#101014"; }

function genSeries(t){
  var r = rng(t.seed*7919 + fc.tf*131), n = 150, out = [];
  var end = priceOf(t), drift = (t.chg/100)*0.3, prices = [end], i;
  for(i=1;i<n;i++){ var p = prices[i-1] / (1 + (r()-0.5+drift*0.12)*0.03); prices.push(Math.max(p, end*0.04)); }
  prices.reverse();
  var now = Date.now();
  for(i=0;i<n;i++){
    var c = prices[i], o = i===0 ? c*(1+(r()-0.5)*0.012) : prices[i-1];
    var h = Math.max(o,c)*(1+r()*0.007), l = Math.min(o,c)*(1-r()*0.007);
    var vol = (0.25 + Math.abs(c-o)/c*36 + r()*0.75) * t.vol / n * 24;
    out.push({ o:o, h:h, l:l, c:c, v:vol, time: now - (n-1-i)*fc.tf*60000 });
  }
  return out;
}
function smaOf(a, p){ var out = [], sum = 0; for(var i=0;i<a.length;i++){ sum += a[i]; if(i>=p) sum -= a[i-p]; out.push(i>=p-1 ? sum/p : null); } return out; }
function emaOf(a, p){ var out = [], k = 2/(p+1), e = null; for(var i=0;i<a.length;i++){ e = e===null ? a[i] : a[i]*k + e*(1-k); out.push(i>=p-1 ? e : null); } return out; }
function fmtAxis(p){
  if(fc.precision !== "default") return p.toFixed(parseInt(fc.precision,10));
  if(p>=1000) return p.toFixed(1); if(p>=100) return p.toFixed(2); if(p>=1) return p.toFixed(3);
  if(p>=0.01) return p.toFixed(5); if(p<=0) return "0";
  return p.toFixed(8).replace(/0+$/,"").replace(/\.$/,".0");
}
function fmtTime(ts){
  var d = new Date(ts), loc = fc.tz === "local";
  var mo = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var M = loc ? d.getMonth() : d.getUTCMonth(), D = loc ? d.getDate() : d.getUTCDate();
  var hh = loc ? d.getHours() : d.getUTCHours(), mm = loc ? d.getMinutes() : d.getUTCMinutes();
  if(fc.tf >= 1440) return mo[M]+" "+D;
  return (hh<10?"0":"")+hh+":"+(mm<10?"0":"")+mm;
}
function srcVal(o,h,l,c){ switch(fc.src){ case "open": return o; case "high": return h; case "low": return l;
  case "hl2": return (h+l)/2; case "hlc3": return (h+l+c)/3; default: return c; } }

function buildFallback(t, mount){
  mount = mount || $("#chartMount"); if(!mount) return;
  mount.innerHTML =
   '<div class="chart-label"><b>Demo feed.</b> Candles are generated from this token&rsquo;s demo series. At Sepolia deploy, the chart reads its curve.</div>' +
   '<div class="fc" id="fcBox">' +
    '<div class="fc-bar">' +
      '<button id="fcTfBtn" title="Timeframe">'+fc.tfLabel+'<svg viewBox="0 0 24 24" style="width:11px;height:11px"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<button id="fcTypeBtn" title="Chart type"><svg viewBox="0 0 24 24">'+TYPE_ICONS[fc.type]+'</svg></button>' +
      '<button id="fcIndBtn" title="Indicators"><svg viewBox="0 0 24 24"><text x="2" y="17" font-size="12.5" font-style="italic" font-family="Georgia,serif" fill="currentColor" stroke="none">fx</text></svg><span>Indicators</span></button>' +
      '<span class="fc-sep"></span>' +
      '<button disabled title="Undo (not in preview)"><svg viewBox="0 0 24 24"><path d="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/></svg></button>' +
      '<button disabled title="Redo (not in preview)"><svg viewBox="0 0 24 24"><path d="M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3"/></svg></button>' +
      '<span class="fc-flex"></span>' +
      '<button id="fcSetBtn" title="Chart settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg></button>' +
      '<button id="fcFsBtn" title="Fullscreen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>' +
      '<div class="fc-menu hidden" id="fcTfMenu"></div>' +
      '<div class="fc-menu wide hidden" id="fcTypeMenu"></div>' +
    '</div>' +
    '<div class="fc-legend" id="fcLegend"></div>' +
    '<canvas id="chart"></canvas>' +
    '<div class="fc-panel hidden" id="fcIndPanel"></div>' +
    '<div class="fc-panel hidden" id="fcSetPanel"></div>' +
    '<div class="fc-note">DEMO CHART &mdash; candles generated locally for this preview. The live chart binds to $'+esc(t.tick)+'&rsquo;s own feed at Sepolia deploy.</div>' +
   '</div>';
  bindFallback(t);
  drawChart();
}

function fcMenus(t){
  var tf = $("#fcTfMenu"), ty = $("#fcTypeMenu");
  if(tf){ var lastG = "", h = "";
    TFS.forEach(function(x){ if(x.g !== lastG){ h += '<div class="fm-group">'+x.g+'</div>'; lastG = x.g; }
      h += '<button data-tf="'+x.m+'" data-tfl="'+x.l+'" class="'+(fc.tf===x.m?"active":"")+'">'+x.full+'</button>'; });
    tf.innerHTML = h;
    tf.querySelectorAll("button").forEach(function(b){ b.addEventListener("click", function(){
      fc.tf = parseInt(b.getAttribute("data-tf"),10); fc.tfLabel = b.getAttribute("data-tfl");
      fc.series = null; fc.hover = -1; tf.classList.add("hidden");
      $("#fcTfBtn").firstChild.textContent = fc.tfLabel; drawChart();
    }); });
  }
  if(ty){ ty.innerHTML = CTYPES.map(function(x){ return '<button data-ct="'+x[0]+'" class="'+(fc.type===x[0]?"active":"")+'"><svg viewBox="0 0 24 24">'+TYPE_ICONS[x[0]]+'</svg>'+x[1]+'</button>'; }).join("");
    ty.querySelectorAll("button").forEach(function(b){ b.addEventListener("click", function(){
      fc.type = b.getAttribute("data-ct"); ty.classList.add("hidden");
      $("#fcTypeBtn").innerHTML = '<svg viewBox="0 0 24 24">'+TYPE_ICONS[fc.type]+'</svg>'; drawChart();
    }); });
  }
}
function openIndPanel(t){
  var p = $("#fcIndPanel"); if(!p) return;
  var rows = IND_LIVE.map(function(x){ return '<button class="fp-row ind-live'+(fc.ind[x[0]]?" on":"")+'" data-ind="'+x[0]+'">'+x[1]+'<span class="fp-state">'+(fc.ind[x[0]]?"ON":"OFF")+'</span></button>'; }).join("");
  var list = IND_LIST.map(function(nm){ return '<button class="fp-row ind-soon">'+nm+'<span class="fp-state">FULL CHART</span></button>'; }).join("");
  p.innerHTML = '<div class="fp-head"><span class="fp-t">Indicators</span><button class="fp-x" data-close="1"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>' +
    '<div class="fp-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg><input id="fcIndSearch" type="text" placeholder="Search"></div>' +
    '<div class="fp-list"><div class="fp-group">LIVE IN THIS PREVIEW</div>'+rows+'<div class="fp-group">SCRIPT NAME</div>'+list+'</div>' +
    '<div class="fp-note" id="fcIndNote"></div>';
  p.classList.remove("hidden");
  p.querySelector("[data-close]").addEventListener("click", function(){ p.classList.add("hidden"); });
  $("#fcIndSearch").addEventListener("input", function(){
    var q = this.value.toLowerCase();
    p.querySelectorAll(".fp-row").forEach(function(r){ r.style.display = r.textContent.toLowerCase().indexOf(q) >= 0 ? "" : "none"; });
  });
  p.querySelectorAll(".ind-live").forEach(function(b){ b.addEventListener("click", function(){
    var k = b.getAttribute("data-ind"); fc.ind[k] = !fc.ind[k];
    b.classList.toggle("on", fc.ind[k]); b.querySelector(".fp-state").textContent = fc.ind[k] ? "ON" : "OFF";
    drawChart();
  }); });
  p.querySelectorAll(".ind-soon").forEach(function(b){ b.addEventListener("click", function(){
    $("#fcIndNote").textContent = "Ships with the full chart at deploy — Moving Average, EMA, Bollinger Bands and Volume are live in this preview.";
  }); });
}
function openSetPanel(t){
  var p = $("#fcSetPanel"); if(!p) return;
  function opts(list, cur){ return list.map(function(o){ return '<option value="'+o[0]+'"'+(o[0]===cur?" selected":"")+'>'+o[1]+'</option>'; }).join(""); }
  p.innerHTML = '<div class="fp-head"><button class="fp-back" data-close="1"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><span class="fp-t">Symbol</span><button class="fp-x" data-close="1"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>' +
    '<div class="fp-body"><div class="fp-sec">LINE</div>' +
    '<div class="fp-field"><label>Price source</label><select id="fsSrc">'+opts([["close","Close"],["open","Open"],["high","High"],["low","Low"],["hl2","HL2"],["hlc3","HLC3"]], fc.src)+'</select></div>' +
    '<div class="fp-field"><label>Line</label><select id="fsStyle">'+opts([["solid","Solid"],["gradient","Gradient"]], fc.lineStyle)+'</select></div>' +
    '<div class="fp-sec">DATA MODIFICATION</div>' +
    '<div class="fp-field"><label>Precision</label><select id="fsPrec">'+opts([["default","Default"],["0","0"],["1","1"],["2","2"],["3","3"],["4","4"],["5","5"],["6","6"]], fc.precision)+'</select></div>' +
    '<div class="fp-field"><label>Timezone</label><select id="fsTz">'+opts([["UTC","UTC"],["local","Local"]], fc.tz)+'</select></div>' +
    '<p class="fp-note" style="border-top:none;padding:10px 0 0">Price source and line style apply to the Line, Step, Area and Baseline renderings in this preview.</p></div>' +
    '<div class="fp-foot"><span class="sp"></span><button class="btn-cancel" data-close="1">Cancel</button><button class="btn-ok" id="fsOk">Ok</button></div>';
  p.classList.remove("hidden");
  p.querySelectorAll("[data-close]").forEach(function(b){ b.addEventListener("click", function(){ p.classList.add("hidden"); }); });
  $("#fsOk").addEventListener("click", function(){
    fc.src = $("#fsSrc").value; fc.lineStyle = $("#fsStyle").value;
    fc.precision = $("#fsPrec").value; fc.tz = $("#fsTz").value;
    p.classList.add("hidden"); drawChart();
  });
}
function bindFallback(t){
  fcMenus(t);
  function tog(id, menu){ var b = $(id), m = $(menu); if(!b || !m) return;
    b.addEventListener("click", function(e){ e.stopPropagation();
      $$(".fc-menu").forEach(function(x){ if(x !== m) x.classList.add("hidden"); });
      m.classList.toggle("hidden"); }); }
  tog("#fcTfBtn", "#fcTfMenu"); tog("#fcTypeBtn", "#fcTypeMenu");
  $("#fcIndBtn").addEventListener("click", function(){ openIndPanel(t); });
  $("#fcSetBtn").addEventListener("click", function(){ openSetPanel(t); });
  $("#fcFsBtn").addEventListener("click", function(){
    var box = $("#fcBox"); if(!box) return;
    if(document.fullscreenElement) document.exitFullscreen();
    else if(box.requestFullscreen) box.requestFullscreen();
  });
  if(!window.__fcDoc){ window.__fcDoc = true;
    document.addEventListener("click", function(e){ if(!e.target.closest(".fc")) $$(".fc-menu").forEach(function(x){ x.classList.add("hidden"); }); });
    document.addEventListener("fullscreenchange", function(){ setTimeout(drawChart, 80); });
  }
  var cv = $("#chart");
  function posIdx(e){
    var rect = cv.getBoundingClientRect(), x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    var n = fc.series ? fc.series.length : 0; if(!n) return -1;
    var plotW = rect.width - 62;
    return Math.max(0, Math.min(n-1, Math.floor(x / (plotW/n))));
  }
  cv.addEventListener("mousemove", function(e){ var i = posIdx(e); if(i !== fc.hover){ fc.hover = i; drawChart(); } });
  cv.addEventListener("mouseleave", function(){ fc.hover = -1; drawChart(); });
  cv.addEventListener("touchmove", function(e){ var i = posIdx(e); if(i >= 0){ fc.hover = i; drawChart(); } }, { passive:true });
}

function updLegend(t, o, h, l, c, v){
  var lg = $("#fcLegend"); if(!lg) return;
  var chg = o ? (c-o)/o*100 : 0, cls = chg >= 0 ? "up" : "dn";
  lg.innerHTML = '<span class="lg-name">'+esc(t.name)+' &middot; Starkpad</span><br>' +
    'O '+fmtAxis(o)+'&nbsp; H '+fmtAxis(h)+'&nbsp; L '+fmtAxis(l)+'&nbsp; C '+fmtAxis(c)+'&nbsp; <span class="'+cls+'">('+(chg>=0?"+":"")+chg.toFixed(2)+'%)</span><br>' +
    '<span class="lg-vol">Volume&nbsp; '+fmtFull(v)+'</span>';
}

function drawChart(){
  if(fc.mode !== "canvas") return;
  var cv = $("#chart"); if(!cv || !state.token) return;
  var t = state.token;
  if(!fc.series) fc.series = genSeries(t);
  var data = fc.series, n = data.length;
  var dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight || 430;
  if(W < 60) return;
  cv.width = W*dpr; cv.height = H*dpr;
  var ctx = cv.getContext("2d"); ctx.setTransform(dpr,0,0,dpr,0,0);
  var LT = document.documentElement.getAttribute("data-theme")==="light";
  ctx.fillStyle = LT ? "#FFFEFA" : "#101218"; ctx.fillRect(0,0,W,H);
  var O=[],Hh=[],L=[],C=[],V=[],i;
  for(i=0;i<n;i++){ O.push(conv(data[i].o)); Hh.push(conv(data[i].h)); L.push(conv(data[i].l)); C.push(conv(data[i].c)); V.push(data[i].v); }
  var sma = fc.ind.sma ? smaOf(C,20) : null, ema = fc.ind.ema ? emaOf(C,12) : null;
  var bbU = null, bbM = null, bbL = null;
  if(fc.ind.bb){ bbM = smaOf(C,20); bbU = []; bbL = [];
    for(i=0;i<n;i++){ if(bbM[i] === null){ bbU.push(null); bbL.push(null); }
      else { var s = 0, j; for(j=i-19;j<=i;j++) s += Math.pow(C[j]-bbM[i],2); s = Math.sqrt(s/20); bbU.push(bbM[i]+2*s); bbL.push(bbM[i]-2*s); } } }
  var min = Infinity, max = -Infinity;
  for(i=0;i<n;i++){ if(L[i]<min) min = L[i]; if(Hh[i]>max) max = Hh[i];
    if(bbU && bbU[i] !== null){ if(bbL[i]<min) min = bbL[i]; if(bbU[i]>max) max = bbU[i]; } }
  var span = (max-min) || 1; max += span*0.07; min -= span*0.07; span = max-min;
  var axisW = 62, timeH = 22, plotW = W-axisW, plotH = H-timeH;
  var volH = fc.ind.vol ? Math.round(plotH*0.16) : 0, priceH = plotH - volH;
  var stepX = plotW/n, bw = Math.max(1, Math.floor(stepX*0.62));
  function X(i){ return i*stepX + stepX/2; }
  function Y(p){ return 8 + (max-p)/span*(priceH-16); }
  /* grid */
  ctx.strokeStyle = LT ? "#E7E5DF" : "rgba(185,189,199,.13)"; ctx.lineWidth = 1; ctx.fillStyle = "#8E939E";
  ctx.font = "10px 'IBM Plex Mono', monospace"; ctx.textAlign = "left";
  for(var g=0; g<=4; g++){ var gy = 8 + (priceH-16)*g/4, gp = max - span*g/4;
    ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(plotW,gy); ctx.stroke();
    ctx.fillText(fmtAxis(gp), plotW+7, gy+3); }
  var tickEvery = Math.ceil(n/6);
  ctx.textAlign = "center";
  for(i=0;i<n;i+=tickEvery){ var tx = X(i), twd = ctx.measureText(fmtTime(data[i].time)).width;
    tx = Math.max(twd/2+2, Math.min(plotW-twd/2-2, tx)); ctx.fillText(fmtTime(data[i].time), tx, H-7); }
  ctx.textAlign = "left";
  /* volume */
  if(fc.ind.vol){ var vmax = 0; for(i=0;i<n;i++) if(V[i]>vmax) vmax = V[i];
    for(i=0;i<n;i++){ var upv = C[i] >= O[i], vh = Math.max(1, V[i]/vmax*(volH-6));
      ctx.fillStyle = upv ? "rgba(99,168,124,.45)" : "rgba(196,85,59,.5)";
      ctx.fillRect(X(i)-bw/2, plotH-vh, bw, vh); } }
  /* series by type */
  var pts = []; for(i=0;i<n;i++) pts.push(srcVal(O[i],Hh[i],L[i],C[i]));
  var up = function(i){ return C[i] >= O[i]; };
  function linePath(values){ ctx.beginPath(); for(var j=0;j<n;j++){ var x = X(j), y = Y(values[j]); if(j===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); } }
  function stepPath(values){ ctx.beginPath(); for(var j=0;j<n;j++){ var x = X(j), y = Y(values[j]); if(j===0) ctx.moveTo(x,y); else { ctx.lineTo(x, Y(values[j-1])); ctx.lineTo(x,y); } } }
  if(fc.type === "candles" || fc.type === "hollow"){
    for(i=0;i<n;i++){ var col = up(i) ? chartCandleUp() : chartDown(), x = X(i);
      ctx.strokeStyle = col; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, Y(Hh[i])); ctx.lineTo(x, Y(L[i])); ctx.stroke();
      var yO = Y(O[i]), yC = Y(C[i]), top = Math.min(yO,yC), hgt = Math.max(1.5, Math.abs(yC-yO));
      if(fc.type === "candles"){ ctx.fillStyle = col; ctx.fillRect(x-bw/2, top, bw, hgt); }
      else if(up(i)){ ctx.fillStyle = "#101218"; ctx.fillRect(x-bw/2, top, bw, hgt); ctx.strokeStyle = col; ctx.strokeRect(x-bw/2, top, bw, hgt); }
      else { ctx.fillStyle = col; ctx.fillRect(x-bw/2, top, bw, hgt); } }
  } else if(fc.type === "bars" || fc.type === "hlc"){
    ctx.lineWidth = 1.2;
    for(i=0;i<n;i++){ var col2 = up(i) ? chartCandleUp() : chartDown(), x2 = X(i), tk = Math.max(2, stepX*0.34);
      ctx.strokeStyle = col2; ctx.beginPath();
      ctx.moveTo(x2, Y(Hh[i])); ctx.lineTo(x2, Y(L[i]));
      if(fc.type === "bars"){ ctx.moveTo(x2-tk, Y(O[i])); ctx.lineTo(x2, Y(O[i])); }
      ctx.moveTo(x2, Y(C[i])); ctx.lineTo(x2+tk, Y(C[i])); ctx.stroke(); }
  } else if(fc.type === "columns"){
    for(i=0;i<n;i++){ ctx.fillStyle = up(i) ? "rgba(99,168,124,.75)" : "rgba(196,85,59,.8)";
      var yTop = Y(pts[i]); ctx.fillRect(X(i)-bw/2, yTop, bw, Math.max(1, priceH-yTop)); }
  } else if(fc.type === "hlcarea"){
    ctx.beginPath();
    for(i=0;i<n;i++){ var xh = X(i); if(i===0) ctx.moveTo(xh, Y(Hh[i])); else ctx.lineTo(xh, Y(Hh[i])); }
    for(i=n-1;i>=0;i--) ctx.lineTo(X(i), Y(L[i]));
    ctx.closePath(); ctx.fillStyle = "rgba(46,107,255,.09)"; ctx.fill();
    ctx.strokeStyle = "rgba(46,107,255,.5)"; ctx.lineWidth = 1; linePath(C); ctx.stroke();
  } else if(fc.type === "area"){
    linePath(pts); ctx.save(); ctx.lineTo(X(n-1), priceH); ctx.lineTo(X(0), priceH); ctx.closePath();
    var gr = ctx.createLinearGradient(0,0,0,priceH); gr.addColorStop(0,"rgba(46,107,255,.30)"); gr.addColorStop(1,"rgba(46,107,255,0)");
    ctx.fillStyle = gr; ctx.fill(); ctx.restore();
    ctx.strokeStyle = chartUp(); ctx.lineWidth = 1.6; linePath(pts); ctx.stroke();
  } else if(fc.type === "baseline"){
    var base = pts[0], yb = Y(base);
    ctx.save(); ctx.beginPath(); ctx.rect(0,0,plotW,yb); ctx.clip();
    linePath(pts); ctx.lineTo(X(n-1), yb); ctx.lineTo(X(0), yb); ctx.closePath();
    ctx.fillStyle = "rgba(46,107,255,.16)"; ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(0,yb,plotW,priceH-yb); ctx.clip();
    linePath(pts); ctx.lineTo(X(n-1), yb); ctx.lineTo(X(0), yb); ctx.closePath();
    ctx.fillStyle = "rgba(196,85,59,.16)"; ctx.fill(); ctx.restore();
    ctx.strokeStyle = "rgba(185,189,199,.35)"; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(0,yb); ctx.lineTo(plotW,yb); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = chartUp(); ctx.lineWidth = 1.6; linePath(pts); ctx.stroke();
  } else { /* line / markers / step */
    var stroke = chartUp();
    if(fc.lineStyle === "gradient"){ var lg2 = ctx.createLinearGradient(0,0,plotW,0); lg2.addColorStop(0,"#7EA2FF"); lg2.addColorStop(1,chartUp()); stroke = lg2; }
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.6;
    if(fc.type === "step") stepPath(pts); else linePath(pts);
    ctx.stroke();
    if(fc.type === "markers"){ ctx.fillStyle = chartUp(); for(i=0;i<n;i+=2){ ctx.beginPath(); ctx.arc(X(i), Y(pts[i]), 2.1, 0, 6.29); ctx.fill(); } }
  }
  /* indicators */
  function indLine(arr, color, width){ if(!arr) return; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    var started = false; for(var j=0;j<n;j++){ if(arr[j] === null) continue; var x = X(j), y = Y(arr[j]); if(!started){ ctx.moveTo(x,y); started = true; } else ctx.lineTo(x,y); } ctx.stroke(); }
  indLine(bbU, "rgba(126,162,255,.5)", 1); indLine(bbL, "rgba(126,162,255,.5)", 1); indLine(bbM, "rgba(126,162,255,.35)", 1);
  indLine(sma, "rgba(200,169,110,.8)", 1.2); indLine(ema, chartInk(), 1.2);
  /* last price tag */
  var lastC = C[n-1], prevC = n > 1 ? C[n-2] : lastC, yLast = Y(lastC);
  ctx.strokeStyle = lastC >= prevC ? "rgba(99,168,124,.4)" : "rgba(196,85,59,.4)";
  ctx.setLineDash([3,4]); ctx.beginPath(); ctx.moveTo(0,yLast); ctx.lineTo(plotW,yLast); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = lastC >= prevC ? chartCandleUp() : chartDown();
  ctx.fillRect(plotW+1, yLast-9, axisW-2, 18);
  ctx.fillStyle = "#FFFFFF"; ctx.font = "700 10px 'IBM Plex Mono', monospace"; ctx.textAlign = "left";
  ctx.fillText(fmtAxis(lastC), plotW+6, yLast+3.5);
  /* crosshair */
  var hi = fc.hover >= 0 ? fc.hover : n-1;
  if(fc.hover >= 0){ var hx = X(hi), hy = Y(C[hi]);
    ctx.strokeStyle = "rgba(154,154,160,.45)"; ctx.setLineDash([4,4]);
    ctx.beginPath(); ctx.moveTo(hx,0); ctx.lineTo(hx,plotH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,hy); ctx.lineTo(plotW,hy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = LT ? "#DDDAD1" : "#1B1E27"; ctx.fillRect(plotW+1, hy-9, axisW-2, 18);
    ctx.fillStyle = LT ? "#13131A" : "#fff"; ctx.fillText(fmtAxis(C[hi]), plotW+6, hy+3.5);
    var tl = fmtTime(data[hi].time); ctx.font = "700 10px 'IBM Plex Mono', monospace";
    var tw = ctx.measureText(tl).width + 12;
    ctx.fillStyle = LT ? "#DDDAD1" : "#1B1E27"; ctx.fillRect(Math.max(0, Math.min(plotW-tw, hx-tw/2)), plotH+2, tw, 17);
    ctx.fillStyle = LT ? "#13131A" : "#fff"; ctx.textAlign = "center"; ctx.fillText(tl, Math.max(tw/2, Math.min(plotW-tw/2, hx)), plotH+14); ctx.textAlign = "left";
  }
  updLegend(t, O[hi], Hh[hi], L[hi], C[hi], V[hi]);
}

