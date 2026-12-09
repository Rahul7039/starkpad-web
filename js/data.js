"use strict";
/* ================= DEMO DATA (invented tokens, Sepolia preview) ================= */
var SUPPLY = 1000000000, GRAD_TARGET = 5; /* STRK, testnet placeholder */
var FEE_TOTAL = 0.01, FEE_PLATFORM = 0.004, FEE_CREATOR = 0.006; /* 1% fee on the curve: platform 0.4% / creator 0.6% of trade value. Post-graduation (Ekubo pool): 0.2% / 0.2% / 0.6% LP. */
var TOKENS = [
 {id:"orbit", tick:"ORBIT", name:"Orbit", age:26*1440+317, mcap:48173, vol:391204, chg:6.4, curve:100, grad:true, trades:11417, holders:1283, top10:18, verified:true, seed:11, desc:"first one through the curve on here. little hamster, big orbit. still somehow holding the top spot", creator:"0x07f3…9c2A"},
 {id:"void", tick:"VOID", name:"Void Walker", age:19*1440+88, mcap:39847, vol:288412, chg:-2.1, curve:100, grad:true, trades:9306, holders:1041, top10:21, verified:true, seed:23, desc:"walked into the void so the rest of us don't have to. deepest holder base on the pad rn, ngl", creator:"0x51bD…04e7"},
 {id:"atlas", tick:"ATLAS", name:"Atlas", age:12*1440+1043, mcap:27412, vol:196688, chg:3.8, curve:100, grad:true, trades:7023, holders:859, top10:24, verified:true, seed:37, desc:"carrying the whole chain on his back since day one. back is fine. probably.", creator:"0x09Aa…F311"},
 {id:"pulse", tick:"PULSE", name:"Pulse", age:6*1440+291, mcap:18864, vol:121317, chg:-5.6, curve:100, grad:true, trades:4977, holders:621, top10:27, verified:false, seed:41, desc:"a heartbeat you can trade. graduated in 6 days, flatlined never", creator:"0x6C2e…88bD"},
 {id:"moonbag", tick:"MOONBAG", name:"Moonbag", age:31*60+17, mcap:4347, vol:96388, chg:18.2, curve:96.4, grad:false, trades:3119, holders:401, top10:31, verified:true, seed:53, desc:"one bag. packed. moon or zero, no in-between. 96% through the curve and the group chat is feral", creator:"0x3D77…1a90"},
 {id:"pharaoh", tick:"PHARAOH", name:"Pharaoh", age:52*60+43, mcap:3976, vol:71184, chg:9.7, curve:88.1, grad:false, trades:2338, holders:317, top10:34, verified:true, seed:67, desc:"built the pyramids with no roadmap and no team calls. now building a market cap the same way", creator:"0x48F0…c6E2"},
 {id:"goblin", tick:"GOBLIN", name:"Goblin Mode", age:9*60+51, mcap:3207, vol:54793, chg:-8.4, curve:74.6, grad:false, trades:1873, holders:263, top10:38, verified:false, seed:71, desc:"goblin mode: ON. no roadmap, no utility, jsut vibes and a crippling green-candle addiction", creator:"0x07f3…9c2A"},
 {id:"frocket", tick:"FROCKET", name:"Rocket Frog", age:3*60+22, mcap:2887, vol:47592, chg:12.9, curve:67.9, grad:false, trades:1538, holders:218, top10:41, verified:false, seed:83, desc:"a frog. a rocket. that's the whole thesis. final stretch — ribbit responsibly", creator:"0x51bD…04e7"},
 {id:"starkpup", tick:"STARKPUP", name:"Stark Pup", age:0.62, mcap:409, vol:8917, chg:22.6, curve:12.4, grad:false, trades:211, holders:46, top10:52, verified:false, seed:97, desc:"very good boy. very fast chain. launched 37 seconds ago and already has stans", creator:"0x09Aa…F311"},
 {id:"cairocat", tick:"CAIROCAT", name:"Cairo Cat", age:4, mcap:687, vol:15184, chg:-3.2, curve:19.8, grad:false, trades:387, holders:72, top10:48, verified:false, seed:103, desc:"nine lives, one curve. written in cairo, powered by naps and spite", creator:"0x6C2e…88bD"},
 {id:"noodle", tick:"NOODLE", name:"Noodle", age:26, mcap:903, vol:19776, chg:5.1, curve:26.3, grad:false, trades:499, holders:95, top10:44, verified:false, seed:109, desc:"long. flexible. impossible to fork. slurps liquidity and asks for seconds", creator:"0x3D77…1a90"},
 {id:"blob", tick:"BLOB", name:"Blobfish", age:187, mcap:1177, vol:26389, chg:-11.8, curve:33.7, grad:false, trades:762, holders:120, top10:46, verified:false, seed:127, desc:"ugly at surface pressure. beautiful at depth. the blob does not care about your opinion", creator:"0x48F0…c6E2"},
 {id:"zkroll", tick:"ZKROLL", name:"ZK Roll", age:191, mcap:1538, vol:33087, chg:7.9, curve:41.2, grad:false, trades:941, holders:157, top10:39, verified:true, seed:131, desc:"rolls up. proves everything. settles for nothing. yes it's a toilet paper joke, no we will not elaborate", creator:"0x07f3…9c2A"},
 {id:"titan", tick:"TINY", name:"Tiny Titan", age:307, mcap:1973, vol:41186, chg:-1.4, curve:48.9, grad:false, trades:1186, holders:186, top10:43, verified:false, seed:139, desc:"small cap, enormous ambitions. never skips leg day — he has six of them", creator:"0x51bD…04e7"}
];
var TICKER_SRC = [
 ["ORBIT","BUY",184.23],["MOONBAG","BUY",96.47],["VOID","SELL",412.86],["STARKPUP","BUY",12.37],
 ["PHARAOH","BUY",230.14],["BLOB","SELL",58.93],["ATLAS","BUY",521.08],["NOODLE","BUY",33.66],
 ["GOBLIN","SELL",145.29],["ZKROLL","BUY",88.17],["CAIROCAT","BUY",21.58],["PULSE","SELL",267.44],
 ["FROCKET","BUY",64.81],["TINY","BUY",41.92]
];

/* ================= STATE + UTILS ================= */
var state = { currency:"STRK", tab:"trending", search:"", sort:"mcap", minvol:0, minhold:0, maxtop:100,
  saved:{}, token:null, side:"buy", amount:"", range:"7d", dtab:"activity", slip:"1", mtab:"swap",
  liqMode:"add", liqAmt:"" };
var HANDLES = { "0x07f3…9c2A":"@cairoking", "0x51bD…04e7":"@zkqueen", "0x09Aa…F311":"@starkboy",
  "0x6C2e…88bD":"@memelord_sn", "0x3D77…1a90":"@l2larry", "0x48F0…c6E2":"@saharadune" };
function handleOf(t){ return HANDLES[t.creator] || "@anon"; }
var STRK_USD = 0.142; /* demo rate: 1 STRK = $0.142 — labelled "demo rate" wherever a rate is shown */
function $(s){ return document.querySelector(s); }
function $$(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function rng(seed){ var a = seed*2654435761 % 4294967296; return function(){ a ^= a<<13; a ^= a>>>17; a ^= a<<5; a = a>>>0; return a/4294967296; }; }
function fmtNum(n){ if(n===0) return "0"; if(n>=1000000) return (n/1000000).toFixed(2)+"M"; if(n>=1000) return (n/1000).toFixed(1).replace(/\.0$/,"")+"K"; if(n>=100) return Math.round(n).toString(); if(n>=1) return n.toFixed(1); return n.toFixed(3); }
function fmtSmall(p){ if(p>=0.01) return p.toFixed(5); if(p<=0) return "0"; return p.toFixed(10).replace(/0+$/,"").replace(/\.$/,".0"); }
function fmtInt(n){ return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,","); }
function conv(v){ return state.currency==="USD" ? v*STRK_USD : v; }
function fmtVal(v){ return fmtNum(conv(v))+" "+state.currency; }
function fmtFull(v){ var x = conv(v); if(x>=100){ var y = Math.round(x*10)/10, ip = Math.floor(y), s = fmtInt(ip); if(y-ip > 0.001) s += "."+Math.round((y-ip)*10); return s+" "+state.currency; } return x.toFixed(2)+" "+state.currency; }
function fmtAge(mins){ if(mins<1) return Math.max(1,Math.round(mins*60))+"s ago"; if(mins<60) return Math.round(mins)+"m ago"; if(mins<1440) return Math.round(mins/60)+"h ago"; return Math.round(mins/1440)+"d ago"; }
function fmtChg(c){ return (c>=0?"+":"")+c.toFixed(1)+"%"; }
function priceOf(t){ return t.mcap/SUPPLY; } /* STRK per token */
function fmtPrice(t){ return fmtSmall(conv(priceOf(t))); }
function byId(id){ for(var i=0;i<TOKENS.length;i++) if(TOKENS[i].id===id) return TOKENS[i]; return null; }
function sparkSVG(t){ var r = rng(t.seed*104729+17), pts = [], v = 11 - Math.max(-7, Math.min(7, t.chg*0.28)); for(var i=0;i<12;i++){ v += (r()-0.48)*2.4 + (t.chg>=0 ? -0.08 : 0.08); v = Math.max(2, Math.min(20, v)); pts.push((i*(72/11)).toFixed(1)+','+v.toFixed(1)); } return '<svg class="spark '+(t.chg>=0?'':'neg')+'" viewBox="0 0 72 22" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+pts.join(' ')+'"/></svg>'; }

/* ================= TOKEN ART (real generated artwork in assets/, initial-tile fallback) ================= */
var PALETTES = [
 ["var(--ink)","#E37171","#7A2E1D"],["var(--accent)","#0E7A5F","#0B2E25"],["#8FB0FF","#2B5EA7","#0E2233"],
 ["#F5E663","#E08B2D","#4A2E08"],["#C792FF","#6C3BD4","#241040"],["#FF8FB2","#C2437E","#33101F"],
 ["#8BE04E","#3E7A1E","#14290A"],["#FFA94D","#D45D2B","#331505"]
];
function artMedia(t, size){
  size = size || 64;
  if(t.id === "preview"){ var pp = PALETTES[t.seed % PALETTES.length]; return '<span class="artwrap" style="width:'+size+'px;height:'+size+'px"><span class="art-fb" style="background:'+pp[1]+';font-size:'+Math.max(8, Math.round(size*0.42))+'px">'+esc(t.tick.charAt(0))+'</span></span>'; }
  var pal = PALETTES[t.seed % PALETTES.length];
  return '<span class="artwrap" style="width:'+size+'px;height:'+size+'px">' +
    '<span class="art-fb" style="background:'+pal[1]+';font-size:'+Math.max(8, Math.round(size*0.42))+'px">'+esc(t.tick.charAt(0))+'</span>' +
    '<img class="art-img" src="assets/tok-'+t.id+'.jpg" alt="" loading="lazy" onerror="this.remove()"></span>';
}
function artMediaFill(t){
  var pal = PALETTES[t.seed % PALETTES.length];
  return '<span class="artwrap" style="position:absolute;inset:0">' +
    '<span class="art-fb" style="background:'+pal[1]+';font-size:64px">'+esc(t.tick.charAt(0))+'</span>' +
    '<img class="art-img" src="assets/tok-'+t.id+'.jpg" alt="" loading="lazy" onerror="this.remove()"></span>';
}
function artDiv(t, cls){ return '<div class="'+(cls||"tart")+'">'+artMedia(t,52)+favBtn(t)+'</div>'; }
function favBtn(t){
  var on = state.saved[t.id] ? " on" : "";
  return '<button class="fav'+on+'" data-fav="'+t.id+'" title="Save token" aria-label="Save token"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg></button>';
}
var CHECK = '<span class="vbadge"><svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="square"><path d="M4.5 12.5l5 5L19.5 7"/></svg></span>';


/* ================= PERSISTED LOCAL STATE (Phase 2) ================= */
function lsGet(k, fb){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; }catch(e){ return fb; } }
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
state.saved = lsGet("starkpad-saved", {}) || {};
state.hideGrad = !!lsGet("starkpad-prefs", {}).hideGrad;
state.compact = !!lsGet("starkpad-prefs", {}).compact;
function saveSaved(){ lsSet("starkpad-saved", state.saved); }
function savePrefs(){ lsSet("starkpad-prefs", { hideGrad: state.hideGrad, compact: state.compact }); }
