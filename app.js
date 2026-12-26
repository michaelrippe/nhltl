/* 2026-27. ESPN's season year is the year the season ENDS, so this is 2027.
   season=2026 is 2025-26. Do not add request headers: OPTIONS preflight is 403.
   Lock when every team has 84 GP, or after Sat Apr 10, 2027 night
   (3:00 a.m. Eastern Apr 11). Ignore ESPN's Jul 1 endDate; that includes playoffs. */
var SEASON="2026-27";
var SEASON_YEAR=2027;
var GAMES=84;
var MNAMES=["Rippe","Gainzy","Swaggy","Gallup"];
var PICK={"Gainzy":1,"Gallup":2,"Swaggy":3,"Rippe":4};
var ROSTERS=[
 ["Lightning","Golden Knights","Mammoth","Sharks","Senators","Rangers","Blue Jackets","Islanders"],
 ["Avalanche","Wild","Canadiens","Bruins","Flyers","Jets","Kraken","Canucks"],
 ["Panthers","Oilers","Sabres","Maple Leafs","Ducks","Kings","Penguins","Red Wings"],
 ["Hurricanes","Stars","Capitals","Devils","Blues","Predators","Flames","Blackhawks"]
];
var CHAMPS={reg:"Rippe",cup:"Swag"};
/* Single-letter crests. Ink on fill is at least 4.5:1. */
var CREST={
 Gallup:{letter:"G",fill:"#000000",ink:"#A5ACAF"},
 Rippe:{letter:"R",fill:"#B57EDC",ink:"#1F2937"},
 Gainzy:{letter:"S",fill:"#D3BC8D",ink:"#111827"},
 Swaggy:{letter:"T",fill:"#FB4F14",ink:"#111827"}
};

/* Oct 13, 2026 snapshot. Shown only after a failed load when nothing is cached. Never painted first. */
/* [W, L, OTL, GF, GA, STREAK] */
var BASE={
"Hurricanes":[5,1,1,27,17,"W5"],"Senators":[5,1,0,19,12,"W3"],"Rangers":[5,2,0,23,13,"W1"],"Golden Knights":[5,2,0,25,18,"L1"],
"Oilers":[4,0,1,25,17,"W4"],"Wild":[4,1,1,19,11,"W2"],"Lightning":[4,1,0,16,12,"W4"],"Ducks":[4,1,0,18,13,"W2"],
"Kraken":[4,2,0,26,17,"W2"],"Mammoth":[4,2,0,22,15,"W1"],"Bruins":[4,2,0,20,13,"W2"],"Jets":[3,1,1,13,15,"L1"],
"Maple Leafs":[3,2,1,20,18,"W1"],"Penguins":[3,2,1,22,17,"W1"],"Avalanche":[3,2,0,26,17,"L1"],"Capitals":[3,2,0,17,14,"L1"],
"Sharks":[3,2,0,13,17,"L1"],"Predators":[2,1,2,14,14,"L1"],"Sabres":[3,3,0,16,22,"W1"],"Panthers":[2,2,2,12,17,"L2"],
"Stars":[2,2,1,11,8,"L1"],"Blues":[2,2,1,14,16,"W1"],"Canadiens":[2,2,1,15,19,"W1"],"Blue Jackets":[2,2,0,13,14,"L1"],
"Islanders":[2,3,0,16,13,"L1"],"Devils":[2,3,0,11,18,"L1"],"Canucks":[2,5,0,24,35,"L4"],"Red Wings":[1,3,1,10,15,"L2"],
"Kings":[0,2,2,10,17,"L4"],"Blackhawks":[1,5,0,12,26,"L2"],"Flyers":[0,5,2,8,28,"L7"],"Flames":[0,5,0,8,27,"L5"]
};
var BASE_DATE="Oct 13, 2026";
var ESPN_URL="https://site.web.api.espn.com/apis/v2/sports/hockey/nhl/standings?season=2027&seasontype=2";
var SCORE_URL="https://site.web.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard";
var TICK_MS=60000;
var OWNER={};
MNAMES.forEach(function(n,i){ROSTERS[i].forEach(function(t){OWNER[t]=n})});
var CACHE_KEY="nhltl-2027-standings-v1";
var REG_SEASON_NIGHT_END=Date.parse("2027-04-11T07:00:00Z");
var REFRESH_MS=300000;

var ABBR={"Ducks":"ANA","Bruins":"BOS","Sabres":"BUF","Flames":"CGY","Hurricanes":"CAR","Blackhawks":"CHI","Avalanche":"COL","Blue Jackets":"CBJ","Stars":"DAL","Red Wings":"DET","Oilers":"EDM","Panthers":"FLA","Kings":"LAK","Wild":"MIN","Canadiens":"MTL","Predators":"NSH","Devils":"NJD","Islanders":"NYI","Rangers":"NYR","Senators":"OTT","Flyers":"PHI","Penguins":"PIT","Sharks":"SJS","Kraken":"SEA","Blues":"STL","Lightning":"TBL","Maple Leafs":"TOR","Mammoth":"UTA","Canucks":"VAN","Golden Knights":"VGK","Capitals":"WSH","Jets":"WPG"};
var BY_ABBR={};Object.keys(ABBR).forEach(function(k){BY_ABBR[ABBR[k]]=k});
BY_ABBR.NJ="Devils";BY_ABBR.TB="Lightning";BY_ABBR.LA="Kings";BY_ABBR.SJ="Sharks";BY_ABBR.UTAH="Mammoth";BY_ABBR.WAS="Capitals";BY_ABBR.VEG="Golden Knights";
var ESPN_SLUG={};
Object.keys(ABBR).forEach(function(name){
 var a=ABBR[name].toLowerCase();
 if(a==="lak")a="la";
 else if(a==="sjs")a="sj";
 else if(a==="tbl")a="tb";
 else if(a==="njd")a="nj";
 ESPN_SLUG[name]=a;
});
var LOGO_URL={};
function rememberLogo(name, team){
 if(!name||!team||!ABBR[name])return;
 var href="",logos=team.logos||[];
 for(var i=0;i<logos.length;i++){
  var item=logos[i]||{},h=item.href||"",rel=(item.rel||[]).join(" ");
  if(!h||h.indexOf("/scoreboard/")>=0||h.indexOf("-dark")>=0)continue;
  href=h;
  if(/default/.test(rel))break;
 }
 if(!href&&logos[0]&&logos[0].href)href=logos[0].href;
 if(!href&&team.logo)href=team.logo;
 if(!href)return;
 if(LOGO_URL[name]&&href.indexOf("/scoreboard/")>=0&&LOGO_URL[name].indexOf("/scoreboard/")<0)return;
 LOGO_URL[name]=href;
}
function teamLogo(name, px){
 px=px||40;
 var raw=LOGO_URL[name];
 var path="";
 if(raw){
  var m=/^https?:\/\/a\.espncdn\.com(\/i\/teamlogos\/[^?#]+)/.exec(raw);
  path=m?m[1]:"";
 }
 if(!path&&ESPN_SLUG[name])path="/i/teamlogos/nhl/500/"+ESPN_SLUG[name]+".png";
 if(!path)return "";
 return "https://a.espncdn.com/combiner/i?img="+path+"&w="+px+"&h="+px;
}

var DIVS=[
{name:"Atlantic",conf:"East",teams:["Bruins","Sabres","Red Wings","Panthers","Canadiens","Senators","Lightning","Maple Leafs"]},
{name:"Metropolitan",conf:"East",teams:["Hurricanes","Blue Jackets","Devils","Islanders","Rangers","Flyers","Penguins","Capitals"]},
{name:"Central",conf:"West",teams:["Blackhawks","Avalanche","Stars","Wild","Predators","Blues","Mammoth","Jets"]},
{name:"Pacific",conf:"West",teams:["Ducks","Flames","Oilers","Kings","Sharks","Kraken","Canucks","Golden Knights"]}
];

var HIST={season:"2025-26",cup:"Hurricanes",cupMgr:"Swaggy",mgrs:[
{name:"Rippe",tw:369,teams:[["Avalanche",55],["Stars",50],["Sabres",50],["Canadiens",48],["Bruins",45],["Senators",44],["Ducks",43],["Rangers",34]]},
{name:"Swaggy",tw:331,teams:[["Hurricanes",53],["Lightning",50],["Capitals",43],["Devils",42],["Red Wings",41],["Sharks",39],["Predators",38],["Canucks",25]]},
{name:"Gallup",tw:308,teams:[["Mammoth",43],["Islanders",43],["Flyers",43],["Oilers",41],["Panthers",40],["Blues",37],["Maple Leafs",32],["Blackhawks",29]]},
{name:"Gainzy",tw:304,teams:[["Wild",46],["Penguins",41],["Blue Jackets",40],["Golden Knights",39],["Jets",35],["Kings",35],["Flames",34],["Kraken",34]]}
]};

var N="#111111",O="#2563EB",LO="#EFF6FF",LN="#F3F4F6",GR="#15803D",RD="#9B2C2C",GY="#5a554c",GL="#B45309";
var serif={fontFamily:"'Playfair Display',serif"};

function baseRecords(){
 var o={};
 Object.keys(BASE).forEach(function(t){
  var b=BASE[t];
  o[t]={w:b[0],l:b[1],otl:b[2],gf:b[3],ga:b[4],gp:b[0]+b[1]+b[2],stk:b[5],clinch:"",rw:null,otw:null,sow:null,l10:null};
 });
 return o;
}
function collect(node,out){
 if(!node)return out;
 if(node.standings&&node.standings.entries)node.standings.entries.forEach(function(e){out.push(e)});
 if(node.children)node.children.forEach(function(c){collect(c,out)});
 return out;
}
function acceptSeason(j){
 if(!j||!j.season||Number(j.season.year)!==SEASON_YEAR)return false;
 var ok=true;
 function walk(n){
  if(!n||!ok)return;
  if(n.standings){
   if(n.standings.season!=null&&Number(n.standings.season)!==SEASON_YEAR)ok=false;
   if(n.standings.seasonType!=null&&Number(n.standings.seasonType)!==2)ok=false;
  }
  var kids=n.children||[];
  for(var i=0;i<kids.length;i++)walk(kids[i]);
 }
 walk(j);
 return ok;
}
function numStat(st,name){
 var s=st[name];
 if(!s||s.value==null||s.value==="")return null;
 var n=Number(s.value);
 return isFinite(n)?Math.round(n):null;
}
function parseEspn(j){
 if(!acceptSeason(j))return null;
 var entries=collect(j,[]);
 if(entries.length<32)return null;
 var o={};
 entries.forEach(function(e){
  var tm=e.team||{};
  var t=BY_ABBR[(tm.abbreviation||"").toUpperCase()]||tm.shortDisplayName||tm.name||"";
  if(!ABBR[t])return;
  rememberLogo(t, tm);
  var st={};(e.stats||[]).forEach(function(x){st[x.name]=x});
  var w=numStat(st,"wins"),l=numStat(st,"losses");
  var otl=numStat(st,"otLosses");if(otl==null)otl=numStat(st,"overtimeLosses");
  var gf=numStat(st,"pointsFor"),ga=numStat(st,"pointsAgainst"),gp=numStat(st,"gamesPlayed");
  if(w==null||l==null||otl==null||gf==null||ga==null)return;
  if(gp==null)gp=w+l+otl;
  var stkRaw=st.streak?String(st.streak.displayValue||"").replace(/\s/g,""):"";
  var stk=/^[WL]\d+$/.test(stkRaw)?stkRaw:"";
  var clinch="";
  if(st.clincher){
   var raw=String(st.clincher.displayValue||"").trim();
   var desc=String(st.clincher.description||"");
   clinch=(raw.toLowerCase()==="e"||/eliminated/i.test(desc))?"e":raw;
  }
  var l10=null;
  if(st["Last Ten Games"]&&st["Last Ten Games"].displayValue){
   var m=/^(\d+)-(\d+)-(\d+)/.exec(String(st["Last Ten Games"].displayValue));
   if(m)l10={w:+m[1],l:+m[2],otl:+m[3]};
  }
  o[t]={w:w,l:l,otl:otl,gf:gf,ga:ga,gp:gp,stk:stk,clinch:clinch,rw:numStat(st,"regWins"),otw:numStat(st,"overtimeWins"),sow:numStat(st,"shootoutWins"),l10:l10};
 });
 return Object.keys(o).length>=32?o:null;
}
function gamesOf(v){if(!v)return 0;if(typeof v.gp==="number")return v.gp;return (v.w||0)+(v.l||0)+(v.otl||0)}
function totalWins(o){var s=0;if(!o)return 0;Object.keys(o).forEach(function(t){s+=o[t].w||0});return s}
function everyTeamDone(o){
 var keys=Object.keys(ABBR);
 if(!o||keys.length<32)return false;
 for(var i=0;i<keys.length;i++){if(!o[keys[i]]||gamesOf(o[keys[i]])<GAMES)return false}
 return true;
}
function dataIsFinal(o,now){
 var t=now==null?Date.now():now;
 if(t>REG_SEASON_NIGHT_END)return true;
 return everyTeamDone(o);
}
function shortStamp(v){
 if(v==null||v==="")return "";
 var d=new Date(v);
 if(isNaN(d.getTime()))return String(v);
 return d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
}
function stamp(v){
 if(v==null||v==="")return "";
 var d=new Date(v);
 if(isNaN(d.getTime()))return String(v);
 if(typeof v==="string"&&v.indexOf("T")<0&&!/\d:\d/.test(v))return String(v);
 return d.toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});
}
function optNum(x){return typeof x==="number"&&isFinite(x)?x:null}
function normalize(records){
 if(!records)return null;
 var o={};
 Object.keys(ABBR).forEach(function(t){
  var v=records[t];
  if(!v)return;
  if([v.w,v.l,v.otl,v.gf,v.ga].some(function(n){return typeof n!=="number"||!isFinite(n)}))return;
  var l10=null;
  if(v.l10&&typeof v.l10.w==="number"&&typeof v.l10.l==="number"&&typeof v.l10.otl==="number")l10={w:v.l10.w,l:v.l10.l,otl:v.l10.otl};
  o[t]={w:v.w,l:v.l,otl:v.otl,gf:v.gf,ga:v.ga,gp:optNum(v.gp),stk:/^[WL]\d+$/.test(String(v.stk||""))?String(v.stk):"",clinch:String(v.clinch||""),rw:optNum(v.rw),otw:optNum(v.otw),sow:optNum(v.sow),l10:l10};
 });
 return Object.keys(o).length>=32?o:null;
}
function readCache(){
 try{
  var raw=localStorage.getItem(CACHE_KEY);if(!raw)return null;
  var c=JSON.parse(raw);
  if(!c||Number(c.season)!==SEASON_YEAR||Number(c.seasontype)!==2||!c.at)return null;
  var records=normalize(c.records);if(!records)return null;
  return {at:String(c.at),records:records};
 }catch(e){return null}
}
function writeCache(records,at){
 try{localStorage.setItem(CACHE_KEY,JSON.stringify({season:SEASON_YEAR,seasontype:2,at:at,records:records}))}catch(e){}
}
function winSplit(v){
 if(!v||v.rw==null||v.otw==null||v.sow==null)return null;
 if(v.rw+v.otw+v.sow===v.w)return {rw:v.rw,ot:v.otw,so:v.sow};
 if(v.otw>=v.sow&&v.rw+v.otw===v.w)return {rw:v.rw,ot:v.otw-v.sow,so:v.sow};
 return null;
}
function fmtPct(w,g){
 if(!g)return "—";
 return (w/g).toFixed(3).replace(/^0(?=\.)/,"");
}
function nyYmd(date){
 var fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"});
 return fmt.format(date).replace(/-/g,"");
}
function nyYesterday(date){
 var ymd=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(date).split("-");
 var prev=new Date(Date.UTC(+ymd[0], +ymd[1]-1, +ymd[2])-86400000);
 return prev.getUTCFullYear()+String(prev.getUTCMonth()+1).padStart(2,"0")+String(prev.getUTCDate()).padStart(2,"0");
}
function ctStart(iso){
 var d=new Date(iso);
 if(isNaN(d.getTime()))return "";
 return d.toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT";
}
function formatGameLabel(st, iso){
 var type=st&&st.type||{};
 var state=type.state||"pre";
 if(state==="pre")return ctStart(iso);
 if(state==="post"){
  var sd=String(type.shortDetail||type.detail||"Final");
  return /final/i.test(sd)?sd:(type.completed?"Final":(sd||"Final"));
 }
 var period=Number(st.period)||0;
 var clock=st.displayClock&&st.displayClock!=="0:00"?String(st.displayClock):"";
 var detail=String(type.shortDetail||"");
 if(/shootout|^SO\b/i.test(detail)||period>=5)return clock?("SO "+clock):"SO";
 if(/end of/i.test(detail))return detail.replace(/\s+/g," ").trim();
 var name=period===1?"1st":period===2?"2nd":period===3?"3rd":period===4?"OT":"";
 if(name&&clock)return name+" "+clock;
 if(detail&&!/\b(AM|PM)\b/.test(detail))return detail;
 return name||"Live";
}
function scoreTeam(c){
 var tm=c&&c.team||{};
 return BY_ABBR[(tm.abbreviation||"").toUpperCase()]||tm.shortDisplayName||"";
}
function parseScoreboard(j){
 if(!j||!Array.isArray(j.events))return null;
 var season=j.leagues&&j.leagues[0]&&j.leagues[0].season;
 if(season&&season.year!=null&&Number(season.year)!==SEASON_YEAR)return null;
 var games=[];
 j.events.forEach(function(ev){
  var comp=ev.competitions&&ev.competitions[0];
  if(!comp)return;
  var away,home;
  (comp.competitors||[]).forEach(function(t){if(t.homeAway==="away")away=t;if(t.homeAway==="home")home=t});
  if(!away||!home)return;
  var an=scoreTeam(away),hn=scoreTeam(home);
  if(!ABBR[an]||!ABBR[hn])return;
  rememberLogo(an, away.team);
  rememberLogo(hn, home.team);
  var st=comp.status||ev.status||{};
  var state=(st.type&&st.type.state)||"pre";
  games.push({
   id:String(ev.id||an+"-"+hn),
   away:an,home:hn,
   awayScore:state==="pre"?"":String(away.score==null?"":away.score),
   homeScore:state==="pre"?"":String(home.score==null?"":home.score),
   state:state,
   live:state==="in",
   label:formatGameLabel(st, ev.date||comp.date)
  });
 });
 return games;
}
function fetchTimeout(url){
 var ctrl=new AbortController();
 var timer=setTimeout(function(){ctrl.abort()},10000);
 return fetch(url,{signal:ctrl.signal}).then(function(res){
  clearTimeout(timer);
  return res;
 },function(err){
  clearTimeout(timer);
  throw err;
 });
}
function fetchScoreboard(ymd){
 return fetchTimeout(SCORE_URL+"?dates="+ymd+"&_="+Date.now()).then(function(r){
  if(!r.ok)throw new Error("http");
  return r.json();
 });
}
function calYmd(iso){
 var d=new Date(iso);
 if(isNaN(d.getTime()))return "";
 return nyYmd(d);
}
function slateLabel(kind,ymd){
 if(kind==="next"){
  var months=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  return "NEXT UP · "+months[Number(ymd.slice(4,6))-1]+" "+Number(ymd.slice(6,8));
 }
 if(kind==="recent")return "RECENT FINALS";
 return "";
}
function loadScoreboard(now){
 var today=nyYmd(now||new Date());
 function packDay(ymd,kind){
  return fetchScoreboard(ymd).then(function(j){
   var games=parseScoreboard(j);
   if(games===null)throw new Error("season");
   if(kind==="recent")games=games.filter(function(g){return g.state==="post"});
   return {games:games,live:games.some(function(g){return g.live}),day:kind,label:slateLabel(kind,ymd)};
  });
 }
 function once(){
  return fetchScoreboard(today).then(function(j){
   var games=parseScoreboard(j);
   if(games===null)throw new Error("season");
   if(games.length)return {games:games,live:games.some(function(g){return g.live}),day:"today",label:""};
   var cal=((j.leagues&&j.leagues[0]&&j.leagues[0].calendar)||[]).map(calYmd).filter(Boolean);
   var next="",prev="";
   cal.forEach(function(d){
    if(d>today&&(!next||d<next))next=d;
    if(d<today&&(!prev||d>prev))prev=d;
   });
   if(next)return packDay(next,"next").then(function(pack){
    if(pack.games.length)return pack;
    if(prev)return packDay(prev,"recent");
    return {games:[],live:false,day:"today",label:""};
   });
   if(prev)return packDay(prev,"recent");
   return {games:[],live:false,day:"today",label:""};
  });
 }
 return once().catch(function(){return once()});
}
function champLabel(list){
 if(list.length===1)return list[0].name;
 if(list.length===2)return list[0].name+" and "+list[1].name;
 return list.slice(0,-1).map(function(m){return m.name}).join(", ")+" and "+list[list.length-1].name;
}
var h2cPromise=null;
function loadHtml2Canvas(){
 if(window.html2canvas)return Promise.resolve(window.html2canvas);
 if(h2cPromise)return h2cPromise;
 h2cPromise=new Promise(function(resolve,reject){
  var s=document.createElement("script");
  s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
  s.async=true;
  s.onload=function(){if(window.html2canvas)resolve(window.html2canvas);else reject(new Error("html2canvas missing"))};
  s.onerror=function(){h2cPromise=null;reject(new Error("share tool failed"))};
  document.head.appendChild(s);
 });
 return h2cPromise;
}

var html=htm.bind(React.createElement);
function Crest(p){
 var c=CREST[p.name];if(!c)return null;
 var sz=p.sz||26,h=Math.round(sz*1.12);
 return html`<span className="crest" data-mgr=${p.name} style=${{width:sz,height:h}}>
  <svg viewBox="0 0 64 72" width=${sz} height=${h} aria-hidden="true">
   <path d="M32 2 L58 14 V38 C58 54 46 66 32 70 C18 66 6 54 6 38 V14 Z" fill=${c.fill} stroke=${c.ink} strokeWidth="3"></path>
   <path d="M32 8 L52 18 V38 C52 51 43 61 32 64 C21 61 12 51 12 38 V18 Z" fill="none" stroke=${c.ink} strokeWidth="2"></path>
  </svg>
  <span className="crest-mono" data-letter=${c.letter} style=${{color:c.ink,fontSize:Math.max(11,Math.round(sz*0.5))}}>${c.letter}</span>
 </span>`;
}
function TeamLogo(p){
 var pair=React.useState(false);var err=pair[0],setErr=pair[1];
 var sz=p.sz||16;var name=p.name||"";
 var src=err?"":teamLogo(name, Math.max(40, sz*2));
 if(!src)return html`<span className="logo-fallback" style=${{width:sz,height:sz,fontSize:Math.max(8,Math.round(sz*.38))}}>${ABBR[name]||"?"}</span>`;
 return html`<img className="team-logo" src=${src} alt=${name} width=${sz} height=${sz} loading=${p.eager?"eager":"lazy"} decoding="async" crossOrigin="anonymous" style=${{width:sz,height:sz,opacity:p.elim?0.4:1}} onError=${function(){setErr(true)}} />`;
}
function Tm(p){
 var sz=p.sz||16;var el=!!p.elim;
 return html`<span className="tm">
  <${TeamLogo} name=${p.name} sz=${sz} elim=${el} />
  <span className=${el?"elim":""}>${p.name}</span>
 </span>`;
}
function Stk(p){
 if(!p.v)return html`<span className="stk none">—</span>`;
 var w=p.v.charAt(0)==="W";
 return html`<span className="stk" data-streak=${p.v} style=${{color:w?GR:"#9B2C2C",background:w?"#DCFCE7":"#FEE2E2"}}>${p.v}</span>`;
}
function Hd(p){
 return html`<div className="card-h"><span>${p.children}</span>${p.r?html`<span className="side">${p.r}</span>`:null}</div>`;
}
function Cd(p){
 return html`<div className="card" style=${p.s||{}}>${p.children}</div>`;
}

class TabBoundary extends React.Component{
 constructor(props){
  super(props);
  this.state={failed:false};
 }
 static getDerivedStateFromError(){return {failed:true}}
 componentDidUpdate(prev){
  if(prev.tab!==this.props.tab&&this.state.failed)this.setState({failed:false});
 }
 render(){
  if(!this.state.failed)return this.props.children;
  return html`<div className="loading" role="alert">
   <strong>This tab couldn't load.</strong>
   <p>Reload the page, or go back to standings.</p>
   <div style=${{display:"flex",gap:8,marginTop:10}}>
    <button type="button" className="retry-btn" onClick=${function(){location.reload()}}>Reload</button>
    <button type="button" className="metric-btn" onClick=${function(){location.hash="standings"}}>Back to Standings</button>
   </div>
  </div>`;
 }
}
function App(){
 var h=React.useState,u=React.useEffect,r=React.useRef;
 var TABS=[["standings","Standings"],["rosters","Rosters"],["draft","Draft"],["nhl","NHL Standings"],["history","2025-26"],["rules","Rules"]];
 var tabState=h(function(){var x=location.hash.slice(1);return TABS.map(function(t){return t[0]}).indexOf(x)>=0?x:"standings"});
 var tab=tabState[0],setTab=tabState[1];
 u(function(){
  function sync(){
   var x=location.hash.slice(1);
   var names=TABS.map(function(t){return t[0]});
   setTab(names.indexOf(x)>=0?x:"standings");
  }
  window.addEventListener("hashchange",sync);
  return function(){window.removeEventListener("hashchange",sync)};
 },[]);
 var boot=r(readCache()).current;
 var rcState=h(boot?boot.records:null);
 var rc=rcState[0],setRc=rcState[1];
 var srcState=h({phase:"checking",trusted:!!boot,at:boot?boot.at:"",error:null});
 var src=srcState[0],setSrc=srcState[1];
 var metricState=h("wins");
 var metric=metricState[0],setMetric=metricState[1];
 var focusState=h("");
 var focusMgr=focusState[0],setFocusMgr=focusState[1];
 var shareState=h("idle");
 var sharePhase=shareState[0],setShare=shareState[1];
 var shareOpenState=h(false);
 var shareOpen=shareOpenState[0],setShareOpen=shareOpenState[1];
 var toastState=h("");
 var toast=toastState[0],setToast=toastState[1];
 var captureState=h(false);
 var capturing=captureState[0],setCapturing=captureState[1];
 var tickState=h({games:[],live:false,day:"",label:""});
 var tickReadyState=h(false);
 var tickReady=tickReadyState[0],setTickReady=tickReadyState[1];
 var tick=tickState[0],setTick=tickState[1];
 var tickPauseState=h(false);
 var tickPaused=tickPauseState[0],setTickPaused=tickPauseState[1];
 var reduceState=h(function(){return window.matchMedia("(prefers-reduced-motion: reduce)").matches});
 var reduceMotion=reduceState[0],setReduce=reduceState[1];
 var tickRef=r(null);
 var sRef=r(null);
 var loadRef=r(function(){});
 var trustedRef=r(!!boot);
 var rcRef=r(boot?boot.records:null);
 var atRef=r(boot?boot.at:"");

 u(function(){
  var alive=true,timer=null,seq=0;
  function stop(){if(timer){clearInterval(timer);timer=null}}
  function shouldPoll(records,trusted){
   if(Date.now()>REG_SEASON_NIGHT_END)return false;
   if(trusted&&everyTeamDone(records))return false;
   return true;
  }
  function attempt(){
   return fetchTimeout(ESPN_URL+"&_="+Date.now()).then(function(res){
    if(!res.ok)throw new Error("http");
    return res.json();
   }).then(function(j){
    if(!acceptSeason(j))throw new Error("season");
    var p=parseEspn(j);
    if(!p)throw new Error("parse");
    if(trustedRef.current&&totalWins(p)<totalWins(rcRef.current))throw new Error("behind");
    return p;
   });
  }
  function load(opts){
   var my=++seq;
   var manual=opts&&opts.manual;
   if(manual)setSrc(function(s){return {phase:"checking",trusted:s.trusted,at:s.at,error:s.trusted?null:s.error}});
   attempt().catch(function(){return attempt()}).then(function(p){
    if(!alive||my!==seq)return;
    var at=new Date().toISOString();
    writeCache(p,at);
    trustedRef.current=true;
    rcRef.current=p;
    atRef.current=at;
    setRc(p);
    var fin=dataIsFinal(p);
    setSrc({phase:fin?"final":"live",trusted:true,at:at,error:null});
    if(!shouldPoll(p,true))stop();
   },function(err){
    if(!alive||my!==seq)return;
    var trusted=trustedRef.current;
    var fin=trusted&&dataIsFinal(rcRef.current);
    var reason=(err&&(err.message==="behind"||err.message==="season"))?err.message:"refresh";
    var code=!trusted?(reason==="season"?"season":"baseline"):reason;
    if(!trusted){
     var base=baseRecords();
     rcRef.current=base;
     setRc(base);
    }
    setSrc({phase:!trusted?"baseline":(fin?"final":"stale"),trusted:trusted,at:trusted?atRef.current:BASE_DATE,error:code});
    if(!shouldPoll(rcRef.current,trusted))stop();
   });
  }
 loadRef.current=load;
 load();
 if(shouldPoll(rcRef.current,trustedRef.current))timer=setInterval(function(){load()},REFRESH_MS);
 return function(){alive=false;stop()};
 },[]);

 u(function(){
  var mq=window.matchMedia("(prefers-reduced-motion: reduce)");
  function on(){setReduce(mq.matches)}
  if(mq.addEventListener)mq.addEventListener("change",on);
  else if(mq.addListener)mq.addListener(on);
  return function(){if(mq.removeEventListener)mq.removeEventListener("change",on);else if(mq.removeListener)mq.removeListener(on)};
 },[]);

 u(function(){
  var track=tickRef.current;
  if(!track)return;
  function apply(){
   if(reduceMotion){track.style.animation="none";return}
   var distance=track.scrollWidth/2;
   if(distance>0){
    track.style.animationName="tickerScroll";
    track.style.animationDuration=(distance/35)+"s";
    track.style.animationTimingFunction="linear";
    track.style.animationIterationCount="infinite";
   }
  }
  apply();
  var raf=requestAnimationFrame(apply);
  return function(){cancelAnimationFrame(raf)};
 },[tick.games,tick.day,tick.label,reduceMotion]);

 function rec(t){return (rc&&rc[t])||{w:0,l:0,otl:0,gf:0,ga:0,gp:0,stk:"",clinch:"",rw:null,otw:null,sow:null,l10:null}}
 function gp(t){return gamesOf(rec(t))}
 function isElim(t){return String(rec(t).clinch||"").toLowerCase()==="e"}
 function retry(){loadRef.current({manual:true})}
 var board=!!(rc&&(src.trusted||src.error));
 var viewReady=board&&tickReady;

 var mgrs=MNAMES.map(function(n,i){
  var teams=ROSTERS[i],tw=0,g=0,bt="",bw=-1,diff=0;
  teams.forEach(function(x){var v=rec(x);tw+=v.w;g+=gp(x);diff+=v.gf-v.ga;if(v.w>bw){bw=v.w;bt=x}});
  var pace=g>0?Math.round(tw/g*GAMES*8):null;
  return {name:n,teams:teams,tw:tw,gp:g,bt:bt,bw:bw,diff:diff,pace:pace};
 });
 var ranked=[].concat(mgrs).sort(function(a,b){return b.tw-a.tw||b.bw-a.bw});
 var todayGames=tick.day==="today"?tick.games:[];
 var todayWins={};MNAMES.forEach(function(n){todayWins[n]=0});
 todayGames.forEach(function(g){
  if(g.state!=="post")return;
  var aw=Number(g.awayScore),hw=Number(g.homeScore);
  if(!isFinite(aw)||!isFinite(hw)||aw===hw)return;
  var winner=aw>hw?g.away:g.home;
  if(OWNER[winner])todayWins[OWNER[winner]]+=1;
 });
 var prior=mgrs.map(function(m){
  var lost=todayWins[m.name]||0;
  var bw=m.bw;
  if(lost&&todayGames.some(function(g){return g.state==="post"&&((g.away===m.bt&&Number(g.awayScore)>Number(g.homeScore))||(g.home===m.bt&&Number(g.homeScore)>Number(g.awayScore)))}))bw-=1;
  return {name:m.name,tw:m.tw-lost,bw:bw};
 }).sort(function(a,b){return b.tw-a.tw||b.bw-a.bw});
 var priorRank={};prior.forEach(function(m,i){priorRank[m.name]=i+1});
 var DIV_GROUPS={Atlantic:["Bruins","Sabres","Red Wings","Panthers","Canadiens","Senators","Lightning","Maple Leafs"],Metropolitan:["Hurricanes","Blue Jackets","Devils","Islanders","Rangers","Flyers","Penguins","Capitals"],Central:["Mammoth","Blackhawks","Avalanche","Stars","Wild","Predators","Blues","Jets"],Pacific:["Ducks","Flames","Oilers","Kings","Sharks","Kraken","Canucks","Golden Knights"]};
 var CONFS={East:DIV_GROUPS.Atlantic.concat(DIV_GROUPS.Metropolitan),West:DIV_GROUPS.Central.concat(DIV_GROUPS.Pacific)};
 function edgeBadges(groups,label){
  var out={};MNAMES.forEach(function(n){out[n]=[]});
  Object.keys(groups).forEach(function(name){
   var best="",bw=-1,tie=false;
   MNAMES.forEach(function(mgr){
    var w=0;ROSTERS[MNAMES.indexOf(mgr)].forEach(function(t){if(groups[name].indexOf(t)>=0)w+=rec(t).w});
    if(w>bw){bw=w;best=mgr;tie=false}else if(w===bw&&w>0)tie=true;
   });
   if(best&&bw>0&&!tie)out[best].push(label+" · "+name);
  });
  return out;
 }
 var divEdge=edgeBadges(DIV_GROUPS,"Division");
 var confEdge=edgeBadges(CONFS,"Conference");
 var topSingle=[].concat(mgrs).sort(function(a,b){return b.bw-a.bw})[0];
 var paceLead=mgrs.filter(function(m){return m.pace!=null}).sort(function(a,b){return b.pace-a.pace})[0];
 var milestones={};MNAMES.forEach(function(n){milestones[n]=[]});
 mgrs.forEach(function(m){
  [50,100,150].forEach(function(mark){if(m.tw>=mark)milestones[m.name].push(mark+"W")});
  if(topSingle&&m.name===topSingle.name&&m.bw>0)milestones[m.name].push("Top team · "+m.bt);
  if(paceLead&&m.name===paceLead.name)milestones[m.name].push("Pace leader");
  milestones[m.name]=milestones[m.name].concat(divEdge[m.name],confEdge[m.name]);
 });
 var focusGames=focusMgr?tick.games.filter(function(g){return OWNER[g.away]===focusMgr||OWNER[g.home]===focusMgr}):[];
 var rootTitle=tick.day==="next"?"Next Up for "+focusMgr:tick.day==="recent"?"Recent Finals for "+focusMgr:"Today's Games for "+focusMgr;
 var champs=ranked.filter(function(m){return m.tw===ranked[0].tw&&m.bw===ranked[0].bw});
 var topW=ranked[0].tw;
 var totalGP=mgrs.reduce(function(a,m){return a+m.gp},0);
 var progress=Math.min(100,totalGP/(GAMES*32)*100);
 var locked=!!(src.trusted&&rc&&dataIsFinal(rc));
 var calendarFinal=Date.now()>REG_SEASON_NIGHT_END;
 u(function(){
  if(locked||Date.now()>REG_SEASON_NIGHT_END){setTickReady(true);return}
  var alive=true,timer=null,seq=0;
  function stop(){if(timer){clearInterval(timer);timer=null}}
  function arm(live){
   stop();
   if(live&&Date.now()<=REG_SEASON_NIGHT_END)timer=setInterval(run,TICK_MS);
  }
  function run(){
   if(Date.now()>REG_SEASON_NIGHT_END){stop();setTickReady(true);return}
   var my=++seq;
   loadScoreboard(new Date()).then(function(pack){
    if(!alive||my!==seq)return;
    if(pack){setTick(pack);arm(!!pack.live);}
    setTickReady(true);
   }).catch(function(){if(alive)setTickReady(true);});
  }
  run();
  return function(){alive=false;stop()};
 },[locked]);

 var badges={};ranked.forEach(function(m){badges[m.name]=[]});
 var all=[];mgrs.forEach(function(m){m.teams.forEach(function(t){all.push({t:t,m:m.name,v:rec(t)})})});
 var hot=all.filter(function(x){return /^W([3-9]|\d\d)$/.test(x.v.stk)}).sort(function(a,b){return parseInt(b.v.stk.slice(1),10)-parseInt(a.v.stk.slice(1),10)});
 var cold=all.filter(function(x){return /^L([3-9]|\d\d)$/.test(x.v.stk)}).sort(function(a,b){return parseInt(b.v.stk.slice(1),10)-parseInt(a.v.stk.slice(1),10)});
 var best=[].concat(all).sort(function(a,b){return b.v.w-a.v.w})[0];
 if(board&&best&&best.v.w>0)badges[best.m].push({full:"Sniper · "+best.t+" "+best.v.w+"W",short:"Sniper"});
 if(board)ranked.forEach(function(m){var hc=hot.filter(function(x){return x.m===m.name}).length;if(hc>=2)badges[m.name].push({full:"On Fire · "+hc+" hot teams",short:"On Fire"})});
 var mostDiff=[].concat(mgrs).sort(function(a,b){return b.diff-a.diff})[0];
 if(board&&mostDiff&&mostDiff.diff>0)badges[mostDiff.name].push({full:"Goal Machine · +"+mostDiff.diff,short:"+"+mostDiff.diff});

 function howWon(m){
  var rw=0,ot=0,so=0;
  for(var i=0;i<m.teams.length;i++){
   var s=winSplit(rec(m.teams[i]));
   if(!s)return null;
   rw+=s.rw;ot+=s.ot;so+=s.so;
  }
  if(rw+ot+so!==m.tw)return null;
  return {rw:rw,ot:ot,so:so};
 }
 var hows=ranked.map(function(m){return {m:m,s:howWon(m)}});
 var showHow=board&&hows.every(function(x){return x.s});
 function last10(m){
  var w=0,l=0,otl=0;
  for(var i=0;i<m.teams.length;i++){
   var x=rec(m.teams[i]).l10;
   if(!x)return null;
   w+=x.w;l+=x.l;otl+=x.otl;
  }
  var g=w+l+otl;if(!g)return null;
  return {w:w,l:l,otl:otl,g:g,pct:w/g};
 }
 var meters=ranked.map(function(m){return {m:m,l10:last10(m)}});
 var showMeters=board&&meters.every(function(x){return x.l10});
 var tieNote=board&&ranked[1]&&ranked[0].tw===ranked[1].tw?ranked[0].name+" leads the tiebreak: "+ranked[0].bt+" "+ranked[0].bw+" wins, "+ranked[1].bt+" "+ranked[1].bw+".":"";

 function getOwner(t){var o="";mgrs.forEach(function(m){if(m.teams.indexOf(t)>=0)o=m.name});return o}
 function toneOf(pct){if(pct>0.5)return {label:"HOT",color:GR};if(pct<0.5)return {label:"COLD",color:RD};return {label:"EVEN",color:GL}}

 function flash(msg){setToast(msg);setTimeout(function(){setToast("")},2200)}
 function shareLink(){
  var payload={title:"NHL Team League 2026-27",text:"Draft whole NHL teams with friends. Most combined wins takes it. Free to play.",url:"https://nhl.playteamleague.com/"};
  setShareOpen(false);
  if(navigator.share){
   navigator.share(payload).then(function(){flash("Shared")}).catch(function(err){if(err&&err.name==="AbortError")return;copyLink()});
   return;
  }
  copyLink();
 }
 function copyLink(){
  var url="https://nhl.playteamleague.com/";
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(url).then(function(){flash("Link copied")}).catch(function(){flash("Couldn't copy the link")});
   return;
  }
  flash("Couldn't copy the link");
 }
 function share(){
  if(!sRef.current||sharePhase==="working")return;
  setShareOpen(false);
  setShare("working");
  setCapturing(true);
  setTimeout(function(){
   loadHtml2Canvas().then(function(h2c){
    return h2c(sRef.current,{backgroundColor:"#f4f1ea",scale:2,useCORS:true});
   }).then(function(canvas){
    return new Promise(function(resolve,reject){canvas.toBlob(function(blob){blob?resolve(blob):reject(new Error("empty"))},"image/png")});
   }).then(function(blob){
    var file=new File([blob],"nhl-tl-2026-27.png",{type:"image/png"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file],title:"NHL Team League 2026-27 Standings"}).then(function(){flash("Shared")}).catch(function(err){if(!err||err.name!=="AbortError")throw err});
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=file.name;a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href)},1500);
    flash("Image saved");
   }).then(function(){setShare("idle");setCapturing(false)}).catch(function(){setShare("idle");setCapturing(false);flash("Couldn't save the image")});
  },40);
 }

 var badge=src.phase==="checking"&&!src.error?["CHECKING",O]
  :!src.trusted?["SNAPSHOT",GL]
  :src.error?["STALE","#B45309"]
  :(src.phase==="final"||locked)?["FINAL",O]
  :src.phase==="live"?["LIVE",GR]
  :["CHECKING",O];
 var avgGp=Math.round(totalGP/32*10)/10;
 var stripWhen=!src.trusted?BASE_DATE:("Updated "+shortStamp(src.at));
 var dotClass=badge[0]==="LIVE"?"status-dot":badge[0]==="FINAL"?"status-dot final":"status-dot snap";
 var alertCopy=!src.error?null:!src.trusted
  ?{title:"Standings unavailable",body:src.error==="season"
    ?"ESPN sent the wrong season. Showing the "+BASE_DATE+" snapshot."
    :"ESPN didn't respond. Showing the "+BASE_DATE+" snapshot."}
  :src.error==="behind"
  ?{title:"May be out of date",body:"ESPN reported fewer wins, so it was ignored. Last update: "+stamp(src.at)+"."}
  :src.error==="season"
  ?{title:"May be out of date",body:"ESPN sent the wrong season. Last update: "+stamp(src.at)+"."}
  :{title:"May be out of date",body:"ESPN didn't respond. Last update: "+stamp(src.at)+"."};

 var order=["Gainzy","Gallup","Swaggy","Rippe"];
 var rounds=[];
 for(var rd=0;rd<8;rd++){
  var row=[];
  order.forEach(function(m,ci){
   var pickInRd=rd%2===0?ci+1:4-ci;
   row.push({m:m,t:ROSTERS[MNAMES.indexOf(m)][rd],pick:rd*4+pickInRd});
  });
  rounds.push(row);
 }
 function loading(){return html`<div className="loading" role="status"><strong>Loading standings</strong><p>Checking ESPN…</p></div>`}

 var staticTab=tab==="rules"||tab==="history";
 return html`<div>
 ${!tickReady&&!staticTab?html`<div><div className="status" aria-hidden="true"></div><div className="cnt">${loading()}</div></div>`:html`<div>
 ${viewReady?html`<div className="status" data-phase=${src.phase} data-locked=${locked?"1":"0"} data-error=${src.error||""} role="status">
  <div className="status-left"><span className=${dotClass} aria-hidden="true"></span><span>${badge[0]} · ${SEASON}</span></div>
  <div className="status-mid">
   <div className="status-track" role="progressbar" aria-label="Season progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(progress)}><div className="status-fill" style=${{width:progress+"%"}}></div></div>
   <span className="status-pct">${progress.toFixed(1)}%<span className="status-gp"> · ${avgGp} GP</span></span>
  </div>
  <div className="status-right">${stripWhen}</div>
 </div>`:html`<div className="status" aria-hidden="true"></div>`}
 ${tick.games.length?html`<div className=${"ticker-wrap"+(tickPaused?" is-paused":"")} data-ticker="1" data-ticker-day=${tick.day} data-ticker-live=${tick.live?"1":"0"} role="region" aria-label="NHL scores" onPointerDown=${function(e){if(e.pointerType==="touch")setTickPaused(true)}} onPointerUp=${function(e){if(e.pointerType==="touch")setTickPaused(false)}} onPointerCancel=${function(){setTickPaused(false)}} onPointerLeave=${function(e){if(e.pointerType==="touch")setTickPaused(false)}}>
  <div className="ticker-edge left" aria-hidden="true"></div>
  <div className="ticker-track" ref=${tickRef} data-loop=${reduceMotion?"1":"2"}>
   ${(reduceMotion?[0]:[0,1]).map(function(copy){return html`<span className="tick-copy" key=${"copy"+copy}>
    ${tick.label?html`<span className="tick-kicker">${tick.label}</span>`:null}
    ${tick.games.map(function(g){
     var awayOwn=OWNER[g.away]?CREST[OWNER[g.away]]:null;
     var homeOwn=OWNER[g.home]?CREST[OWNER[g.home]]:null;
     var spoken=(g.awayScore!==""?g.away+" "+g.awayScore+" at "+g.home+" "+g.homeScore:g.away+" at "+g.home)+", "+g.label;
     var mine=focusMgr&&(OWNER[g.away]===focusMgr||OWNER[g.home]===focusMgr);
     return html`<span className=${"tick-game"+(focusMgr?(mine?" is-hot":" is-dim"):"")} key=${g.id+"-"+copy} role="group" aria-label=${spoken} data-away=${g.away} data-home=${g.home} data-state=${g.state}>
     <span className=${"tick-side"+(awayOwn?" owned":"")} data-owner=${OWNER[g.away]||""} style=${awayOwn?{"--tick":awayOwn.fill,"--tick-ink":awayOwn.ink}:{}}>
      <span className="tick-mark"><${TeamLogo} name=${g.away} sz=${20} eager=${true} /></span>
      ${g.awayScore!==""?html`<span className="tick-score">${g.awayScore}</span>`:null}
      ${awayOwn?html`<${Crest} name=${OWNER[g.away]} sz=${16} />`:null}
     </span>
     <span className="tick-at">@</span>
     <span className=${"tick-side"+(homeOwn?" owned":"")} data-owner=${OWNER[g.home]||""} style=${homeOwn?{"--tick":homeOwn.fill,"--tick-ink":homeOwn.ink}:{}}>
      <span className="tick-mark"><${TeamLogo} name=${g.home} sz=${20} eager=${true} /></span>
      ${g.homeScore!==""?html`<span className="tick-score">${g.homeScore}</span>`:null}
      ${homeOwn?html`<${Crest} name=${OWNER[g.home]} sz=${16} />`:null}
     </span>
     <span className="tick-when">${g.label}</span>
    </span>`;
    })}
   </span>`})}
  </div>
  <div className="ticker-edge right" aria-hidden="true"></div>
 </div>`:null}
 <div className="cnt">
  <${TabBoundary} tab=${tab}>
  ${viewReady&&alertCopy?html`<div className="alert" role="alert"><div><strong>${alertCopy.title}</strong><p>${alertCopy.body}</p></div><button type="button" className="retry-btn" onClick=${retry}>Retry</button></div>`:null}
  ${viewReady&&locked?html`<div className="champ">
   <div className="eyebrow">2026-27 Season Final</div>
   <div className="who"><${Crest} name=${champs[0].name} sz=${32} />${champLabel(champs)}</div>
   <div className="sub">${champs.length>1?"Co-champions":"League champion"} · ${champs[0].tw} wins</div>
   <div className="sub">${champs.length===1?"Best team "+champs[0].bt+" · "+champs[0].bw+" wins":champs.map(function(m){return m.name+" · "+m.bt+" "+m.bw+"W"}).join(" · ")}</div>
  </div>`:null}

  ${tab==="standings"?(!viewReady?loading():html`<div style=${{animation:"fadeIn .25s"}}>
   <div className="mgr-filter" role="toolbar" aria-label="Filter by manager">
    <button type="button" className=${focusMgr?"":"on"} aria-pressed=${focusMgr?"false":"true"} onClick=${function(){setFocusMgr("")}}>All</button>
    ${MNAMES.map(function(n){return html`<button type="button" key=${n} className=${focusMgr===n?"on":""} aria-pressed=${focusMgr===n?"true":"false"} onClick=${function(){setFocusMgr(n)}}><${Crest} name=${n} sz=${16} />${n}</button>`})}
   </div>
   ${focusMgr?html`<div className="rooting">
    <div className="rooting-h"><span>${rootTitle}</span><button type="button" onClick=${function(){setFocusMgr("")}}>All</button></div>
    ${focusGames.length?focusGames.map(function(g){var opp=OWNER[g.away]===focusMgr?g.home:g.away;var mine=OWNER[g.away]===focusMgr?g.away:g.home;var score=g.state==="pre"?g.label:(g.awayScore+"–"+g.homeScore+" · "+g.label);return html`<div className="root-game" key=${g.id}><span>${mine} vs ${opp}</span><span>${score}</span></div>`}):html`<div className="lbl" style=${{color:GY}}>No games for ${focusMgr} on this slate.</div>`}
   </div>`:null}
   <div className="metric" style=${{marginBottom:10}}>
    <div className="metric-note"><span>Wins set the rank. </span><span>Win % is unofficial.</span></div>
    <button type="button" className=${"metric-btn"+(metric==="wins"?" on":"")} aria-pressed=${metric==="wins"?"true":"false"} onClick=${function(){setMetric("wins")}}>Total wins</button>
    <button type="button" className=${"metric-btn"+(metric==="pct"?" on":"")} aria-pressed=${metric==="pct"?"true":"false"} onClick=${function(){setMetric("pct")}}>Win %</button>
   </div>
   <${Cd} s=${{marginBottom:16}}>
    <div ref=${sRef}>
     <div className="card-h share-wrap">
      <span>STANDINGS · ${SEASON}${metric==="pct"?" · WIN %":""}</span>
      <button type="button" className=${"share-btn"+(capturing?" is-capturing":"")} onClick=${function(){setShareOpen(!shareOpen)}}>SHARE</button>
      ${shareOpen&&!capturing?html`<div className="share-pop" role="dialog" aria-label="Share standings">
       <button type="button" onClick=${shareLink}>Share link</button>
       <button type="button" onClick=${share}>Share standings image</button>
      </div>`:null}
     </div>
     <div style=${{overflowX:"auto"}}>
      <table className="st"><thead><tr style=${{background:LN}}>${["#","MGR","MOVE",metric==="pct"?"WIN %":"WINS","PACE","GB"].map(function(hh){return html`<th key=${hh} style=${{color:hh==="WINS"||hh==="WIN %" ?GR:hh==="PACE"?O:N,textAlign:hh==="MGR"?"left":"center"}}>${hh}</th>`})}</tr></thead>
      <tbody>${ranked.map(function(m,i){var pct=fmtPct(m.tw,m.gp);var mv=(priorRank[m.name]||i+1)-(i+1);var move=mv>0?"▲"+mv:mv<0?"▼"+(-mv):"—";return html`<tr key=${m.name} data-mgr=${m.name} style=${{background:i===0?LO:i%2===0?"#FAFAFA":"#fff",borderTop:"1px solid #F3F4F6"}}>
       <td style=${Object.assign({textAlign:"center",fontWeight:800,fontSize:15,color:i===0?O:N},serif)}>${i+1}${mv?html`<span className=${"rank-move "+(mv>0?"move-up":"move-down")}>${move}</span>`:null}</td>
       <td>
        <div className="mgr-line">
         <div className="mgr-name"><${Crest} name=${m.name} sz=${24} /><div style=${{fontWeight:800,fontSize:14}}>${m.name}${m.name===CHAMPS.reg?html`<span title="Defending champ" style=${{marginLeft:4}}>🏆</span>`:null}</div></div>
        </div>
       </td>
       <td className=${mv>0?"move-up":mv<0?"move-down":""} style=${{textAlign:"center",fontSize:13,fontWeight:800}}>${move}</td>
       <td className="wins" data-wins=${m.tw} data-pct=${pct} style=${Object.assign({textAlign:"center",fontWeight:900,fontSize:18},serif)}>${metric==="pct"?pct:m.tw}${todayWins[m.name]?html`<span className="win-delta">+${todayWins[m.name]}</span>`:null}</td>
       <td className="pace" style=${{textAlign:"center",fontSize:13,fontWeight:800,color:O}}>${m.pace==null?"—":m.pace}</td>
       <td className="gb" style=${{textAlign:"center",fontSize:13,color:i===0?GY:RD,fontWeight:800}}>${i===0?"-":topW-m.tw}</td>
      </tr>`})}</tbody></table>
     </div>
     <div className=${"share-stamp"+(capturing?" on":"")}>nhl.playteamleague.com</div>
    </div>
   </${Cd}>
   <${Cd} s=${{marginBottom:16}}><${Hd}>MILESTONE BADGES</${Hd}>
    ${ranked.map(function(m){return html`<div className="mile-row" key=${m.name}><${Crest} name=${m.name} sz=${20} /><div><div style=${{fontWeight:800,fontSize:13,marginBottom:4}}>${m.name}</div><div className="mile-badges">${milestones[m.name].length?milestones[m.name].map(function(b){return html`<span className="badge" key=${b}>${b}</span>`}):html`<span className="lbl" style=${{color:GY}}>No milestones yet.</span>`}</div></div></div>`})}
   </${Cd}>
   ${tieNote?html`<p className="tiebreak">${tieNote}</p>`:null}
   ${showHow?html`<${Cd} s=${{marginBottom:16}}><${Hd} r="ESPN">HOW YOU WON IT</${Hd}><div style=${{padding:"8px 16px 14px"}}>
    ${hows.map(function(x){return html`<div className="how-line" key=${x.m.name} data-mgr=${x.m.name}><span style=${{fontWeight:800,display:"inline-flex",alignItems:"center",gap:6}}><${Crest} name=${x.m.name} sz=${20} />${x.m.name}</span><span>${x.s.rw} regulation · ${x.s.ot} overtime · ${x.s.so} shootout</span></div>`})}
    <p className="how-note">ESPN splits regulation, overtime, and shootout wins. Standings still use total wins.</p>
   </div></${Cd}>`:null}
   ${showMeters?html`<${Cd} s=${{marginBottom:16}}><${Hd} r="ESPN LAST 10">HOT / COLD</${Hd}><div style=${{padding:"4px 16px 12px"}}>
    ${meters.map(function(x){var tone=toneOf(x.l10.pct);return html`<div className="meter" key=${x.m.name} data-mgr=${x.m.name} data-l10=${x.l10.w+"-"+x.l10.l+"-"+x.l10.otl} data-tone=${tone.label}>
     <div className="meter-top"><${Crest} name=${x.m.name} sz=${20} /><span>${x.m.name}</span><span className="rec">${x.l10.w}-${x.l10.l}-${x.l10.otl}</span><span className="tone" style=${{color:tone.color}}>${tone.label}</span></div>
     <div className="meter-track"><div className="meter-fill" style=${{width:(x.l10.pct*100)+"%",background:tone.color}}></div><div className="meter-mid"></div></div>
    </div>`})}
    <p className="how-note">Last 10 games, combined. Not part of the standings.</p>
   </div></${Cd}>`:null}
   <div className="two" style=${{marginBottom:16}}>
    <${Cd}><${Hd} r="W3+">🔥 HOT STREAKS</${Hd}><div style=${{padding:"8px 14px"}}>${hot.length===0?html`<div className="lbl" style=${{color:GY,padding:6}}>No 3-win streaks.</div>`:hot.slice(0,6).map(function(x){return html`<div key=${x.t} style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"6px 0",borderBottom:"1px solid #F3F4F6",fontSize:13}}><${Tm} name=${x.t} elim=${isElim(x.t)} /><span style=${{display:"flex",gap:6,alignItems:"center"}}><span style=${{color:O}}>${x.m}</span><${Stk} v=${x.v.stk} /></span></div>`})}</div></${Cd}>
    <${Cd}><${Hd} r="L3+">🧊 ICE COLD</${Hd}><div style=${{padding:"8px 14px"}}>${cold.length===0?html`<div className="lbl" style=${{color:GY,padding:6}}>No 3-loss streaks.</div>`:cold.slice(0,6).map(function(x){return html`<div key=${x.t} style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"6px 0",borderBottom:"1px solid #F3F4F6",fontSize:13}}><${Tm} name=${x.t} elim=${isElim(x.t)} /><span style=${{display:"flex",gap:6,alignItems:"center"}}><span style=${{color:O}}>${x.m}</span><${Stk} v=${x.v.stk} /></span></div>`})}</div></${Cd}>
   </div>
   <${Cd} s=${{marginBottom:16}}><${Hd} r="CUP">TOP TEAM PER MANAGER</${Hd}><div style=${{padding:"12px 16px"}}>
    <div className="lbl" style=${{color:GY,marginBottom:10}}>Top team by wins:</div>
    ${ranked.map(function(m){var top=[].concat(m.teams).sort(function(a,b){return rec(b).w-rec(a).w||gp(a)-gp(b)})[0];var v=rec(top);return html`<div key=${m.name} style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"7px 0",borderBottom:"1px solid #F3F4F6",fontSize:13}}><span style=${{fontWeight:800,display:"inline-flex",alignItems:"center",gap:6,minWidth:90}}><${Crest} name=${m.name} sz=${18} />${m.name}</span><${Tm} name=${top} elim=${isElim(top)} /><span style=${Object.assign({fontWeight:900,fontSize:16},serif)}>${v.w} <span style=${{fontSize:12,color:GY,fontFamily:"inherit"}}>WINS</span></span></div>`})}
   </div></${Cd}>
  </div>`):null}

  ${tab==="rosters"?(!viewReady?loading():html`<div className="rosters" style=${{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:12,animation:"fadeIn .25s"}}>
   ${ranked.map(function(m,mi){var srt=[].concat(m.teams).sort(function(a,b){return rec(b).w-rec(a).w});return html`<${Cd} key=${m.name}>
    <div style=${{background:mi===0?O:N,padding:"10px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
     <span style=${{color:"#fff",fontWeight:800,fontSize:14,display:"inline-flex",alignItems:"center",gap:8}}><${Crest} name=${m.name} sz=${24} />${m.name} <span style=${{fontSize:12,opacity:.75}}>· Pick ${PICK[m.name]}</span></span>
     <span style=${Object.assign({color:"#fff",fontWeight:900,fontSize:18},serif)}>${m.tw}</span>
    </div>
    <table style=${{width:"100%"}}><thead><tr style=${{background:LN}}>${["TEAM","WINS","W-L-OTL","STK"].map(function(x){return html`<th key=${x} style=${{padding:"8px",fontSize:12,fontWeight:800,textAlign:x==="TEAM"?"left":"center"}}>${x}</th>`})}</tr></thead>
    <tbody>${srt.map(function(t){var v=rec(t);return html`<tr key=${t} data-team=${t} style=${{borderTop:"1px solid #F3F4F6"}}>
     <td style=${{padding:"8px",fontSize:13}}><${Tm} name=${t} elim=${isElim(t)} /></td>
     <td style=${Object.assign({padding:"8px",fontSize:16,textAlign:"center",fontWeight:900},serif)}>${v.w}</td>
     <td style=${{padding:"8px",fontSize:12,textAlign:"center",color:GY}}>${v.w}-${v.l}-${v.otl}</td>
     <td style=${{padding:"8px",textAlign:"center"}}><${Stk} v=${v.stk} /></td>
    </tr>`})}</tbody></table>
   </${Cd}>`})}
  </div>`):null}

  ${tab==="draft"?(!viewReady?loading():html`<div style=${{animation:"fadeIn .25s"}}><${Cd}>
   <${Hd} r="LOCKED · SNAKE · 8 RDS">${SEASON} DRAFT</${Hd}>
   <div className="draft-scroll" style=${{overflowX:"auto"}}><table className="dt" style=${{width:"100%",minWidth:640}}><thead><tr style=${{background:LN}}>
    <th style=${{padding:"8px",fontSize:12,width:40}}>RD</th>
    ${order.map(function(m){return html`<th key=${m} style=${{padding:"8px",fontSize:12,fontWeight:800,textAlign:"left"}}><span style=${{display:"inline-flex",alignItems:"center",gap:6}}><${Crest} name=${m} sz=${20} />${m}</span> <span style=${{color:GY}}>#${PICK[m]}</span></th>`})}
   </tr></thead><tbody>
    ${rounds.map(function(row,ri){return html`<tr key=${ri} style=${{borderTop:"1px solid #F3F4F6",background:ri%2?"#FAFAFA":"#fff"}}>
     <td style=${{padding:"8px",textAlign:"center",fontWeight:800,fontSize:13,color:O}}>${ri+1}${ri%2===0?"→":"←"}</td>
     ${row.map(function(c){var v=rec(c.t);return html`<td key=${c.m} data-mgr=${c.m} style=${{padding:"8px",fontSize:13}}><div style=${{display:"flex",alignItems:"center",justifyContent:"space-between",gap:4}}><span><span style=${{fontSize:12,color:GY,marginRight:4}}>${c.pick}</span><${Tm} name=${c.t} sz=${14} elim=${isElim(c.t)} /></span><span style=${{fontSize:12,color:GY,fontWeight:800}}>${v.w}W ${v.stk||""}</span></div></td>`})}
    </tr>`})}</tbody></table></div>
   <div className="draft-cards">
    ${rounds.map(function(row,ri){return html`<section className="draft-round" key=${"c"+ri}>
     <h2>ROUND ${ri+1} ${ri%2===0?"→":"←"}</h2>
     <div className="draft-grid">
      ${row.map(function(c){var v=rec(c.t);return html`<div className="draft-pick" key=${c.m} data-mgr=${c.m}>
       <div className="meta"><span style=${{display:"inline-flex",alignItems:"center",gap:4}}><${Crest} name=${c.m} sz=${18} />${c.m}</span><span>#${c.pick}</span></div>
       <div style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:6}}>
        <${Tm} name=${c.t} sz=${16} elim=${isElim(c.t)} />
        <span style=${{fontWeight:800,color:GY,fontSize:12}}>${v.w}W</span>
       </div>
      </div>`})}
     </div>
    </section>`})}
   </div>
  </${Cd}></div>`):null}

  ${tab==="nhl"?(!viewReady?loading():html`<div style=${{animation:"fadeIn .25s"}}>
   <div className="divs" style=${{display:"grid",gridTemplateColumns:"repeat(2, minmax(0, 1fr))",gap:12}}>
    ${DIVS.map(function(d){var srt=[].concat(d.teams).sort(function(a,b){return rec(b).w-rec(a).w||gp(a)-gp(b)});return html`<${Cd} key=${d.name}>
     <${Hd} r=${d.conf.toUpperCase()}>${d.name.toUpperCase()}</${Hd}>
     <div className="nhl-d"><table style=${{width:"100%"}}><thead><tr style=${{background:LN}}>${["TEAM","MGR","GP","W","L","OTL","DIFF","STK"].map(function(x){return html`<th key=${x} style=${{padding:"6px",fontSize:12,fontWeight:800,textAlign:x==="TEAM"||x==="MGR"?"left":"center"}}>${x}</th>`})}</tr></thead>
     <tbody>${srt.map(function(t,i){var v=rec(t),df=v.gf-v.ga;return html`<tr key=${t} data-team=${t} style=${{borderTop:i===3?"2px dashed #CBD5E1":"1px solid #F3F4F6"}}>
      <td style=${{padding:"6px",fontSize:13}}><${Tm} name=${t} sz=${14} elim=${isElim(t)} /></td>
      <td style=${{padding:"6px",fontSize:12,color:O,fontWeight:800}}>${getOwner(t)}</td>
      <td className="gp" style=${{padding:"6px",fontSize:12,textAlign:"center"}}>${gp(t)}</td>
      <td style=${{padding:"6px",fontSize:12,textAlign:"center",fontWeight:800}}>${v.w}</td>
      <td style=${{padding:"6px",fontSize:12,textAlign:"center"}}>${v.l}</td>
      <td style=${{padding:"6px",fontSize:12,textAlign:"center"}}>${v.otl}</td>
      <td style=${{padding:"6px",fontSize:12,textAlign:"center",color:df>=0?GR:RD}}>${df>0?"+":""}${df}</td>
      <td style=${{padding:"6px",textAlign:"center"}}><${Stk} v=${v.stk} /></td>
     </tr>`})}</tbody></table></div>
     <div className="nhl-m">${srt.map(function(t,i){var v=rec(t),df=v.gf-v.ga;return html`<div key=${t} className="nhl-row" data-team=${t} style=${{borderTop:i===3?"2px dashed #CBD5E1":"1px solid #F3F4F6"}}>
      <div style=${{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center"}}><${Tm} name=${t} sz=${16} elim=${isElim(t)} /><${Stk} v=${v.stk} /></div>
      <div className="lbl" style=${{display:"flex",justifyContent:"space-between",marginTop:4,fontWeight:800}}>
       <span style=${{color:O}}>${getOwner(t)}</span><span>GP ${gp(t)}</span><span>${v.w}-${v.l}-${v.otl}</span><span style=${{color:df>=0?GR:RD}}>${df>0?"+":""}${df}</span>
      </div>
     </div>`})}</div>
    </${Cd}>`})}
   </div>
   <div className="lbl" style=${{color:GY,marginTop:8}}>Sorted by wins. Dashed line marks the top 3. Streaks from ESPN.</div>
  </div>`):null}

  ${tab==="history"?html`<div style=${{animation:"fadeIn .25s"}}>
   <div className="prizes">
    <div className="pot" style=${{background:LO,borderColor:"#BFDBFE"}}><div className="pot-kicker" style=${{color:O}}>2025-26 CHAMP</div><div className="pot-val">🏆 Rippe</div><div className="pot-sub">369 wins · by 38</div></div>
    <div className="pot" style=${{background:"#FFFBEB",borderColor:"#FDE68A"}}><div className="pot-kicker" style=${{color:"#B45309"}}>2026 CUP</div><div className="pot-val">🥤 Swaggy</div><div className="pot-sub" style=${{display:"flex",alignItems:"center",gap:4,flexWrap:"wrap"}}><${Tm} name="Hurricanes" sz=${14} /> def. Golden Knights 4-2</div></div>
   </div>
   <${Cd} s=${{marginBottom:16}}><${Hd} r="FINAL">2025-26 FINAL STANDINGS</${Hd}>
    ${HIST.mgrs.map(function(m,i){return html`<div key=${m.name} style=${{padding:"12px 16px",borderTop:i?"1px solid #F3F4F6":"none",background:i===0?LO:"#fff"}}>
     <div style=${{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6,gap:8}}>
      <span style=${Object.assign({fontWeight:900,fontSize:16},serif)}>${i+1}. ${m.name}</span>
      <span style=${Object.assign({fontWeight:900,fontSize:18,color:i===0?O:N},serif)}>${m.tw} <span style=${{fontSize:12,color:GY,fontFamily:"inherit"}}>${i===0?"":"(-"+(HIST.mgrs[0].tw-m.tw)+")"}</span></span>
     </div>
     <div style=${{display:"flex",flexWrap:"wrap",gap:"4px 12px"}}>${m.teams.map(function(t){return html`<span key=${t[0]} style=${{fontSize:12}}><${Tm} name=${t[0]} sz=${12} /> <b>${t[1]}</b></span>`})}</div>
    </div>`})}
   </${Cd}>
  </div>`:null}

  ${tab==="rules"?html`<div style=${{animation:"fadeIn .25s"}}><${Cd} s=${{marginBottom:16}}><${Hd}>RULES</${Hd}><div style=${{padding:"16px"}}>
   <div style=${Object.assign({fontSize:16,fontWeight:900,marginBottom:12},serif)}>WINS DECIDE IT</div>
   ${[["THE GAME","4 managers, 8 NHL teams each. Most regular-season wins takes the league."],["DRAFT","Snake, 8 rounds, all 32 teams. Order: Gainzy, Gallup, Swaggy, Rippe."],["SCORING","Regulation, overtime, and shootout wins count as 1. Losses count as 0."],["TIEBREAKER","Tied on wins, the best single team wins it."],["CUP","Each manager drafts one team to win the Stanley Cup."]].map(function(x){return html`<div key=${x[0]} style=${{marginBottom:12}}><div style=${{fontSize:12,fontWeight:800,color:O,letterSpacing:".06em"}}>${x[0]}</div><div style=${{fontSize:14,lineHeight:1.5}}>${x[1]}</div></div>`})}
  </div></${Cd}></div>`:null}
  </${TabBoundary}>
 </div>
 ${viewReady||staticTab?html`<div className="footer">Team League · playteamleague.com · Live via ESPN</div>`:null}
 ${toast?html`<div className="toast" role="status">${toast}</div>`:null}
 </div>`}
</div>`;
}
if(!window.htm||!window.React||!window.ReactDOM){
 document.getElementById("root").textContent="This page couldn't load. Refresh to try again.";
}else{
 ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
}
