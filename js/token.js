"use strict";
/* ================= TOKEN DETAIL ================= */
function fakeAddr(seed){ var r = rng(seed*7+3), hex = "0123456789abcdef", s = "0x"; for(var i=0;i<40;i++) s += hex[Math.floor(r()*16)]; return s; }
function genTrades(t, n){
  var r = rng(t.seed*13+5), out = [], price = priceOf(t);
  for(var i=0;i<n;i++){
    var buy = r() > 0.44, amt = Math.round((r()*r()*900+0.37)*1000)/1000, total = amt*SUPPLY/1000000*price*(0.92+r()*0.16);
    var age = r() < 0.22 ? Math.round((r()*0.85+0.08)*100)/100 : Math.floor(r()*180)+1;
    out.push({ age: age, buy:buy, price: price*(0.9+r()*0.2), amt: amt, total: total });
  }
  out.sort(function(a,b){ return a.age-b.age; });
  return out;
}
function openToken(id){
  var t = byId(id); if(!t) return;
  state.token = t; state.amount = ""; state.side = "buy"; state.dtab = "activity"; state.mtab = "swap";
  fc.hover = -1; fc.series = null; fc.mode = null;
  renderDetail(); setMTab(state.mtab); drawChart();
  try{ history.replaceState(null, "", "?id=" + encodeURIComponent(id)); }catch(e){}
  window.scrollTo(0, 0);
}
function setMTab(name){
  state.mtab = name;
  var sec = document.getElementById("view-token"); if(sec) sec.setAttribute("data-mtab", name);
  $$("#mtabs button").forEach(function(b){ b.classList.toggle("active", b.getAttribute("data-mtab")===name); });
  if(name==="chart") drawChart();
}
var IC_GLOBE = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5z"/></svg>';
var IC_X = '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>';
var IC_TG = '<svg viewBox="0 0 24 24"><path d="M20.5 4.5L3.8 11l5.2 1.9 2 6.1 3-4.2 4.8 3.5zM9 12.9l11.5-8.4"/></svg>';
var IC_REF = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4"/></svg>';
var IC_SHARE = '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.8l6.9-4M8.3 13.2l6.9 4"/></svg>';
function mdCell(l, v, cls, extra){ return '<div class="md-cell"><label>'+l+'</label><b class="'+(cls||"")+'">'+v+'</b>'+(extra||"")+'</div>'; }
function renderDetail(){
  var t = state.token; if(!t) return;
  var chg24 = t.chg*3.1 - 2, fees = t.vol*0.01;
  var statusPill = t.grad ? '<span class="pill live"><span style="color:var(--accent)">&#9632;</span> Graduated</span>' : '<span class="pill live">On curve &middot; '+t.curve.toFixed(0)+'%</span>';
  var html = "";
  html += '<div class="dhead"><div class="dart">'+artMedia(t,64)+'</div><div style="flex:1;min-width:230px">' +
    '<div class="dname">'+esc(t.name)+'<span class="q">/ '+state.currency+'</span>' + (t.verified?CHECK:"") + '</div>' +
    '<div class="dmeta">'+esc(t.name)+' &middot; by <span style="color:var(--grey)">'+esc(handleOf(t))+'</span> &middot; '+esc(t.creator)+'</div>' +
    '<div class="dlinks"><button class="share-btn" id="shareBtn">'+IC_SHARE+'Share</button>' + statusPill + '<span class="pill">Sepolia</span>' +
    '<span class="icon-btns"><button class="icon-btn" title="Website (demo)">'+IC_GLOBE+'</button>' +
    '<button class="icon-btn" title="X (demo)">'+IC_X+'</button>' +
    '<button class="icon-btn" title="Telegram (demo)">'+IC_TG+'</button>' +
    '<button class="icon-btn" id="refreshBtn" title="Refresh (demo)">'+IC_REF+'</button></span></div></div>' +
    '<div class="dprice"><div class="p">'+fmtPrice(t)+' <span style="font-size:15px;color:var(--dim)">'+state.currency+'</span></div>' +
    '<div class="c '+(t.chg>=0?"pos":"neg")+'">'+fmtChg(t.chg)+' <span>1H</span></div></div></div>';
  html += '<div class="dgrid"><div class="dleft">' +
    '<div class="chart-block" data-msec="chart"><div id="chartMount"></div></div>' +
    '<div class="mdetails" data-msec="details"><div class="md-grid">' +
    mdCell("24h change", fmtChg(chg24), chg24>=0?"pos":"neg") +
    mdCell("Volume", fmtFull(t.vol)) +
    mdCell("Holders", fmtInt(t.holders)) +
    mdCell("Trades", fmtInt(t.trades)) +
    mdCell("Market cap", fmtFull(t.mcap)) +
    mdCell("Pool status", t.grad ? "Live — Ekubo" : "On curve") +
    mdCell("Fees earned", fmtFull(fees)) +
    (t.grad ? mdCell("Bonding curve", "Graduated") :
      mdCell("Bonding curve", t.curve.toFixed(1)+"%", "", '<div class="md-track"><i style="width:'+t.curve+'%"></i></div>')) +
    '</div></div>' +
    '<div class="dtabs" data-msec="details">' + ["activity","holders","airdrops","info"].map(function(k){ var lbl = k==="info"?"Token info":k.charAt(0).toUpperCase()+k.slice(1); return '<button data-dtab="'+k+'" class="'+(state.dtab===k?"active":"")+'">'+lbl+'</button>'; }).join("") + '</div>' +
    '<div id="dbody" data-msec="details"></div>' +
    '</div><div class="drail" data-msec="swap" id="drailBox"></div></div>';
  $("#detailWrap").innerHTML = html;
  var sec = $("#view-token"); if(sec) sec.setAttribute("data-mtab", state.mtab);
  $$("#detailWrap [data-dtab]").forEach(function(b){ b.addEventListener("click", function(){
    state.dtab = b.getAttribute("data-dtab");
    $$("#detailWrap [data-dtab]").forEach(function(x){ x.classList.toggle("active", x===b); });
    renderDBody(t);
  }); });
  var sb = $("#shareBtn"); if(sb) sb.addEventListener("click", function(){ sb.lastChild.textContent = "Link copied (demo)"; setTimeout(function(){ sb.lastChild.textContent = "Share"; }, 1600); });
  var rb = $("#refreshBtn"); if(rb) rb.addEventListener("click", function(){ renderDetail(); setMTab(state.mtab); drawChart(); });
  renderRail(t);
  renderDBody(t);
  mountChart(t);
}
function renderRail(t){
  var box = $("#drailBox"); if(!box) return;
  var fees = t.vol*0.01, reserve = GRAD_TARGET*t.curve/100;
  box.innerHTML = tradePanelHTML(t) + liqCardHTML(t, reserve, fees);
  bindTradePanel(t);
  var mb = $("#manageLiqBtn"); if(mb) mb.addEventListener("click", function(){ openLiq(t); });
}
function cell(l, v, cls){ return '<div class="cell"><label>'+l+'</label><b class="'+(cls||"")+'">'+v+'</b></div>'; }
function fmtTok(n){ return n.toLocaleString("en-US",{maximumFractionDigits:4}); }
function fmtAgeM(m){ if(m<1) return Math.max(1,Math.round(m*60))+"s"; return m<60 ? Math.round(m)+"m" : Math.round(m/60)+"h"; }
function renderDBody(t){
  var el = $("#dbody"); if(!el) return;
  if(state.dtab==="activity"){
    var rows = genTrades(t, 28).map(function(x){
      return '<tr><td class="age">'+fmtAgeM(x.age)+'</td><td style="text-align:left"><span class="'+(x.buy?"buy":"sell")+'">'+(x.buy?"BUY":"SELL")+'</span></td>' +
      '<td>'+fmtTok(x.amt*1000000)+'</td><td>'+fmtFull(x.total)+'</td></tr>';
    }).join("");
    el.innerHTML = '<table class="trades"><tr><th>Age</th><th style="text-align:left">Side</th><th>Amount</th><th>Total ('+state.currency+')</th></tr>'+rows+'</table><p class="mono" style="font-size:10px;color:var(--dim);margin-top:10px">DEMO TRADES &mdash; SEPOLIA PREVIEW FEED</p>';
  } else if(state.dtab==="airdrops"){
    el.innerHTML = '<div class="empty-tab"><svg viewBox="0 0 24 24"><path d="M4 11.5h16M5.5 8h13a1.5 1.5 0 0 1 0 3h-13a1.5 1.5 0 0 1 0-3zM12 8v13M5.5 11.5V21h13v-9.5M12 8s-4 .2-4-2.2C8 3.9 10.6 3.7 11.4 5c.5.8.6 3 .6 3zm0 0s4 .2 4-2.2C16 3.9 13.4 3.7 12.6 5c-.5.8-.6 3-.6 3z"/></svg>' +
      '<div class="et">NO AIRDROPS FOR $'+esc(t.tick)+' YET</div><div class="es">Fee-share drops for $'+esc(t.tick)+' holders will appear here.<br>Demo preview &mdash; nothing to claim, nothing to sign.</div></div>';
  } else if(state.dtab==="holders"){
    var r = rng(t.seed*29+1), pcts = [], rem = t.top10;
    for(var i=0;i<10;i++){ var p = i===9 ? rem : Math.round(rem*(0.24+r()*0.2)*10)/10; rem = Math.max(0, rem-p); pcts.push(p); }
    el.innerHTML = pcts.map(function(p,i){
      return '<div class="holder-row"><span style="color:var(--dim)">'+(i+1)+'</span><span class="addr">'+fakeAddr(t.seed+i).slice(0,10)+'…'+fakeAddr(t.seed+i).slice(-4)+'</span><span class="hbar"><i style="width:'+Math.min(100,p*4)+'%"></i></span><span class="pct">'+p.toFixed(1)+'%</span></div>';
    }).join("") + '<p class="mono" style="font-size:10px;color:var(--dim);margin-top:10px">TOP 10 HOLD '+t.top10+'% OF SUPPLY &mdash; DEMO DATA</p>';
  } else {
    var addr = fakeAddr(t.seed);
    el.innerHTML = '<p style="color:var(--ink2);font-size:14.5px;line-height:1.7;margin-top:16px;max-width:640px">'+esc(t.desc)+'</p>' +
      '<div class="info-grid">' +
      ig("Contract address", addr) + ig("Creator", esc(handleOf(t))+" &middot; "+esc(t.creator)) +
      ig("Launched", fmtAge(t.age)+" &middot; block 812,4"+(t.seed*7%90+10)) + ig("Total supply", "1,000,000,000 "+t.tick) +
      ig("Curve model", "Constant product &middot; virtual reserves") + ig("Status", t.grad ? "Graduated &mdash; Ekubo pool live, LP locked" : "On curve &middot; "+t.curve.toFixed(1)+"% filled") +
      ig("Links", '<a href="#" onclick="return false">Website</a> &middot; <a href="#" onclick="return false">X</a> &middot; <a href="#" onclick="return false">Telegram</a>') +
      ig("Network", "Starknet Sepolia (testnet)") +
      '</div>' +
      '<p class="mono" style="font-size:10px;color:var(--dim);margin-top:10px">ADDRESS IS A DEMO PLACEHOLDER &mdash; REAL ADDRESSES APPEAR AT SEPOLIA DEPLOY</p>';
  }
}
function ig(l, v){ return '<div class="ig"><label>'+l+'</label><div class="iv">'+v+'</div></div>'; }
function fmtP(p){ return fmtSmall(conv(p)); }
var IC_GEM = '<svg viewBox="0 0 24 24"><path d="M7 4h10l3.5 5L12 20 3.5 9zM3.5 9h17M12 20L8.8 9l2-5M12 20l3.2-11-2-5"/></svg>';
var IC_SLIDERS = '<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2.4"/><circle cx="17" cy="16" r="2.4"/><path d="M9.4 8H21M3 8h1.6M14.6 16H3m18 0h-1.6"/></svg>';
function tradePanelHTML(t){
  var sell = state.side==="sell";
  var sendCur = sell ? t.tick : state.currency, recvCur = sell ? state.currency : t.tick;
  return '<div class="trade-panel"><div class="tp-head"><h3>Trade</h3><span class="tp-act">'+(sell?"Sell":"Buy")+' '+t.tick+'</span>' +
    '<button class="tp-gear" title="Slippage is set in Settings (demo)">'+IC_SLIDERS+'</button></div>' +
    '<div class="tp-promo">'+IC_GEM+'<span>Creator earns 0.6% of every '+esc(t.tick)+' trade &mdash; 60% of the 1% curve fee goes to the token&rsquo;s creator, 0.4% to the platform.</span></div>' +
    '<div class="bs-seg"><button data-side="buy" class="'+(!sell?"active buy":"")+'">BUY</button><button data-side="sell" class="'+(sell?"active sell":"")+'">SELL</button></div>' +
    '<div class="tfield"><label><span>You send</span><span class="bal">DEMO BALANCE '+(sell ? fmtNum(128400)+" "+esc(t.tick) : (state.currency==="USD" ? (12.48*STRK_USD).toFixed(2) : "12.4800")+" "+state.currency)+'</span></label>' +
    '<div class="tin"><input id="amtIn" type="text" inputmode="decimal" placeholder="0.00" value="'+esc(state.amount)+'"><span class="unit">'+unitAv(t, sendCur)+sendCur+'</span></div></div>' +
    '<div class="pct-row right"><button data-pct="25">25%</button><button data-pct="50">50%</button><button data-pct="100">Max</button></div>' +
    '<div class="swap-arrow"><span id="flipSide" title="Flip direction" style="cursor:pointer"><svg viewBox="0 0 24 24"><path d="M7 4L3.5 7.5 7 11M3.5 7.5H20M17 13l3.5 3.5L17 20M20.5 16.5H4"/></svg></span></div>' +
    '<div class="tfield"><label><span>You receive (est.)</span><span class="bal">1% FEE INCL.</span></label>' +
    '<div class="tin"><input id="amtOut" type="text" placeholder="0.00" readonly><span class="unit">'+unitAv(t, recvCur)+recvCur+'</span></div></div>' +
    '<button class="btn-mint trade-btn" id="tradeBtn" disabled>ENTER AN AMOUNT<span class="arr">&rarr;</span></button>' +
    '<div class="trade-meta"><div class="tm-row"><span>Rate</span><b>1 '+t.tick+' = '+fmtPrice(t)+' '+state.currency+'</b></div>' +
    '<div class="tm-row"><span>Curve fee (1%)</span><b id="feeOut">&mdash;</b></div>' +
    '<div class="tm-row"><span>Platform fee (0.4%)</span><b id="feePlat">&mdash;</b></div>' +
    '<div class="tm-row"><span>Creator fee (0.6%)</span><b id="feeCreator">&mdash;</b></div>' +
    '<div class="tm-row"><span>STRK/USD rate</span><b>$0.142 &middot; demo rate</b></div>' +
    '<div class="tm-row"><span>Slippage tolerance</span><b>'+state.slip+'%</b></div>' +
    '<div class="tm-row"><span>Network</span><b>Starknet Sepolia (demo)</b></div></div></div>';
}
function unitAv(t, cur){
  if(cur===t.tick) return '<span class="uav" style="display:inline-block;overflow:hidden;border-radius:4px;vertical-align:-4px">'+artMedia(t,19)+'</span>';
  if(cur==="STRK") return '<span class="uav" style="display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:#fff;font-family:var(--disp);font-size:10px;border-radius:4px;width:19px;height:19px">S</span>';
  return '<span class="uav" style="display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:#fff;font-family:var(--disp);font-size:11px;border-radius:4px;width:19px;height:19px">$</span>';
}
function liqCardHTML(t, reserve, fees){
  var tail = t.grad
    ? '<button class="btn-dark liq-manage" id="manageLiqBtn">Manage liquidity <span class="arr">&nearr;</span></button>'
    : '<p class="liq-note">The curve is the only market until graduation &mdash; liquidity tools open once the Ekubo pool is live.</p>';
  return '<div class="liq-card"><h3>Liquidity</h3>' +
    '<div class="tm-row"><span>Pool status</span><b class="'+(t.grad?"mint":"")+'">'+(t.grad?"Live on Ekubo":"On curve")+'</b></div>' +
    '<div class="tm-row"><span>Curve progress</span><b>'+t.curve.toFixed(1)+'%</b></div>' +
    '<div class="tm-row"><span>'+(t.grad?"Liquidity locked":"STRK in curve")+'</span><b>'+fmtFull(t.grad ? t.mcap*0.42 : reserve)+'</b></div>' +
    '<div class="tm-row"><span>Fees earned (1%)</span><b>'+fmtFull(fees)+'</b></div>' +
    '<div class="tm-row"><span>Fee share (curve)</span><b>0.4% platform &middot; 0.6% creator</b></div>' +
    '<div class="tm-row"><span>LP after graduation</span><b class="mint">Locked</b></div>' + tail + '</div>';
}
function bindTradePanel(t){
  var inp = $("#amtIn"); if(!inp) return;
  $$("#drailBox [data-side]").forEach(function(b){ b.addEventListener("click", function(){ state.side = b.getAttribute("data-side"); renderRail(t); }); });
  $$("#drailBox [data-pct]").forEach(function(b){ b.addEventListener("click", function(){
    var p = parseFloat(b.getAttribute("data-pct"));
    var bal = state.side==="sell" ? 128400 : (state.currency==="USD" ? 12.48*STRK_USD : 12.48);
    state.amount = String(Math.round(bal*p/100*10000)/10000);
    renderRail(t);
  }); });
  var flip = $("#flipSide"); if(flip) flip.addEventListener("click", function(){ state.side = state.side==="buy" ? "sell" : "buy"; state.amount = ""; renderRail(t); });
  inp.addEventListener("input", function(){ state.amount = inp.value.replace(/[^0-9.]/g,""); updateTrade(t, false); });
  updateTrade(t, true);
}
function updateTrade(t, refill){
  var inp = $("#amtIn"), out = $("#amtOut"), btn = $("#tradeBtn"), feeEl = $("#feeOut");
  if(!inp || !out || !btn) return;
  if(refill && document.activeElement !== inp) inp.value = state.amount;
  var a = parseFloat(state.amount);
  if(!a || isNaN(a) || a<=0){ out.value = ""; btn.disabled = true; btn.innerHTML = 'ENTER AN AMOUNT<span class="arr">&rarr;</span>'; if(feeEl) feeEl.textContent = "—"; ["feePlat","feeCreator"].forEach(function(id){ var e = document.getElementById(id); if(e) e.textContent = "—"; }); return; }
  var price = priceOf(t), recv, fee, gross;
  if(state.side==="buy"){ gross = state.currency==="USD" ? a/STRK_USD : a; fee = gross*FEE_TOTAL; recv = (gross-fee)/price; out.value = fmtInt(recv); }
  else { gross = a*price; fee = gross*FEE_TOTAL; recv = gross - fee; out.value = (state.currency==="USD" ? recv*STRK_USD : recv).toFixed(4); }
  feeEl.textContent = fmtFull(fee);
  var fpEl = $("#feePlat"), fcEl = $("#feeCreator");
  if(fpEl) fpEl.textContent = fmtFull(gross*FEE_PLATFORM);
  if(fcEl) fcEl.textContent = fmtFull(fee - gross*FEE_PLATFORM);
  btn.disabled = false;
  btn.innerHTML = (state.side==="buy" ? "BUY $" : "SELL $") + esc(t.tick) + '<span class="arr">&rarr;</span>';
  btn.onclick = function(){ btn.innerHTML = 'PREVIEW ONLY &mdash; CONNECTS AT DEPLOY'; setTimeout(function(){ updateTrade(t, true); }, 1800); };
}
/* ================= LIQUIDITY MODAL (graduated tokens, Ekubo pool) ================= */
var LIQ_SLIP = 0.005, LIQ_WALLET_STRK = 12.48, LIQ_WALLET_TOK = 128400; /* demo balances, match the trade panel */
function liqStats(t){
  var locked = 95 + (t.seed % 40)/10; /* 95.0–98.9%, deterministic per token */
  return { locked: locked, providers: Math.round((100-locked)*10)/10,
    poolStrk: t.mcap*0.42, lpFees: t.vol*0.006 };
}
function openLiq(t){ state.liqMode = "add"; state.liqAmt = ""; renderLiqModal(t); $("#liqModal").classList.add("open"); }
function closeLiq(){ var m = $("#liqModal"); if(m) m.classList.remove("open"); }
function poolDetailsHTML(t){
  var s = liqStats(t);
  return '<div class="pool-details"><div class="pd-title">POOL DETAILS</div>' +
    '<div class="tm-row"><span>Locked forever</span><b>'+s.locked.toFixed(1)+'%</b></div>' +
    '<div class="tm-row"><span>Held by providers</span><b>'+s.providers.toFixed(1)+'%</b></div>' +
    '<div class="tm-row"><span>Provider fee share</span><b>60% of each trade fee</b></div>' +
    '<div class="tm-row"><span>All LPs&rsquo; fees (all time)</span><b>'+fmtFull(s.lpFees)+'</b></div></div>' +
    '<p class="pd-note">Fees stay in the pool and compound into your position; they are paid out when you remove liquidity. Only liquidity you add yourself can be taken back out &mdash; the graduation position is locked forever and can never be removed.</p>';
}
function renderLiqModal(t){
  var body = $("#liqModalBody"); if(!body) return;
  var add = state.liqMode === "add";
  var balCur = state.currency === "USD" ? LIQ_WALLET_STRK*STRK_USD : LIQ_WALLET_STRK;
  var balTxt = state.currency === "USD" ? balCur.toFixed(2) : balCur.toFixed(4);
  var html = '<div class="m-head"><h3>Liquidity</h3><button class="x" id="liqClose">&times;</button></div>' +
    '<p class="m-sub">Add '+state.currency+' and $'+t.tick+' to this token&rsquo;s Ekubo pool and earn trading fees on every swap. Sepolia demo preview &mdash; figures are illustrative.</p>' +
    '<div class="bs-seg"><button data-liqmode="add" class="'+(add?"active":"")+'">ADD</button><button data-liqmode="remove" class="'+(!add?"active":"")+'">REMOVE</button></div>';
  if(add){
    html += '<div class="tfield"><label><span>'+state.currency+' to deposit</span><span class="bal">DEMO BALANCE '+balTxt+' '+state.currency+'</span></label>' +
      '<div class="tin"><input id="liqAmtIn" type="text" inputmode="decimal" placeholder="0.00" value="'+esc(state.liqAmt)+'"><span class="unit">'+unitAv(t, state.currency)+state.currency+'</span></div></div>' +
      '<div class="liq-rows">' +
      '<div class="tm-row"><span>'+esc(t.tick)+' required</span><b id="liqReq">&mdash;</b></div>' +
      '<div class="tm-row"><span>'+esc(t.tick)+' at most</span><b id="liqMost">&mdash;</b></div>' +
      '<div class="tm-row"><span>'+esc(t.tick)+' in wallet</span><b>'+fmtTok(LIQ_WALLET_TOK)+' '+esc(t.tick)+'</b></div>' +
      '<div class="tm-row"><span>Your pool share after</span><b id="liqShare">&mdash;</b></div>' +
      '<div class="tm-row"><span>Max slippage</span><b>0.50%</b></div></div>' +
      '<p class="liq-slip-note">Slippage for pool adds is fixed at 0.50% in this preview &mdash; it becomes adjustable when pools connect at deploy.</p>' +
      '<button class="btn-mint trade-btn" id="liqAddBtn" disabled style="margin-top:12px">ENTER AN AMOUNT<span class="arr">&rarr;</span></button>' +
      '<div id="liqNotice" style="margin-top:12px"></div>';
  } else {
    html += '<div class="liq-rows" style="margin-bottom:12px">' +
      '<div class="tm-row"><span>Your pool share</span><b>0.00%</b></div>' +
      '<div class="tm-row"><span>Your position</span><b>&mdash;</b></div></div>' +
      '<div class="liq-empty">NO POSITION YET &mdash; ADD LIQUIDITY FIRST.<br>Withdrawals open here once you hold a share of this pool.</div>' +
      '<button class="btn-mint trade-btn" disabled>REMOVE LIQUIDITY<span class="arr">&rarr;</span></button>';
  }
  html += poolDetailsHTML(t);
  body.innerHTML = html;
  $("#liqClose").addEventListener("click", closeLiq);
  $$("#liqModalBody [data-liqmode]").forEach(function(b){ b.addEventListener("click", function(){
    state.liqMode = b.getAttribute("data-liqmode"); renderLiqModal(t);
  }); });
  if(add){
    var inp = $("#liqAmtIn");
    inp.addEventListener("input", function(){
      state.liqAmt = inp.value.replace(/[^0-9.]/g,"");
      var n = $("#liqNotice"); if(n) n.innerHTML = "";
      updateLiq(t);
    });
    updateLiq(t);
  }
}
function updateLiq(t){
  var reqEl = $("#liqReq"), mostEl = $("#liqMost"), shareEl = $("#liqShare"), btn = $("#liqAddBtn");
  if(!reqEl || !btn) return;
  var a = parseFloat(state.liqAmt);
  var balCur = state.currency === "USD" ? LIQ_WALLET_STRK*STRK_USD : LIQ_WALLET_STRK;
  if(!a || isNaN(a) || a <= 0){
    reqEl.textContent = "—"; mostEl.textContent = "—"; shareEl.textContent = "—";
    btn.disabled = true; btn.innerHTML = 'ENTER AN AMOUNT<span class="arr">&rarr;</span>'; return;
  }
  var depStrk = state.currency === "USD" ? a/STRK_USD : a;
  var required = depStrk / priceOf(t);
  var share = depStrk / (liqStats(t).poolStrk + depStrk) * 100;
  reqEl.textContent = fmtTok(required) + " " + t.tick;
  mostEl.textContent = fmtTok(required * (1 + LIQ_SLIP)) + " " + t.tick;
  shareEl.textContent = (share >= 1 ? share.toFixed(2) : share.toFixed(4)) + "%";
  if(a > balCur + 1e-9){
    btn.disabled = true; btn.innerHTML = 'INSUFFICIENT DEMO BALANCE<span class="arr">&rarr;</span>'; return;
  }
  btn.disabled = false;
  btn.innerHTML = 'ADD LIQUIDITY<span class="arr">&rarr;</span>';
  btn.onclick = function(){
    btn.disabled = true; btn.innerHTML = 'PREVIEW ONLY &mdash; NOTHING SUBMITTED';
    var n = $("#liqNotice");
    if(n) n.innerHTML = '<div class="notice"><b>SEPOLIA PREVIEW.</b> Pools connect with the Ekubo integration at deploy &mdash; nothing was submitted and no funds moved.</div>';
    setTimeout(function(){ updateLiq(t); }, 2600);
  };
}

/* ================= TOKEN PAGE INIT (multi-page build) ================= */
document.addEventListener("DOMContentLoaded", function(){
  var id = "orbit";
  try{ var q = new URLSearchParams(location.search).get("id"); if(q && byId(q)) id = q; }catch(e){}
  var t = byId(id); if(!t) return;
  state.token = t;
  renderDetail(); setMTab(state.mtab); drawChart();
  $$("#mtabs button").forEach(function(b){ b.addEventListener("click", function(){ setMTab(b.getAttribute("data-mtab")); }); });
  var lm = document.getElementById("liqModal");
  if(lm) lm.addEventListener("click", function(e){ if(e.target===this) closeLiq(); });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape") closeLiq(); });
  var rt; window.addEventListener("resize", function(){ clearTimeout(rt); rt = setTimeout(drawChart, 160); });
  window.__onCurrencyChange = function(){
    renderDetail(); setMTab(state.mtab); drawChart();
    var m = document.getElementById("liqModal");
    if(m && m.classList.contains("open") && state.token) renderLiqModal(state.token);
  };
});
