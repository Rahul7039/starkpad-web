"use strict";
/* ============================================================
   STARKPAD — Batch C pages: leaderboard / watchlist / rewards /
   portfolio / profile. Init is keyed on body[data-page].
   Shared shell + globals (openWallet, openToken) come from site.js.
   ============================================================ */

function initLeaderboard(){
  var body = document.getElementById("lbBody");
  if(!body) return;
  var byCreator = {};
  TOKENS.forEach(function(t){
    var row = byCreator[t.creator];
    if(!row) row = byCreator[t.creator] = { creator: t.creator, launches: 0, graduated: 0, vol: 0 };
    row.launches += 1;
    if(t.grad) row.graduated += 1;
    row.vol += t.vol;
  });
  var rows = Object.keys(byCreator).map(function(k){ return byCreator[k]; });
  rows.sort(function(a, b){ return b.vol - a.vol; });
  body.innerHTML = rows.map(function(r){
    var handle = handleOf({ creator: r.creator });
    var fees = r.vol * (typeof FEE_TOTAL !== "undefined" ? FEE_TOTAL : 0.01);
    return '<tr>' +
      '<td><span class="lb-handle">' + esc(handle) + '</span> <span class="lb-addr">' + esc(r.creator) + '</span></td>' +
      '<td>' + fmtInt(r.launches) + '</td>' +
      '<td>' + fmtInt(r.graduated) + '</td>' +
      '<td>' + fmtVal(r.vol) + '</td>' +
      '<td>' + fmtVal(fees) + '</td>' +
    '</tr>';
  }).join("");
}

function renderWatchlist(){
  var box = document.getElementById("watchList"), empty = document.getElementById("watchEmpty");
  if(!box) return;
  var list = TOKENS.filter(function(t){ return state.saved[t.id]; });
  box.innerHTML = list.map(rowHTML).join("");
  if(empty) empty.classList.toggle("hidden", list.length > 0);
  box.classList.toggle("hidden", list.length === 0);
  $$("#watchList [data-open]").forEach(function(el){
    el.addEventListener("click", function(){ openToken(el.getAttribute("data-open")); });
  });
  $$("#watchList [data-fav]").forEach(function(el){
    el.addEventListener("click", function(e){
      e.stopPropagation();
      var id = el.getAttribute("data-fav");
      if(state.saved[id]) delete state.saved[id]; else state.saved[id] = true;
      saveSaved();
      renderWatchlist();
      if(typeof renderBoard === "function") renderBoard();
    });
  });
}

function initPages(){
  var page = document.body ? document.body.getAttribute("data-page") : null;
  if(!page) return;

  if(page === "leaderboard"){
    initLeaderboard();
    window.__onCurrencyChange = function(){ initLeaderboard(); };
  } else if(page === "watchlist"){
    renderWatchlist();
    window.__onCurrencyChange = function(){ renderWatchlist(); };
  } else if(page === "rewards" || page === "portfolio" || page === "profile"){
    /* Static honest states. Rewards figures are STRK-denominated demo
       text in the markup and stay as labelled; nothing currency-sensitive
       to re-render. */
    window.__onCurrencyChange = function(){};
  }
}

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", initPages);
else initPages();
