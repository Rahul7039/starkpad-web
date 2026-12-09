"use strict";
/* ============================================================
   STARKPAD — home: hero chart, pad stats, trending index,
   activity tape, graduation showcase. Everything computed
   from TOKENS / TICKER_SRC in data.js.
   ============================================================ */

var heroTF = "7d";
function topToken(){ var best = null; TOKENS.forEach(function(t){ if(!best || t.mcap > best.mcap) best = t; }); return best; }
function tokenByTick(tick){ for(var i=0;i<TOKENS.length;i++) if(TOKENS[i].tick===tick) return TOKENS[i]; return null; }

/* ---------- hero ---------- */
function renderHeroHead(){
  var t = topToken();
  $("#heroHead").innerHTML =
    '<div class="hh-left">' + artMedia(t, 56) +
      '<div><div class="hh-name">'+esc(t.name)+(t.verified ? CHECK : "")+'</div>' +
      '<div class="hh-tick mono">$'+esc(t.tick)+' · #1 on the pad · Graduated to Ekubo</div></div>' +
    '</div>' +
    '<div class="hh-right">' +
      '<div class="hh-price mono">'+fmtPrice(t)+' <span class="hh-cur">'+state.currency+'</span></div>' +
      '<div class="hh-chg mono '+(t.chg>=0 ? "pos" : "neg")+'">'+fmtChg(t.chg)+' <span class="hh-chg-l">24H</span></div>' +
    '</div>';
  var stats = [
    ["Market cap", fmtVal(t.mcap)],
    ["Volume 24h", fmtVal(t.vol)],
    ["Holders", fmtInt(t.holders)],
    ["Trades", fmtInt(t.trades)]
  ];
  $("#heroStats").innerHTML = stats.map(function(s){
    return '<div class="hstat"><span class="micro">'+s[0]+'</span><b class="mono">'+s[1]+'</b></div>';
  }).join("");
}

/* seeded price series for a timeframe */
function heroSeries(t, tf){
  var n = tf === "24h" ? 48 : (tf === "30d" ? 90 : 70);
  var r = rng(t.seed * 7919 + (tf === "24h" ? 3 : tf === "30d" ? 9 : 5));
  var drift = (t.chg / 100) * (tf === "24h" ? 0.4 : 1);
  var end = priceOf(t), start = end / (1 + drift);
  var pts = [], v = start;
  for(var i=0;i<n;i++){
    var p = i/(n-1);
    v = start + (end - start) * p + Math.sin(p * 9 + t.seed) * start * 0.012 + (r()-0.5) * start * 0.02;
    pts.push(Math.max(start*0.6, v));
  }
  pts[n-1] = end;
  return pts;
}

function drawHeroChart(){
  var cv = $("#heroChart"); if(!cv) return;
  var t = topToken();
  var wrap = cv.parentElement;
  var W = wrap.clientWidth, H = 340;
  var dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.width = W + "px"; cv.style.height = H + "px";
  var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  var pts = heroSeries(t, heroTF);
  var min = Math.min.apply(null, pts), max = Math.max.apply(null, pts);
  var pad = (max - min) * 0.18 || max * 0.05; min -= pad; max += pad;
  var L = 8, R = 74, T = 16, B = 26;
  function X(i){ return L + (W - L - R) * (i/(pts.length-1)); }
  function Y(v){ return T + (H - T - B) * (1 - (v - min)/(max - min)); }

  /* hairline grid + axis labels */
  ctx.strokeStyle = "rgba(244,239,230,.08)"; ctx.lineWidth = 1;
  ctx.fillStyle = "#8E939E"; ctx.font = "10px 'IBM Plex Mono', monospace"; ctx.textAlign = "left";
  for(var g=0; g<=4; g++){
    var val = min + (max - min) * g/4, y = Math.round(Y(val)) + .5;
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - R + 8, y); ctx.stroke();
    ctx.fillText(fmtSmall(conv(val)), W - R + 14, y + 3);
  }
  var labels = heroTF === "24h" ? ["24h ago","","12h ago","","now"] : heroTF === "30d" ? ["30d ago","","15d ago","","now"] : ["7d ago","","","","now"];
  ctx.textAlign = "center";
  for(var k=0;k<labels.length;k++){
    if(!labels[k]) continue;
    var lx = X(Math.round((pts.length-1) * k/(labels.length-1)));
    ctx.fillText(labels[k], lx, H - 8);
  }

  /* subtle electric-blue fill */
  ctx.beginPath();
  pts.forEach(function(v,i){ var x = X(i), y = Y(v); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); });
  var lastX = X(pts.length-1), lastY = Y(pts[pts.length-1]);
  ctx.lineTo(lastX, H - B); ctx.lineTo(X(0), H - B); ctx.closePath();
  var grad = ctx.createLinearGradient(0, T, 0, H - B);
  grad.addColorStop(0, "rgba(46,107,255,.16)"); grad.addColorStop(1, "rgba(46,107,255,.012)");
  ctx.fillStyle = grad; ctx.fill();

  /* line */
  ctx.beginPath();
  pts.forEach(function(v,i){ var x = X(i), y = Y(v); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); });
  ctx.strokeStyle = "#2E6BFF"; ctx.lineWidth = 1.8; ctx.lineJoin = "round"; ctx.stroke();

  /* last point + price tag */
  ctx.beginPath(); ctx.arc(lastX, lastY, 3.4, 0, Math.PI*2); ctx.fillStyle = "#F4EFE6"; ctx.fill();
  ctx.beginPath(); ctx.arc(lastX, lastY, 7, 0, Math.PI*2); ctx.strokeStyle = "rgba(46,107,255,.6)"; ctx.lineWidth = 1; ctx.stroke();
  var tag = fmtSmall(conv(priceOf(t))) + " " + state.currency;
  ctx.font = "500 10px 'IBM Plex Mono', monospace";
  var tw = ctx.measureText(tag).width + 14;
  var tx = Math.min(lastX - tw - 10, W - R - tw), ty = Math.max(4, lastY - 24);
  ctx.fillStyle = "#2E6BFF";
  ctx.beginPath();
  if(ctx.roundRect) ctx.roundRect(tx, ty, tw, 18, 4); else ctx.rect(tx, ty, tw, 18);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center";
  ctx.fillText(tag, tx + tw/2, ty + 12.5);
}

/* ---------- pad in numbers ---------- */
function renderPadStats(){
  var totalVol = TOKENS.reduce(function(s,t){ return s + t.vol; }, 0);
  var grads = TOKENS.filter(function(t){ return t.grad; }).length;
  var stats = [
    [String(TOKENS.length), "Tokens launched on the pad"],
    [String(grads), "Graduated to Ekubo · LP locked"],
    [fmtVal(totalVol), "Curve volume · all time (demo)"],
    [fmtVal(totalVol * FEE_TOTAL), "Fees generated · 1% of volume"]
  ];
  $("#padStats").innerHTML = stats.map(function(s){
    return '<div class="pad-stat"><div class="pad-num">'+s[0]+'</div><div class="pad-cap">'+s[1]+'</div></div>';
  }).join("");
}

/* ---------- trending index ---------- */
function renderTrend(){
  var rows = TOKENS.slice().sort(function(a,b){ return b.mcap - a.mcap; }).slice(0, 8);
  $("#trendTable tbody").innerHTML = rows.map(function(t, i){
    var curve = t.grad
      ? '<span class="ekubo-note">Ekubo pool</span>'
      : '<div class="curve-top"><span>'+t.curve.toFixed(1)+'% of curve</span><span>'+fmtInt(t.trades)+' trades</span></div><div class="track"><i style="width:'+t.curve+'%"></i></div>';
    return '<tr class="clickable" data-open="'+t.id+'"><td class="rank">'+(i+1)+'</td>' +
      '<td><div class="tk-cell">'+artMedia(t,34)+'<span class="tk-name">'+esc(t.name)+(t.verified ? CHECK : "")+'</span><span class="tk-tick">$'+esc(t.tick)+'</span></div></td>' +
      '<td class="num mono">'+fmtPrice(t)+'</td>' +
      '<td class="num mono '+(t.chg>=0 ? "pos" : "neg")+'">'+fmtChg(t.chg)+'</td>' +
      '<td class="num mono">'+fmtVal(t.mcap)+'</td>' +
      '<td class="num mono">'+fmtVal(t.vol)+'</td>' +
      '<td class="curve-cell">'+curve+'</td>' +
      '<td class="num">'+sparkSVG(t)+'</td></tr>';
  }).join("");
  $$("#trendTable [data-open]").forEach(function(el){
    el.addEventListener("click", function(){ openToken(el.getAttribute("data-open")); });
  });
}

/* ---------- activity tape ---------- */
function renderTape(){
  $("#tapeList").innerHTML = TICKER_SRC.slice(0, 10).map(function(x, i){
    var t = tokenByTick(x[0]);
    var age = ((i*37)%58+1);
    return '<div class="tape-row"'+(t ? ' data-open="'+t.id+'"' : '')+'>' +
      '<span class="tape-side '+(x[1]==="BUY" ? "buy" : "sell")+'">'+x[1]+'</span>' +
      (t ? artMedia(t, 22) : "") +
      '<span class="tape-tick">$'+esc(x[0])+'</span>' +
      '<span class="tape-amt mono">'+fmtFull(x[2])+'</span>' +
      '<span class="tape-age mono">'+age+'s ago</span></div>';
  }).join("");
  $$("#tapeList [data-open]").forEach(function(el){
    el.addEventListener("click", function(){ openToken(el.getAttribute("data-open")); });
  });
}

/* ---------- graduation showcase ---------- */
function renderGrad(){
  var list = TOKENS.filter(function(t){ return !t.grad; }).sort(function(a,b){ return b.curve - a.curve; }).slice(0, 3);
  $("#gradList").innerHTML = list.map(function(t){
    return '<div class="grad-row" data-open="'+t.id+'">' +
      '<div class="grad-pct">'+t.curve.toFixed(1)+'<em>%</em></div>' +
      '<div class="grad-main"><div class="grad-name">'+esc(t.name)+(t.verified ? CHECK : "")+' <span class="mono grad-tick">$'+esc(t.tick)+'</span></div>' +
      '<div class="track"><i style="width:'+t.curve+'%"></i></div>' +
      '<div class="grad-sub mono">'+(100 - t.curve).toFixed(1)+'% of the curve to go · '+fmtInt(t.holders)+' holders · '+fmtInt(t.trades)+' trades</div></div>' +
      '<span class="grad-arr">&rarr;</span></div>';
  }).join("");
  $$("#gradList [data-open]").forEach(function(el){
    el.addEventListener("click", function(){ openToken(el.getAttribute("data-open")); });
  });
}

/* ---------- render all ---------- */
function renderHome(){
  renderHeroHead(); renderPadStats(); renderTrend(); renderTape(); renderGrad(); drawHeroChart();
}
window.__onCurrencyChange = function(){ renderHome(); };

document.addEventListener("DOMContentLoaded", function(){
  renderHome();
  $$("#tfChips button").forEach(function(b){
    b.addEventListener("click", function(){
      heroTF = b.getAttribute("data-tf");
      $$("#tfChips button").forEach(function(x){ x.classList.toggle("active", x === b); });
      drawHeroChart();
    });
  });
  var rsz = null;
  window.addEventListener("resize", function(){ clearTimeout(rsz); rsz = setTimeout(drawHeroChart, 120); });
});
