"use strict";
/* ================= BOARD ================= */
function passesFilters(t){
  if(state.hideGrad && t.grad) return false;
  if(state.tab==="graduated" && !t.grad) return false;
  if(state.search){ var q = state.search.toLowerCase(); if(t.tick.toLowerCase().indexOf(q)<0 && t.name.toLowerCase().indexOf(q)<0) return false; }
  if(t.vol < state.minvol) return false;
  if(t.holders < state.minhold) return false;
  if(t.top10 > state.maxtop) return false;
  if(state.tab==="saved" && !state.saved[t.id]) return false;
  return true;
}
function sortTokens(list){
  var arr = list.slice();
  if(state.tab==="new"){ arr.sort(function(a,b){ return a.age-b.age; }); return arr; }
  if(state.tab==="gainers"){ arr.sort(function(a,b){ return b.chg-a.chg; }); return arr; }
  if(state.tab==="losers"){ arr.sort(function(a,b){ return a.chg-b.chg; }); return arr; }
  if(state.tab==="saved"){ arr.sort(function(a,b){ return b.mcap-a.mcap; }); return arr; }
  if(state.sort==="volume") arr.sort(function(a,b){ return b.vol-a.vol; });
  else if(state.sort==="curve") arr.sort(function(a,b){ return b.curve-a.curve; });
  else if(state.tab==="trending") arr.sort(function(a,b){ return b.vol-a.vol; });
  else arr.sort(function(a,b){ return b.mcap-a.mcap; });
  return arr;
}
function rowHTML(t){
  var curveBlock = t.grad
    ? '<div class="liq-live">&#9679; Liquidity live &mdash; Ekubo</div>'
    : '<div class="curve-row"><span class="cl">Bonding curve</span><span class="cp">'+t.curve.toFixed(1)+'%</span></div><div class="track"><i style="width:'+t.curve+'%"></i></div>';
  return '<div class="trow" data-open="'+t.id+'">' + artDiv(t) +
    '<div class="tmain"><div class="tline1"><span class="tick">$'+esc(t.tick)+'</span>' + (t.verified?CHECK:"") +
    '<span class="tname">'+esc(t.name)+'</span><span class="age">'+fmtAge(t.age)+'</span></div>' +
    '<div class="tstats"><div class="stat"><label>MCAP</label><b>'+fmtVal(t.mcap)+'</b></div>' +
    '<div class="stat"><label>VOL</label><b>'+fmtVal(t.vol)+'</b></div>' +
    '<div class="stat"><label>1H</label><b class="'+(t.chg>=0?"pos":"neg")+'">'+fmtChg(t.chg)+'</b></div><div class="stat trace"><label>Trace</label>'+sparkSVG(t)+'</div></div>' +
    curveBlock + '</div></div>';
}
var EMPTY_HTML = '<div class="empty"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8M8.5 11h5"/></svg><div class="et">No matching markets</div><div class="es">Nothing matches. Clear filters<br>or search again.</div></div>';
function renderBoard(){
  var vis = TOKENS.filter(passesFilters);
  $("#board").classList.toggle("only-grad", state.tab==="graduated");
  $("#col-grad").style.display = state.hideGrad ? "none" : "";
  var cols = {
    "new": sortTokens(vis.filter(function(t){ return !t.grad && t.curve < 65; })),
    "final": sortTokens(vis.filter(function(t){ return !t.grad && t.curve >= 65; })),
    "grad": sortTokens(vis.filter(function(t){ return t.grad; }))
  };
  ["new","final","grad"].forEach(function(k){
    $("#body-"+k).innerHTML = cols[k].length ? cols[k].map(rowHTML).join("") : EMPTY_HTML;
    $("#count-"+k).textContent = cols[k].length ? cols[k].length+" tokens" : "";
  });
  $$("#board [data-open]").forEach(function(el){
    el.addEventListener("click", function(){ openToken(el.getAttribute("data-open")); });
  });
  $$("#board [data-fav]").forEach(function(el){
    el.addEventListener("click", function(e){
      e.stopPropagation();
      var id = el.getAttribute("data-fav");
      if(state.saved[id]) delete state.saved[id]; else state.saved[id] = true;
      saveSaved(); renderBoard(); if(typeof window.renderWatchlist === "function") window.renderWatchlist();
    });
  });
}

/* ================= DISCOVER PAGE INIT (multi-page build) ================= */
if(document.getElementById("board")){
  document.addEventListener("DOMContentLoaded", function(){
    if(!document.getElementById("board")) return;
    function setBoardMode(mode){
      state.tab = mode;
      $$("#boardTabs button").forEach(function(x){ x.classList.toggle("active", x.getAttribute("data-tab")===mode); });
      var title = $("#boardTitle"), sub = $("#boardSub");
      if(title && mode === "graduated"){ title.textContent = "Graduated"; sub.innerHTML = "Tokens that filled the curve &middot; Trading in Ekubo pools &middot; Demo feed"; }
      else if(title && mode === "trending"){ title.textContent = "The trenches"; sub.innerHTML = "Starknet Sepolia register &middot; Demo feed &middot; Total fee 1% &middot; Graduation to Ekubo"; }
      renderBoard();
    }
    var mode = "trending";
    try{ var qm = new URLSearchParams(location.search).get("mode"); if(qm === "graduated" || qm === "trending") mode = qm; }catch(e){}
    setBoardMode(mode);
    $$("#boardTabs button").forEach(function(b){ b.addEventListener("click", function(){
      state.tab = b.getAttribute("data-tab");
      $$("#boardTabs button").forEach(function(x){ x.classList.toggle("active", x===b); });
      renderBoard();
    }); });
    var si = $("#searchInput"); if(si) si.addEventListener("input", function(){ state.search = this.value.trim(); renderBoard(); });
    var fb = $("#filtersBtn"); if(fb) fb.addEventListener("click", function(e){ e.stopPropagation(); $("#filtersPanel").classList.toggle("hidden"); });
    document.addEventListener("click", function(e){ var p = $("#filtersPanel"); if(p && !p.classList.contains("hidden") && !p.contains(e.target)) p.classList.add("hidden"); });
    $$(".filters-panel .fseg").forEach(function(seg){
      seg.addEventListener("click", function(e){
        var btn = e.target.closest("button"); if(!btn) return;
        seg.querySelectorAll("button").forEach(function(x){ x.classList.toggle("active", x===btn); });
        var g = seg.getAttribute("data-fgroup"), v = btn.getAttribute("data-fval");
        if(g==="sort") state.sort = v; else if(g==="minvol") state.minvol = parseFloat(v);
        else if(g==="minhold") state.minhold = parseFloat(v); else if(g==="maxtop") state.maxtop = parseFloat(v);
        renderBoard();
      });
    });
    var rf = $("#resetFilters"); if(rf) rf.addEventListener("click", function(){
      state.sort = "mcap"; state.minvol = 0; state.minhold = 0; state.maxtop = 100;
      $$(".filters-panel .fseg").forEach(function(seg){ seg.querySelectorAll("button").forEach(function(x,i){ x.classList.toggle("active", i===0); }); });
      renderBoard();
    });
    if(state.compact) document.body.classList.add("compact");
    renderBoard();
    window.__onCurrencyChange = function(){ if(document.getElementById("board")) renderBoard(); };
  });
}
