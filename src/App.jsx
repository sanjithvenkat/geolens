import { useState, useEffect, useRef, useCallback } from "react";

/* ═══════════════════════════════════════════
   CSS-in-JS global styles injected once
═══════════════════════════════════════════ */
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
:root {
  --void:#04080f; --deep:#070d1a; --base:#091020; --surf:#0c1525;
  --elev:#101c2e; --high:#152234; --glass:rgba(9,16,32,0.72);
  --edge:rgba(255,255,255,0.07); --edge2:rgba(255,255,255,0.12); --edge3:rgba(255,255,255,0.22);
  --ink:#edf2fb; --ink2:#a8c0d8; --ink3:#6080a0; --ink4:#364e65;
  --blue:#6aabff; --blue2:#3b7de8;
  --risk-low:#4ade80; --risk-med:#fbbf24; --risk-high:#f87171; --risk-crit:#ef4444;
  --up:#4ade80; --down:#f87171; --flat:#6080a0;
  --sans:'Inter',system-ui,sans-serif; --mono:'DM Mono','Courier New',monospace;
  --r-sm:6px; --r-md:10px; --r-lg:14px;
}
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box;}
html,body,#root{height:100%;overflow:hidden;background:#03070f;color:var(--ink);font-family:var(--sans);font-size:14px;font-weight:300;-webkit-font-smoothing:antialiased;}
::-webkit-scrollbar{width:3px;}
::-webkit-scrollbar-thumb{background:var(--high);border-radius:4px;}
@keyframes livepip{0%,100%{opacity:1}50%{opacity:.3}}
@keyframes fade-up{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes ticker-scroll{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
@keyframes splash-load{0%{width:0}100%{width:100%}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
`;

/* ═══════════════════════════════════════════
   DATA & CONSTANTS
═══════════════════════════════════════════ */
const GNEWS_KEY = 'ebff2f096cf2aba5e6f2308e0fdb84c7';
const REFRESH_MS = 20000;
const GNEWS_URL = `https://gnews.io/api/v4/search?q=war+OR+conflict+OR+military+OR+sanctions+OR+geopolitics&lang=en&max=20&sortby=publishedAt&apikey=${GNEWS_KEY}`;

const MARKET_BASE = [
  {id:'brent', name:'Brent Crude', val:88.42},
  {id:'wti',   name:'WTI Oil',    val:84.15},
  {id:'gold',  name:'Gold',       val:2318.50},
  {id:'vix',   name:'VIX',       val:18.42},
  {id:'dxy',   name:'DXY',       val:104.38},
  {id:'natgas',name:'Nat Gas',    val:2.14},
  {id:'copper',name:'Copper',     val:4.62},
  {id:'sp500', name:'S&P 500',   val:5187.70},
];

const COUNTRIES = {
  'United States':{ iso:'USA', lat:38, lon:-97, kw:['united states','u.s.','usa ','pentagon','white house','washington d.c','american forces','us military','cia','congress','biden','trump','harris'] },
  'Russia':{ iso:'RUS', lat:61, lon:105, kw:['russia ','russian ','moscow','kremlin','putin','wagner group','russian army','russian forces','russian troops'] },
  'China':{ iso:'CHN', lat:35, lon:105, kw:['china ','chinese ','beijing','xi jinping','pla ','peoples liberation','south china sea','taiwan strait'] },
  'Ukraine':{ iso:'UKR', lat:49, lon:31, kw:['ukraine','ukrainian','kyiv','zelensky','donbas','kharkiv','kherson','zaporizhzhia','mariupol'] },
  'Israel':{ iso:'ISR', lat:31.5, lon:35, kw:['israel ','israeli ','idf ','netanyahu','tel aviv'] },
  'Gaza':{ iso:'PSE', lat:31.4, lon:34.4, kw:['gaza','hamas','rafah','khan yunis','gaza strip','palestinian territory'] },
  'Lebanon':{ iso:'LBN', lat:33.9, lon:35.9, kw:['lebanon','lebanese','hezbollah','beirut'] },
  'Iran':{ iso:'IRN', lat:32, lon:53, kw:['iran ','iranian ','tehran','irgc','khamenei','iran nuclear'] },
  'North Korea':{ iso:'PRK', lat:40, lon:127, kw:['north korea','pyongyang','kim jong','dprk','north korean missile'] },
  'India':{ iso:'IND', lat:20, lon:77, kw:['india ','indian ','new delhi','modi ','kashmir'] },
  'Pakistan':{ iso:'PAK', lat:30, lon:70, kw:['pakistan','pakistani','islamabad'] },
  'Saudi Arabia':{ iso:'SAU', lat:24, lon:45, kw:['saudi arabia','riyadh','mbs ','saudi forces','aramco'] },
  'Taiwan':{ iso:'TWN', lat:23.5, lon:121, kw:['taiwan','taipei','taiwanese'] },
  'United Kingdom':{ iso:'GBR', lat:54, lon:-2, kw:['britain','british ','london','sunak','uk military','royal navy','royal air force'] },
  'France':{ iso:'FRA', lat:46, lon:2, kw:['france ','french ','paris','macron','french forces','french troops','french military'] },
  'Germany':{ iso:'DEU', lat:51, lon:10, kw:['germany','german ','berlin','scholz','bundeswehr'] },
  'Japan':{ iso:'JPN', lat:36, lon:138, kw:['japan ','japanese ','tokyo','jsdf','hokkaid'] },
  'South Korea':{ iso:'KOR', lat:36, lon:128, kw:['south korea','seoul','korean military','south korean'] },
  'Turkey':{ iso:'TUR', lat:39, lon:35, kw:['turkey','turkish ','ankara','erdogan'] },
  'Brazil':{ iso:'BRA', lat:-10, lon:-55, kw:['brazil','brazilian','brasília','lula','amazon'] },
  'Ethiopia':{ iso:'ETH', lat:9, lon:40, kw:['ethiopia','ethiopian','addis ababa','tigray'] },
  'Syria':{ iso:'SYR', lat:35, lon:38, kw:['syria ','syrian ','damascus','aleppo'] },
  'Yemen':{ iso:'YEM', lat:15, lon:48, kw:['yemen ','yemeni','sanaa','houthi'] },
  'Sudan':{ iso:'SDN', lat:15, lon:30, kw:['sudan ','sudanese','khartoum','rsf '] },
  'Afghanistan':{ iso:'AFG', lat:33, lon:65, kw:['afghanistan','afghan ','kabul','taliban'] },
  'Myanmar':{ iso:'MMR', lat:17, lon:96, kw:['myanmar','burma ','yangon','junta '] },
  'Libya':{ iso:'LBY', lat:27, lon:17, kw:['libya ','libyan ','tripoli'] },
  'Somalia':{ iso:'SOM', lat:6, lon:46, kw:['somalia','somali ','mogadishu','al-shabaab'] },
  'Mali':{ iso:'MLI', lat:17, lon:-4, kw:['mali ','malian','bamako','sahel'] },
  'Nigeria':{ iso:'NGA', lat:9, lon:8, kw:['nigeria','nigerian','abuja','boko haram'] },
  'Philippines':{ iso:'PHL', lat:13, lon:122, kw:['philippines','philippine','manila','marcos'] },
  'Poland':{ iso:'POL', lat:52, lon:20, kw:['poland ','polish ','warsaw'] },
  'Venezuela':{ iso:'VEN', lat:8, lon:-66, kw:['venezuela','venezuelan','caracas','maduro'] },
  'Mexico':{ iso:'MEX', lat:24, lon:-102, kw:['mexico ','mexican ','cartel'] },
  'Indonesia':{ iso:'IDN', lat:-5, lon:120, kw:['indonesia','indonesian','jakarta'] },
  'Egypt':{ iso:'EGY', lat:26, lon:30, kw:['egypt ','egyptian ','cairo','sisi '] },
  'Kazakhstan':{ iso:'KAZ', lat:48, lon:68, kw:['kazakhstan','kazakh','astana'] },
  'Azerbaijan':{ iso:'AZE', lat:40, lon:47, kw:['azerbaijan','azerbaijani','baku','nagorno'] },
  'Serbia':{ iso:'SRB', lat:44, lon:21, kw:['serbia ','serbian ','belgrade','vucic'] },
  'Cuba':{ iso:'CUB', lat:22, lon:-80, kw:['cuba ','cuban ','havana'] },
};
const ISO2NAME = {};
Object.entries(COUNTRIES).forEach(([n,d]) => ISO2NAME[d.iso]=n);

const NUM2ISO = {4:'AFG',8:'ALB',12:'DZA',24:'AGO',32:'ARG',36:'AUS',40:'AUT',50:'BGD',56:'BEL',64:'BTN',68:'BOL',76:'BRA',100:'BGR',116:'KHM',120:'CMR',124:'CAN',144:'LKA',152:'CHL',156:'CHN',168:'COL',178:'COG',191:'HRV',192:'CUB',203:'CZE',208:'DNK',218:'ECU',818:'EGY',231:'ETH',246:'FIN',250:'FRA',276:'DEU',288:'GHA',300:'GRC',320:'GTM',332:'HTI',340:'HND',348:'HUN',356:'IND',360:'IDN',364:'IRN',368:'IRQ',372:'IRL',376:'ISR',380:'ITA',392:'JPN',400:'JOR',398:'KAZ',404:'KEN',408:'PRK',410:'KOR',422:'LBN',434:'LBY',504:'MAR',484:'MEX',508:'MOZ',524:'NPL',528:'NLD',566:'NGA',578:'NOR',586:'PAK',600:'PRY',604:'PER',608:'PHL',616:'POL',620:'PRT',642:'ROU',643:'RUS',682:'SAU',686:'SEN',706:'SOM',710:'ZAF',724:'ESP',729:'SDN',752:'SWE',756:'CHE',760:'SYR',158:'TWN',764:'THA',792:'TUR',800:'UGA',804:'UKR',826:'GBR',840:'USA',858:'URY',862:'VEN',704:'VNM',887:'YEM',716:'ZWE',275:'PSE',688:'SRB',51:'ARM',31:'AZE',466:'MLI',204:'BEN',854:'BFA',788:'TUN'};

const NEG_KW = ['war','attack','conflict','crisis','sanction','tension','threat','strike','killed','death','terror','escalation','blockade','siege','massacre','collapse','casualties','airstrike','offensive','missile','bomb','explosion','coup','invasion','occupation'];
const CON_KW = ['nuclear','chemical','weapons','combat','battle','drone strike','warhead','ballistic','frontline','insurgency','civil war'];
const POS_KW = ['deal','agreement','peace','ceasefire','cooperation','summit','alliance','treaty','accord','dialogue','truce','released','humanitarian aid'];
const CLUSTER_DEFS = [
  {theme:'Military Conflict', kw:['war','attack','airstrike','troops','combat','battle','bomb','missile','offensive','artillery','frontline']},
  {theme:'Diplomatic Tensions', kw:['sanction','expelled','condemned','dispute','confrontation','embargo','threat']},
  {theme:'Political Instability', kw:['coup','unrest','protest','election','resign','instability','junta']},
  {theme:'Economic Pressure', kw:['economy','trade','inflation','recession','tariff','sanctions']},
  {theme:'Humanitarian Crisis', kw:['refugee','displaced','famine','civilian','humanitarian','casualties']},
  {theme:'Energy & Resources', kw:['oil','gas','energy','pipeline','opec']},
  {theme:'Nuclear Activity', kw:['nuclear','warhead','ballistic','enrichment','icbm','missile test']},
  {theme:'Cyber & Intelligence', kw:['cyber','hack','espionage','surveillance','intelligence operation']},
];

const BOOT_MSGS = ['Initializing…','Connecting intelligence feed…','Loading globe geometry…','Mapping geopolitical data…','Computing GTI scores…','Building country relationships…','Ready.'];

/* ═══════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════ */
function scoreText(t) {
  const s = t.toLowerCase(); let neg=0, con=0, pos=0;
  NEG_KW.forEach(k=>{if(s.includes(k))neg++;});
  CON_KW.forEach(k=>{if(s.includes(k))con++;});
  POS_KW.forEach(k=>{if(s.includes(k))pos++;});
  return {neg, con, pos, contrib: neg*2+con*3-pos};
}
function detectCountries(text) {
  const t = text.toLowerCase();
  return Object.entries(COUNTRIES).filter(([,d])=>d.kw.some(k=>t.includes(k))).map(([n])=>n);
}
function getSentiment(text) {
  const sc = scoreText(text);
  if(sc.con>0||sc.neg>2) return 'conflict';
  if(sc.pos>0&&sc.neg===0) return 'cooperation';
  return 'neutral';
}
function getClusters(articles) {
  return CLUSTER_DEFS.map(def=>({
    ...def,
    count: articles.filter(a=>{const t=((a.title||'')+(a.description||'')).toLowerCase();return def.kw.some(k=>t.includes(k));}).length
  })).filter(c=>c.count>0).sort((a,b)=>b.count-a.count).slice(0,4);
}
function getDrivers(articles) {
  const all = articles.map(a=>((a.title||'')+(a.description||'')).toLowerCase()).join(' ');
  const out = [];
  if(CON_KW.some(k=>all.includes(k))) out.push('Active military operations reported');
  if(['sanction','embargo','tariff'].some(k=>all.includes(k))) out.push('Economic sanctions & trade tensions');
  if(['coup','unrest','protest','election'].some(k=>all.includes(k))) out.push('Political instability indicators present');
  if(['refugee','displaced','famine','humanitarian'].some(k=>all.includes(k))) out.push('Humanitarian situation deteriorating');
  if(['oil','gas','energy','pipeline'].some(k=>all.includes(k))) out.push('Energy supply disruptions');
  if(['nuclear','ballistic','warhead'].some(k=>all.includes(k))) out.push('WMD-related activity detected');
  if(!out.length) out.push('Routine monitoring — no escalation');
  return out.slice(0,4);
}
function buildSummary(name, risk, clusters, n) {
  const th = (clusters[0]?.theme||'geopolitical activity').toLowerCase();
  const cap = s => s.charAt(0).toUpperCase()+s.slice(1);
  return ({
    CRITICAL:`${name} faces critical escalation. ${cap(th)} dominates across ${n} active intelligence reports.`,
    HIGH:`Elevated tensions in ${name}. ${cap(th)} is driving ${n} developing situations closely watched.`,
    MEDIUM:`${name} shows moderate geopolitical activity. ${cap(th)} is the key theme across ${n} tracked events.`,
    LOW:`${name} remains relatively stable with ${n} events monitored. ${cap(th)} is a background concern.`
  })[risk] || `${n} events tracked in ${name}.`;
}
function computeAll(articles) {
  const buckets = {}; Object.keys(COUNTRIES).forEach(c=>{buckets[c]={articles:[],score:0};});
  const relMap = {};
  articles.forEach(a => {
    const text = (a.title||'')+' '+(a.description||'');
    const found = detectCountries(text); const sc = scoreText(text); const sent = getSentiment(text);
    found.forEach(c=>{if(!buckets[c])return;buckets[c].articles.push({...a,...sc});buckets[c].score+=sc.contrib;});
    if(found.length>=2) {
      for(let i=0;i<found.length;i++) for(let j=i+1;j<found.length;j++) {
        const key=[found[i],found[j]].sort().join('||');
        if(!relMap[key]) relMap[key]={from:found[i],to:found[j],sentiment:sent,count:0,articles:[]};
        relMap[key].count++; relMap[key].articles.push(a);
        if(sent==='conflict') relMap[key].sentiment='conflict';
        else if(sent==='cooperation'&&relMap[key].sentiment==='neutral') relMap[key].sentiment='cooperation';
      }
    }
  });
  const out = {};
  Object.entries(buckets).forEach(([name,b]) => {
    const base = b.articles.length ? b.score*3.5+20 : 6+Math.random()*16;
    const gti = Math.round(Math.min(100,Math.max(0,base+(Math.random()-0.5)*5)));
    const risk = gti>=75?'CRITICAL':gti>=55?'HIGH':gti>=30?'MEDIUM':'LOW';
    const cl = getClusters(b.articles); const dr = getDrivers(b.articles);
    const sum = buildSummary(name, risk, cl, b.articles.length);
    out[name] = {gti, risk, articles:b.articles.slice(0,8), clusters:cl, drivers:dr, summary:sum, relations:[]};
  });
  const rels = Object.values(relMap).sort((a,b)=>b.count-a.count);
  rels.forEach(r=>{if(out[r.from])out[r.from].relations.push(r);if(out[r.to])out[r.to].relations.push(r);});
  return {countries: out, relations: rels};
}

function gtiHex(g) { return g>=75?'#7f1d1d':g>=55?'#b91c1c':g>=30?'#b45309':'#166534'; }
function gtiCss(g) { return g>=75?'#f87171':g>=55?'#ef4444':g>=30?'#fbbf24':'#4ade80'; }
function badgeClass(r) { return {CRITICAL:'rb-crit',HIGH:'rb-high',MEDIUM:'rb-med',LOW:'rb-low'}[r]||'rb-med'; }
function sentHex(s) { return s==='conflict'?'#ef4444':s==='cooperation'?'#4ade80':'#fbbf24'; }
function hexRgba(hex, a) {
  const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${a})`;
}
function timeAgo(iso) {
  if(!iso) return '';
  const m = Math.floor((Date.now()-new Date(iso).getTime())/60000);
  if(m<1) return 'just now'; if(m<60) return `${m}m ago`; return `${Math.floor(m/60)}h ago`;
}
function featureISO(f) {
  const p = f.properties||{};
  if(p.ISO_A3&&p.ISO_A3!=='-99') return p.ISO_A3;
  if(p.iso_a3&&p.iso_a3!=='-99') return p.iso_a3;
  if(p.ADM0_A3&&p.ADM0_A3!=='-99') return p.ADM0_A3;
  if(f.id!=null) return NUM2ISO[+f.id]||null;
  return null;
}
function computeImpactSignals(gti) {
  return [
    {asset:'Oil (Brent)', signal:gti>=55?'bearish':'bullish', reason:gti>=70?'Supply disruption risk elevated':'Geopolitical pressure on supply chains'},
    {asset:'Gold', signal:gti>=35?'bullish':'neutral', reason:gti>=55?'Safe-haven demand rising':'Uncertainty drives safe-haven flows'},
    {asset:'VIX', signal:gti>=45?'bearish':'neutral', reason:gti>=65?'Volatility spike likely':'Elevated geopolitical risk increases vol'},
    {asset:'S&P 500', signal:gti>=75?'bearish':gti>=35?'neutral':'bullish', reason:gti>=75?'Risk-off sentiment dominant':'Geopolitical drag on equities'},
    {asset:'USD (DXY)', signal:gti>=40?'bullish':'neutral', reason:'Dollar demand as safe haven in stress'},
    {asset:'Nat Gas', signal:gti>=60?'bearish':'neutral', reason:'Energy supply sensitivity to conflict'},
  ];
}

function getMockData() {
  const t = new Date().toISOString();
  return [
    {title:'US warns China over Taiwan after PLA conducts record ADIZ incursions',description:'Washington issues formal diplomatic protest as over 90 Chinese military aircraft breach identification zone within 72 hours. Pentagon officials stated the incursions represent the largest single event since monitoring began.',source:{name:'Reuters'},publishedAt:t,url:'https://reuters.com'},
    {title:'Russia launches massive missile barrage targeting Ukrainian energy infrastructure',description:'78 cruise missiles and 40 Shahed-136 drones strike five oblast power grids; millions face blackouts before winter. Ukrainian air defense intercepted 43 missiles. The attack was the largest coordinated strike in months.',source:{name:'BBC'},publishedAt:t,url:'https://bbc.com'},
    {title:'Gaza ceasefire collapses; Israel resumes ground operations in southern Gaza',description:'Six-day humanitarian pause ends amid rocket fire from Palestinian Islamic Jihad; IDF re-enters Khan Yunis sector. The breakdown comes despite intensive diplomatic efforts from Qatar and Egypt.',source:{name:'Al Jazeera'},publishedAt:t,url:'https://aljazeera.com'},
    {title:'North Korea fires two ICBM-class ballistic missiles over Japan Sea',description:'Pyongyang launches intercontinental ballistic missiles triggering J-Alert shelter warnings across Hokkaido prefecture. The missiles reached an altitude of 6,000km before splashing down in the exclusive economic zone.',source:{name:'NHK'},publishedAt:t,url:'https://nhk.or.jp'},
    {title:'Iran nuclear talks collapse as IAEA inspectors expelled from facilities',description:'Vienna negotiations fail after Tehran blocks centrifuge access; United States and European Union announce sweeping new sanctions. The breakdown marks the most significant setback in negotiations since 2015.',source:{name:'Al Jazeera'},publishedAt:t,url:'https://aljazeera.com'},
    {title:'Israel IDF strikes Hezbollah command posts and weapons depots in Lebanon',description:'Israeli Air Force operations target southern Lebanon infrastructure; Hezbollah retaliates with rocket salvos at northern Israeli communities. The exchanges mark the most intense cross-border activity in over a year.',source:{name:'Reuters'},publishedAt:t,url:'https://reuters.com'},
    {title:'India and Pakistan artillery exchanges intensify at Kashmir Line of Control',description:'Third consecutive day of cross-border shelling along disputed frontier; diplomatic channels remain completely frozen. Regional observers warn the situation could escalate without international mediation.',source:{name:'Hindustan Times'},publishedAt:t,url:'https://hindustantimes.com'},
    {title:'NATO holds emergency session after Baltic undersea communication cables sabotaged',description:'Fiber optic links connecting Estonia, Finland, and Sweden severed simultaneously in suspected coordinated attack. Alliance members are consulting on Article 5 implications and attribution.',source:{name:'DW'},publishedAt:t,url:'https://dw.com'},
    {title:'United States bans semiconductor chip exports to China; Beijing retaliates',description:'200 chip-making tools added to export blacklist as US-China technology war escalates; China restricts rare earth exports worth approximately $14 billion annually.',source:{name:'Financial Times'},publishedAt:t,url:'https://ft.com'},
    {title:'Houthi missile and drone attacks continue targeting Red Sea commercial shipping',description:'Three merchant vessels struck within 48 hours despite US-led naval coalition patrols; global shipping routes severely disrupted. Insurance premiums for Red Sea transits have surged 400%.',source:{name:'Reuters'},publishedAt:t,url:'https://reuters.com'},
    {title:'Sudan civil war: RSF and army forces clash in Khartoum as civilian exodus grows',description:'United Nations warns of largest humanitarian crisis globally as over seven million people are displaced by ongoing conflict. Aid agencies report complete breakdown of civilian infrastructure.',source:{name:'AP'},publishedAt:t,url:'https://apnews.com'},
    {title:'South Korea and United States launch largest joint military exercises in decade',description:'Pyongyang condemns combined arms drills as rehearsal for invasion; further ballistic missile tests considered imminent. The exercises involve 20,000 US troops and advanced strategic assets.',source:{name:'Yonhap'},publishedAt:t,url:'https://yna.co.kr'},
    {title:'Turkey mediates back-channel ceasefire talks between Ukraine and Russia',description:'Preliminary negotiations held in Istanbul behind closed doors; Western allied governments express cautious optimism. Neither Moscow nor Kyiv has publicly confirmed the discussions.',source:{name:'Politico'},publishedAt:t,url:'https://politico.eu'},
    {title:'China and Russia sign expanded strategic energy partnership worth 400 billion dollars',description:'Landmark agreement covers natural gas, crude oil and civilian nuclear cooperation as both nations deepen comprehensive strategic alliance. The deal includes construction of two new Arctic LNG facilities.',source:{name:'Bloomberg'},publishedAt:t,url:'https://bloomberg.com'},
    {title:'Myanmar military junta launches major offensive against resistance in Shan State',description:'Sustained airstrikes target rebel-held towns as armed opposition coalition seizes key border crossing points with China. Over 200,000 civilians have been displaced in the past 30 days.',source:{name:'RFA'},publishedAt:t,url:'https://rfa.org'},
    {title:'France withdraws all troops from Mali after junta expels French ambassador',description:'Paris ends nine-year Sahel counter-terrorism mission; security vacuum expands as Russian Wagner Group increases regional presence. The withdrawal affects over 3,000 military personnel.',source:{name:'Le Monde'},publishedAt:t,url:'https://lemonde.fr'},
    {title:'Philippines and United States sign expanded mutual defense base access agreement',description:'New basing rights grant American forces access to four additional Philippine military installations facing Taiwan Strait. China has formally protested the agreement through diplomatic channels.',source:{name:'AP'},publishedAt:t,url:'https://apnews.com'},
    {title:'Saudi Arabia and Iran sign landmark normalization agreement brokered by China',description:'Diplomatic embassies to reopen after seven-year rupture; Yemen peace talks expected to resume within weeks of signing ceremony. The deal represents a major shift in Middle Eastern geopolitics.',source:{name:'Arab News'},publishedAt:t,url:'https://arabnews.com'},
    {title:'Venezuela border tensions with Guyana escalate over disputed Essequibo oil region',description:'Caracas deploys armored troops to border region; international community warns against military action over resource-rich territory estimated to hold 11 billion barrels of oil.',source:{name:'Reuters'},publishedAt:t,url:'https://reuters.com'},
    {title:'Poland announces largest military buildup in NATO history with record defense budget',description:'Warsaw orders 1000 K2 tanks and additional F-35 fighter jets amid ongoing assessment of Russian military threat on eastern flank. Defense spending to reach 4% of GDP by 2025.',source:{name:'Reuters'},publishedAt:t,url:'https://reuters.com'},
  ];
}

/* ═══════════════════════════════════════════
   STARFIELD COMPONENT
═══════════════════════════════════════════ */
function StarField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current; if(!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, stars=[], nebulae=[], shooters=[], starAngle=0, animId, tick=0, nextShooter=380+Math.random()*600;
    function mkStars() {
      const out=[];
      for(let i=0;i<250;i++) out.push({x:Math.random(),y:Math.random(),r:Math.random()*0.55+0.1,base:Math.random()*0.28+0.06,speed:Math.random()*0.2+0.04,phase:Math.random()*Math.PI*2,hue:Math.random()<0.15?'255,230,190':Math.random()<0.1?'190,210,255':'210,225,240'});
      for(let i=0;i<300;i++) out.push({x:Math.random(),y:Math.random(),r:Math.random()*0.85+0.25,base:Math.random()*0.45+0.12,speed:Math.random()*0.35+0.06,phase:Math.random()*Math.PI*2,hue:Math.random()<0.12?'255,200,160':Math.random()<0.12?'180,200,255':'215,228,242'});
      for(let i=0;i<90;i++) out.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+0.8,base:Math.random()*0.7+0.3,speed:Math.random()*0.55+0.08,phase:Math.random()*Math.PI*2,hue:Math.random()<0.18?'255,210,150':Math.random()<0.14?'160,190,255':'220,235,248',spike:Math.random()<0.3});
      return out;
    }
    function mkNebulae() {
      return [
        {x:0.12,y:0.18,rx:0.28,ry:0.20,colors:['rgba(40,30,90,0.0)','rgba(30,20,70,0.055)','rgba(20,10,50,0.0)']},
        {x:0.82,y:0.38,rx:0.22,ry:0.18,colors:['rgba(0,40,80,0.0)','rgba(10,50,100,0.06)','rgba(0,30,60,0.0)']},
        {x:0.50,y:0.88,rx:0.35,ry:0.15,colors:['rgba(70,20,20,0.0)','rgba(80,30,10,0.04)','rgba(50,15,5,0.0)']},
        {x:0.18,y:0.78,rx:0.20,ry:0.12,colors:['rgba(0,50,80,0.0)','rgba(0,60,90,0.05)','rgba(0,40,60,0.0)']},
      ];
    }
    function spawnShooter(){
      if(shooters.length>=2) return;
      const side=Math.random()<0.5?0:1;
      shooters.push({x:side===0?-0.02:1.02,y:Math.random()*0.6+0.05,vx:(side===0?1:-1)*(0.0008+Math.random()*0.0012),vy:(Math.random()-0.5)*0.0006,len:0.04+Math.random()*0.06,life:0,maxLife:180+Math.random()*120});
    }
    function resize(){W=canvas.width=window.innerWidth;H=canvas.height=window.innerHeight;stars=mkStars();nebulae=mkNebulae();shooters=[];}
    resize();
    window.addEventListener('resize', resize);
    function draw(){
      ctx.clearRect(0,0,W,H);
      nebulae.forEach(n=>{
        const cx=n.x*W,cy=n.y*H,rx=n.rx*W,ry=n.ry*H;
        ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);
        const g=ctx.createRadialGradient(0,0,0,0,0,rx);
        g.addColorStop(0,n.colors[1]);g.addColorStop(0.5,n.colors[1]);g.addColorStop(1,n.colors[2]);
        ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.restore();
      });
      starAngle += 0.00012;
      stars.forEach(s=>{
        const ox=s.x-0.5,oy=s.y-0.5,cosA=Math.cos(starAngle),sinA=Math.sin(starAngle);
        const rx2=ox*cosA-oy*sinA+0.5,ry2=ox*sinA+oy*cosA+0.5,x=rx2*W,y=ry2*H;
        const alpha=s.base*(0.55+0.45*Math.sin(tick*s.speed+s.phase));
        if(s.spike&&s.r>1.2){const len=s.r*4.5;ctx.save();ctx.globalAlpha=alpha*0.35;ctx.strokeStyle=`rgba(${s.hue},1)`;ctx.lineWidth=0.6;ctx.beginPath();ctx.moveTo(x-len,y);ctx.lineTo(x+len,y);ctx.moveTo(x,y-len);ctx.lineTo(x,y+len);ctx.stroke();ctx.restore();}
        ctx.beginPath();ctx.arc(x,y,s.r,0,Math.PI*2);ctx.fillStyle=`rgba(${s.hue},${alpha})`;ctx.fill();
      });
      const mw=ctx.createLinearGradient(0,H*0.2,W,H*0.85);
      mw.addColorStop(0,'rgba(30,50,80,0)');mw.addColorStop(0.3,'rgba(22,35,65,0.025)');mw.addColorStop(0.5,'rgba(18,28,55,0.04)');mw.addColorStop(0.7,'rgba(22,35,65,0.025)');mw.addColorStop(1,'rgba(30,50,80,0)');
      ctx.fillStyle=mw;ctx.fillRect(0,0,W,H);
      shooters.forEach((s,idx)=>{
        const fade=s.life<20?s.life/20:s.life>s.maxLife-30?(s.maxLife-s.life)/30:1;
        const x1=s.x*W,y1=s.y*H,tailX=x1-(s.vx/Math.abs(s.vx))*s.len*W,tailY=y1-(s.vy/(Math.abs(s.vx)||0.001))*s.len*W;
        const g=ctx.createLinearGradient(tailX,tailY,x1,y1);
        g.addColorStop(0,'rgba(200,220,255,0)');g.addColorStop(1,`rgba(210,230,255,${0.7*fade})`);
        ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(x1,y1);ctx.strokeStyle=g;ctx.lineWidth=1.2;ctx.stroke();
        ctx.beginPath();ctx.arc(x1,y1,1.2,0,Math.PI*2);ctx.fillStyle=`rgba(235,245,255,${0.9*fade})`;ctx.fill();
        s.x+=s.vx;s.y+=s.vy;s.life++;
        if(s.life>=s.maxLife||s.x<-0.05||s.x>1.05) shooters.splice(idx,1);
      });
      tick+=0.006; nextShooter--;
      if(nextShooter<=0){spawnShooter();nextShooter=400+Math.random()*700;}
      animId=requestAnimationFrame(draw);
    }
    draw();
    return ()=>{cancelAnimationFrame(animId);window.removeEventListener('resize',resize);};
  }, []);
  return <canvas ref={canvasRef} style={{position:'fixed',inset:0,zIndex:0,pointerEvents:'none'}} />;
}

/* ═══════════════════════════════════════════
   GLOBE COMPONENT
═══════════════════════════════════════════ */
function Globe({ countries, relations, selectedCountry, onCountrySelect, showRelations }) {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const globeRef = useRef({ scale:1, rot:[0,-20,0], dragging:false, lastXY:null, autoSpin:true, geoFeatures:null, baseR:0, proj:null, pathGen:null, W:0, H:0, spinTimer:null });
  const tooltipRef = useRef(null);
  const animRef = useRef(null);
  const countriesRef = useRef(countries);
  const relationsRef = useRef(relations);
  const selRef = useRef(selectedCountry);
  const showRelRef = useRef(showRelations);
  useEffect(()=>{countriesRef.current=countries;},[countries]);
  useEffect(()=>{relationsRef.current=relations;},[relations]);
  useEffect(()=>{selRef.current=selectedCountry;},[selectedCountry]);
  useEffect(()=>{showRelRef.current=showRelations;},[showRelations]);

  const spinTo = useCallback((name) => {
    const G = globeRef.current; const def = COUNTRIES[name]; if(!def||!G.proj) return;
    G.autoSpin=false; const target=[-def.lon,-def.lat,0], start=[...G.rot]; let progress=0;
    (function step(){progress=Math.min(1,progress+0.04);const ease=1-Math.pow(1-progress,3);G.rot=[start[0]+(target[0]-start[0])*ease,start[1]+(target[1]-start[1])*ease,0];G.proj.rotate(G.rot);if(progress<1)requestAnimationFrame(step);})();
  }, []);

  useEffect(() => {
    if(selectedCountry) spinTo(selectedCountry);
  }, [selectedCountry, spinTo]);

  useEffect(() => {
    if(typeof window.d3 === 'undefined') return;
    const canvas = canvasRef.current; const stage = stageRef.current; if(!canvas||!stage) return;
    const ctx = canvas.getContext('2d');
    const G = globeRef.current;
    G.W=stage.clientWidth; G.H=stage.clientHeight;
    canvas.width=G.W; canvas.height=G.H;
    G.baseR=Math.min(G.W,G.H)*0.39;
    G.proj=window.d3.geoOrthographic().scale(G.baseR).translate([G.W/2,G.H/2]).clipAngle(90).rotate(G.rot);
    G.pathGen=window.d3.geoPath(G.proj,ctx);

    // Load geo
    const script=document.createElement('script');
    script.src='https://cdnjs.cloudflare.com/ajax/libs/topojson/3.0.2/topojson.min.js';
    script.onload=()=>{
      fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
        .then(r=>r.json()).then(world=>{G.geoFeatures=window.topojson.feature(world,world.objects.countries).features;})
        .catch(()=>{fetch('https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson').then(r=>r.json()).then(gj=>{G.geoFeatures=gj.features;});});
    };
    document.head.appendChild(script);

    // Events
    canvas.addEventListener('mousedown', e=>{G.dragging=true;G.autoSpin=false;G.lastXY=[e.clientX,e.clientY];e.preventDefault();});
    window.addEventListener('mousemove', e=>{
      if(!G.dragging||!G.lastXY) return;
      const dx=e.clientX-G.lastXY[0],dy=e.clientY-G.lastXY[1];
      G.rot[0]+=dx*0.28; G.rot[1]-=dy*0.28; G.rot[1]=Math.max(-88,Math.min(88,G.rot[1]));
      G.proj.rotate(G.rot); G.lastXY=[e.clientX,e.clientY];
    });
    window.addEventListener('mouseup', ()=>{G.dragging=false;clearTimeout(G.spinTimer);G.spinTimer=setTimeout(()=>{G.autoSpin=true;},2400);});
    canvas.addEventListener('touchstart', e=>{G.dragging=true;G.autoSpin=false;G.lastXY=[e.touches[0].clientX,e.touches[0].clientY];e.preventDefault();},{passive:false});
    canvas.addEventListener('touchmove', e=>{if(!G.dragging||!G.lastXY)return;const dx=e.touches[0].clientX-G.lastXY[0],dy=e.touches[0].clientY-G.lastXY[1];G.rot[0]+=dx*0.28;G.rot[1]-=dy*0.28;G.rot[1]=Math.max(-88,Math.min(88,G.rot[1]));G.proj.rotate(G.rot);G.lastXY=[e.touches[0].clientX,e.touches[0].clientY];e.preventDefault();},{passive:false});
    canvas.addEventListener('touchend', ()=>{G.dragging=false;clearTimeout(G.spinTimer);G.spinTimer=setTimeout(()=>{G.autoSpin=true;},2400);});
    canvas.addEventListener('wheel', e=>{G.scale=Math.max(0.45,Math.min(4,G.scale-e.deltaY*0.001));G.proj.scale(G.baseR*G.scale);e.preventDefault();},{passive:false});
    canvas.addEventListener('click', e=>{
      if(!G.geoFeatures) return;
      for(const f of G.geoFeatures){ctx.beginPath();G.pathGen(f);if(ctx.isPointInPath(e.offsetX,e.offsetY)){const name=ISO2NAME[featureISO(f)];if(name&&countriesRef.current[name]){onCountrySelect(name);break;}}}
    });
    canvas.addEventListener('mousemove', e=>{
      if(!G.geoFeatures) return;
      let hit=false;
      for(const f of G.geoFeatures){ctx.beginPath();G.pathGen(f);if(ctx.isPointInPath(e.offsetX,e.offsetY)){const name=ISO2NAME[featureISO(f)];const d=name&&countriesRef.current[name];if(d){const tip=tooltipRef.current;if(tip){tip.querySelector('#tt-name').textContent=name;const info=tip.querySelector('#tt-info');info.textContent=`GTI ${d.gti}  ·  ${d.risk}`;info.style.color=gtiCss(d.gti);tip.style.display='block';tip.style.left=e.clientX+'px';tip.style.top=e.clientY+'px';}canvas.style.cursor='pointer';hit=true;break;}}}
      if(!hit){if(tooltipRef.current)tooltipRef.current.style.display='none';canvas.style.cursor=G.dragging?'grabbing':'grab';}
    });
    canvas.addEventListener('mouseleave', ()=>{if(tooltipRef.current)tooltipRef.current.style.display='none';});

    function renderLoop(){
      if(!G.proj||!G.pathGen) { animRef.current=requestAnimationFrame(renderLoop); return; }
      ctx.clearRect(0,0,G.W,G.H);
      if(G.autoSpin&&!G.dragging){G.rot[0]+=0.032;G.proj.rotate(G.rot);}
      const cx=G.W/2,cy=G.H/2,R=G.proj.scale();
      const glowGrad=ctx.createRadialGradient(cx,cy,R*0.6,cx,cy,R*1.6);
      glowGrad.addColorStop(0,'rgba(28,60,160,0.07)');glowGrad.addColorStop(0.6,'rgba(18,45,120,0.03)');glowGrad.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=glowGrad;ctx.fillRect(0,0,G.W,G.H);
      const atmGrad=ctx.createRadialGradient(cx,cy,R*0.94,cx,cy,R*1.10);
      atmGrad.addColorStop(0,'rgba(55,110,255,0.22)');atmGrad.addColorStop(0.6,'rgba(40,80,220,0.07)');atmGrad.addColorStop(1,'rgba(0,0,0,0)');
      ctx.beginPath();ctx.arc(cx,cy,R*1.10,0,Math.PI*2);ctx.fillStyle=atmGrad;ctx.fill();
      ctx.beginPath();G.pathGen({type:'Sphere'});
      const og=ctx.createRadialGradient(cx-R*0.22,cy-R*0.22,0,cx,cy,R);
      og.addColorStop(0,'#0c1e3c');og.addColorStop(0.55,'#070f22');og.addColorStop(1,'#030810');
      ctx.fillStyle=og;ctx.fill();
      ctx.beginPath();G.pathGen(window.d3.geoGraticule()());ctx.strokeStyle='rgba(255,255,255,0.032)';ctx.lineWidth=0.4;ctx.stroke();
      if(G.geoFeatures){
        G.geoFeatures.forEach(f=>{
          const iso=featureISO(f),name=ISO2NAME[iso],d=name&&countriesRef.current[name];
          ctx.beginPath();G.pathGen(f);
          if(d){const sel=name===selRef.current;ctx.fillStyle=hexRgba(gtiHex(d.gti),sel?0.94:0.70);ctx.fill();ctx.strokeStyle=sel?'rgba(255,255,255,0.65)':'rgba(0,0,0,0.50)';ctx.lineWidth=sel?0.85:0.28;ctx.stroke();}
          else{ctx.fillStyle='rgba(18,28,48,0.80)';ctx.fill();ctx.strokeStyle='rgba(0,0,0,0.45)';ctx.lineWidth=0.28;ctx.stroke();}
        });
      }
      if(showRelRef.current&&relationsRef.current.length){
        const now=Date.now()/1000;
        relationsRef.current.slice(0,20).forEach((rel,i)=>{
          const c1=COUNTRIES[rel.from],c2=COUNTRIES[rel.to];if(!c1||!c2)return;
          const p1=G.proj([c1.lon,c1.lat]),p2=G.proj([c2.lon,c2.lat]);if(!p1||!p2)return;
          const col=sentHex(rel.sentiment),pulse=0.55+0.45*Math.sin(now*1.6+i*0.65);
          const alpha=Math.min(0.80,0.18+rel.count*0.11)*pulse;
          const dist=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),mx=(p1[0]+p2[0])/2,my=(p1[1]+p2[1])/2-dist*0.14;
          ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.quadraticCurveTo(mx,my,p2[0],p2[1]);
          ctx.strokeStyle=hexRgba(col,alpha);ctx.lineWidth=Math.min(2.2,0.55+rel.count*0.22);
          ctx.setLineDash([4,4]);ctx.lineDashOffset=-(now*9)%8;ctx.stroke();ctx.setLineDash([]);
          [p1,p2].forEach(([px,py])=>{ctx.beginPath();ctx.arc(px,py,2.4,0,Math.PI*2);ctx.fillStyle=hexRgba(col,Math.min(1,alpha*1.4));ctx.fill();});
        });
      }
      ctx.beginPath();G.pathGen({type:'Sphere'});ctx.strokeStyle='rgba(60,120,255,0.20)';ctx.lineWidth=0.9;ctx.stroke();
      animRef.current=requestAnimationFrame(renderLoop);
    }
    renderLoop();

    const handleResize = () => {
      G.W=stage.clientWidth;G.H=stage.clientHeight;canvas.width=G.W;canvas.height=G.H;
      G.baseR=Math.min(G.W,G.H)*0.39;G.proj.scale(G.baseR*G.scale).translate([G.W/2,G.H/2]);
    };
    window.addEventListener('resize', handleResize);
    return () => { cancelAnimationFrame(animRef.current); window.removeEventListener('resize',handleResize); };
  }, []); // eslint-disable-line

  const doZoom = (f) => { const G=globeRef.current; G.scale=Math.max(0.45,Math.min(4,G.scale*f)); if(G.proj) G.proj.scale(G.baseR*G.scale); };
  const resetView = () => { const G=globeRef.current; G.scale=1;G.rot=[0,-20,0];G.autoSpin=true;if(G.proj)G.proj.scale(G.baseR).rotate(G.rot); };

  return (
    <div ref={stageRef} style={{flex:1,minHeight:0,position:'relative',overflow:'hidden',background:'transparent',cursor:'grab'}} id="globe-stage">
      <canvas ref={canvasRef} style={{position:'absolute',inset:0,width:'100%',height:'100%',display:'block'}} />
      <div style={{position:'absolute',top:14,left:14,zIndex:10,display:'flex',flexDirection:'column',gap:4}}>
        <button className="zoom-btn" onClick={()=>doZoom(1.3)}>+</button>
        <button className="zoom-btn" onClick={()=>doZoom(0.77)}>−</button>
        <button className="zoom-btn" onClick={resetView} style={{fontSize:10}}>⊙</button>
      </div>
      <div style={{position:'absolute',bottom:14,left:'50%',transform:'translateX(-50%)',fontSize:9,fontWeight:300,color:'var(--ink4)',letterSpacing:1,pointerEvents:'none',whiteSpace:'nowrap',background:'rgba(4,8,15,.65)',padding:'4px 12px',borderRadius:20,border:'1px solid var(--edge)'}}>Drag · Scroll to zoom · Click for report</div>
      {/* Tooltip */}
      <div ref={tooltipRef} style={{position:'fixed',pointerEvents:'none',zIndex:600,background:'rgba(9,16,32,.96)',border:'1px solid var(--edge3)',borderRadius:'var(--r-md)',padding:'10px 14px',display:'none',transform:'translate(-50%,-130%)',whiteSpace:'nowrap',boxShadow:'0 8px 32px rgba(0,0,0,.75)',backdropFilter:'blur(16px)'}}>
        <div id="tt-name" style={{fontSize:13,fontWeight:500,color:'var(--ink)'}}></div>
        <div id="tt-info" style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--ink2)',marginTop:3}}></div>
        <div style={{fontSize:9,fontWeight:300,color:'var(--ink4)',marginTop:2}}>Click for full report</div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   SPARKLINE
═══════════════════════════════════════════ */
function Sparkline({ history, gtiVal }) {
  const canvasRef = useRef(null);
  useEffect(()=>{
    const canvas=canvasRef.current; if(!canvas||history.length<2) return;
    const ctx=canvas.getContext('2d');
    const W=canvas.offsetWidth||180, H=42;
    canvas.width=W; canvas.height=H;
    ctx.clearRect(0,0,W,H);
    const min=Math.min(...history)-2, max=Math.max(...history)+2;
    const pts=history.map((v,i)=>({x:(i/(history.length-1))*W,y:H-((v-min)/(max-min))*H*0.85-H*0.05}));
    const col=gtiCss(gtiVal);
    const grad=ctx.createLinearGradient(0,0,0,H);
    const rgb=col.startsWith('#')?`${parseInt(col.slice(1,3),16)},${parseInt(col.slice(3,5),16)},${parseInt(col.slice(5,7),16)}`:'248,113,113';
    grad.addColorStop(0,`rgba(${rgb},0.3)`); grad.addColorStop(1,'rgba(0,0,0,0)');
    ctx.beginPath();ctx.moveTo(pts[0].x,H);pts.forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineTo(pts[pts.length-1].x,H);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
    ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);pts.forEach(p=>ctx.lineTo(p.x,p.y));ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.stroke();
  }, [history, gtiVal]);
  return <canvas ref={canvasRef} height={42} style={{flex:1,width:'100%'}} />;
}

/* ═══════════════════════════════════════════
   RIGHT PANEL
═══════════════════════════════════════════ */
function RightPanel({ countries, selectedCountry, onSelect }) {
  if(selectedCountry && countries[selectedCountry]) {
    const d = countries[selectedCountry];
    const colCss = gtiCss(d.gti);
    return (
      <div id="right-panel" style={{width:355,flexShrink:0,background:'rgba(7,13,26,.88)',borderLeft:'1px solid var(--edge2)',display:'flex',flexDirection:'column',overflow:'hidden',backdropFilter:'blur(14px)'}}>
        <div className="rp-header" style={{padding:'16px 18px 13px',flexShrink:0,borderBottom:'1px solid var(--edge)',background:'rgba(9,16,32,.55)'}}>
          <div className="rp-section" style={{fontSize:9,fontWeight:500,letterSpacing:'1.2px',color:'var(--blue)',marginBottom:6,textTransform:'uppercase'}}>Intelligence Desk</div>
          <div style={{fontSize:17,fontWeight:500,color:'var(--ink)',lineHeight:1.2}}>{selectedCountry}</div>
          <div style={{fontSize:11,fontWeight:300,color:'var(--ink3)',marginTop:4}}>{new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
        </div>
        <div className="rp-body" style={{flex:1,overflowY:'auto',padding:12,display:'flex',flexDirection:'column',gap:1}}>
          <div className="detail-view" style={{display:'flex',flexDirection:'column'}}>
            <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:14,padding:'12px 14px',background:'var(--elev)',border:'1px solid var(--edge2)',borderRadius:'var(--r-md)'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:42,fontWeight:400,lineHeight:1,color:colCss}}>{d.gti}</div>
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                <div style={{fontSize:9,fontWeight:300,letterSpacing:1,color:'var(--ink3)',textTransform:'uppercase'}}>Geopolitical Tension Index</div>
                <div className={`risk-badge ${badgeClass(d.risk)}`} style={{fontSize:9,fontWeight:500,letterSpacing:'.8px',padding:'2px 8px',border:'1px solid',textTransform:'uppercase',borderRadius:4,alignSelf:'flex-start'}}>{d.risk}</div>
              </div>
            </div>
            <div style={{fontSize:12,fontWeight:300,color:'var(--ink3)',lineHeight:1.55,marginBottom:12}}>{d.summary}</div>
            <div style={{fontSize:9,fontWeight:500,letterSpacing:1,color:'var(--ink3)',padding:'10px 0 6px',borderTop:'1px solid var(--edge)',marginTop:4,textTransform:'uppercase'}}>Key Drivers</div>
            <div style={{display:'flex',flexDirection:'column',gap:4,marginBottom:12}}>
              {d.drivers.map((dr,i)=><div key={i} style={{display:'flex',alignItems:'flex-start',gap:10,padding:'8px 12px',background:'var(--elev)',borderLeft:'2px solid var(--blue)',borderRadius:'0 var(--r-sm) var(--r-sm) 0',fontSize:12,fontWeight:300,color:'var(--ink2)',lineHeight:1.5}}>{dr}</div>)}
            </div>
            {d.relations.length>0&&<>
              <div style={{fontSize:9,fontWeight:500,letterSpacing:1,color:'var(--ink3)',padding:'10px 0 6px',borderTop:'1px solid var(--edge)',textTransform:'uppercase'}}>Relations</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:12}}>
                {d.relations.slice(0,8).map((r,i)=>{const other=r.from===selectedCountry?r.to:r.from;return(<div key={i} style={{display:'flex',alignItems:'center',gap:5,fontSize:10,fontWeight:400,padding:'3px 10px',border:'1px solid var(--edge)',borderRadius:20,color:'var(--ink3)',cursor:'pointer'}} onClick={()=>onSelect(other)}>
                  <div style={{width:5,height:5,borderRadius:'50%',background:sentHex(r.sentiment)}}></div>{other}
                </div>);})}
              </div>
            </>}
            <div style={{fontSize:9,fontWeight:500,letterSpacing:1,color:'var(--ink3)',padding:'10px 0 6px',borderTop:'1px solid var(--edge)',textTransform:'uppercase'}}>Intelligence Reports</div>
            <div style={{display:'flex',flexDirection:'column',gap:2,marginBottom:12}}>
              {d.articles.length?d.articles.slice(0,4).map((a,i)=>(
                <a key={i} href={a.url||'#'} target="_blank" rel="noopener noreferrer" style={{padding:'9px 10px',borderRadius:'var(--r-sm)',textDecoration:'none',display:'block',cursor:'pointer',transition:'all .2s'}}>
                  <div style={{fontSize:9,fontWeight:500,letterSpacing:1,color:'var(--blue)',textTransform:'uppercase',marginBottom:3}}>{a.source?.name||'Wire'}</div>
                  <div style={{fontSize:12,fontWeight:300,color:'var(--ink2)',lineHeight:1.55}}>{a.title||''}</div>
                  <div style={{fontSize:10,fontWeight:300,color:'var(--ink3)',marginTop:4}}>{timeAgo(a.publishedAt)}</div>
                </a>
              )):<div style={{color:'var(--ink3)',fontSize:12,padding:'12px 0'}}>No reports available.</div>}
            </div>
            <div style={{fontSize:11,fontWeight:400,color:'var(--ink3)',cursor:'pointer',padding:'10px 0',display:'flex',alignItems:'center',gap:6,borderTop:'1px solid var(--edge)',marginTop:8}} onClick={()=>onSelect(null)}>← World Briefing</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div id="right-panel" style={{width:355,flexShrink:0,background:'rgba(7,13,26,.88)',borderLeft:'1px solid var(--edge2)',display:'flex',flexDirection:'column',overflow:'hidden',backdropFilter:'blur(14px)'}}>
      <div style={{padding:'16px 18px 13px',flexShrink:0,borderBottom:'1px solid var(--edge)',background:'rgba(9,16,32,.55)'}}>
        <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.2px',color:'var(--blue)',marginBottom:6,textTransform:'uppercase'}}>Intelligence Desk</div>
        <div style={{fontSize:17,fontWeight:500,color:'var(--ink)',lineHeight:1.2}}>World Briefing</div>
        <div style={{fontSize:11,fontWeight:300,color:'var(--ink3)',marginTop:4}}>Click a country on the globe for the full report</div>
      </div>
      <div style={{flex:1,overflowY:'auto',padding:12,display:'flex',flexDirection:'column',gap:1}}>
        {Object.keys(countries).length===0
          ?<div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:40,color:'var(--ink3)'}}>
            <div style={{width:20,height:20,border:'1.5px solid var(--edge2)',borderTopColor:'var(--blue)',borderRadius:'50%',animation:'spin .8s linear infinite'}}></div>
            <div style={{fontSize:11,fontWeight:300}}>Loading…</div>
          </div>
          :Object.entries(countries).filter(([,d])=>d.articles.length>0||d.gti>22).sort((a,b)=>b[1].gti-a[1].gti).map(([name,d],i)=>(
            <div key={name} className="country-row" style={{borderRadius:'var(--r-sm)',padding:'9px 10px',cursor:'pointer',border:'1px solid transparent',animationDelay:`${Math.min(i,18)*0.03}s`}} onClick={()=>onSelect(name)}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                <div style={{fontSize:13,fontWeight:500,display:'flex',alignItems:'center',gap:7,color:'var(--ink)'}}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:gtiHex(d.gti),opacity:.75}}></div>{name}
                </div>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <div className={`cr-badge ${badgeClass(d.risk)}`} style={{fontSize:8,fontWeight:500,letterSpacing:'.5px',padding:'2px 7px',border:'1px solid',borderRadius:4}}>{d.risk}</div>
                  <div style={{fontFamily:'var(--mono)',fontSize:13,fontWeight:400,color:gtiCss(d.gti)}}>{d.gti}</div>
                </div>
              </div>
              <div style={{fontSize:11,fontWeight:300,color:'var(--ink3)',lineHeight:1.55}}>{d.summary.substring(0,88)}…</div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   REPORT OVERLAY
═══════════════════════════════════════════ */
function ReportOverlay({ name, countries, onClose, onNavigate }) {
  if(!name||!countries[name]) return null;
  const d = countries[name];
  const colCss = gtiCss(d.gti);
  const signals = computeImpactSignals(d.gti);
  return (
    <div style={{position:'fixed',inset:0,zIndex:900,background:'rgba(3,7,15,.97)',backdropFilter:'blur(20px)',display:'flex',flexDirection:'column',overflow:'hidden',animation:'fadeIn .3s ease'}}>
      <div style={{flexShrink:0,height:56,background:'rgba(7,13,26,.95)',borderBottom:'1px solid var(--edge2)',display:'flex',alignItems:'center',padding:'0 28px',gap:16}}>
        <div style={{display:'flex',alignItems:'center',gap:7,fontSize:12,fontWeight:400,color:'var(--ink3)',cursor:'pointer',padding:'6px 12px',border:'1px solid var(--edge)',borderRadius:'var(--r-sm)'}} onClick={onClose}>← Close</div>
        <div style={{fontSize:20,fontWeight:600,color:'var(--ink)',letterSpacing:'-.3px'}}>{name}</div>
        <div style={{fontSize:11,fontWeight:300,color:'var(--ink3)',marginLeft:4}}>· {new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
        <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:10}}>
          <div style={{fontSize:9,fontWeight:400,letterSpacing:1,color:'var(--ink3)',textTransform:'uppercase'}}>GTI</div>
          <div style={{fontFamily:'var(--mono)',fontSize:28,fontWeight:400,color:colCss}}>{d.gti}</div>
          <div className={`risk-badge ${badgeClass(d.risk)}`} style={{fontSize:9,fontWeight:500,letterSpacing:'.8px',padding:'2px 8px',border:'1px solid',textTransform:'uppercase',borderRadius:4}}>{d.risk}</div>
        </div>
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'28px 32px',display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:20,alignContent:'start'}}>
        {/* Overview */}
        <div style={{background:'rgba(10,18,32,.8)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'20px 22px'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:8}}>Situation Overview<div style={{flex:1,height:1,background:'var(--edge)'}}></div></div>
          <div style={{display:'flex',alignItems:'center',gap:18,marginBottom:16}}>
            <div style={{fontFamily:'var(--mono)',fontSize:56,fontWeight:300,lineHeight:1,color:colCss}}>{d.gti}</div>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <div className={`risk-badge ${badgeClass(d.risk)}`} style={{fontSize:9,fontWeight:500,letterSpacing:'.8px',padding:'2px 8px',border:'1px solid',textTransform:'uppercase',borderRadius:4}}>{d.risk} RISK</div>
              <div style={{height:4,background:'var(--edge)',borderRadius:4,width:160,overflow:'hidden'}}><div style={{height:'100%',borderRadius:4,width:`${d.gti}%`,background:colCss,transition:'width 1s ease'}}></div></div>
              <div style={{fontSize:10,fontWeight:300,color:'var(--ink3)'}}>Geopolitical Tension Index / 100</div>
            </div>
          </div>
          <div style={{fontSize:13,fontWeight:300,color:'var(--ink2)',lineHeight:1.7}}>{d.summary}</div>
        </div>
        {/* Key Drivers */}
        <div style={{background:'rgba(10,18,32,.8)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'20px 22px'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:8}}>Key Drivers<div style={{flex:1,height:1,background:'var(--edge)'}}></div></div>
          <div style={{display:'flex',flexDirection:'column',gap:6}}>
            {d.drivers.map((dr,i)=><div key={i} style={{display:'flex',alignItems:'flex-start',gap:10,padding:'9px 12px',background:'var(--elev)',borderLeft:'2px solid var(--blue)',borderRadius:'0 var(--r-sm) var(--r-sm) 0',fontSize:12,fontWeight:300,color:'var(--ink2)',lineHeight:1.5}}>{dr}</div>)}
          </div>
        </div>
        {/* Event Clusters */}
        <div style={{background:'rgba(10,18,32,.8)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'20px 22px'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:8}}>Event Clusters<div style={{flex:1,height:1,background:'var(--edge)'}}></div></div>
          {d.clusters.length?<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
            {d.clusters.map((cl,i)=><div key={i} style={{padding:'10px 14px',background:'var(--elev)',borderRadius:'var(--r-sm)',borderLeft:'3px solid var(--edge2)'}}>
              <div style={{fontSize:12,fontWeight:400,color:'var(--ink)'}}>{cl.theme}</div>
              <div style={{fontSize:10,fontWeight:300,color:'var(--ink3)',marginTop:2}}>{cl.count} related event{cl.count!==1?'s':''}</div>
            </div>)}
          </div>:<div style={{color:'var(--ink3)',fontSize:12}}>No significant clusters detected</div>}
        </div>
        {/* Market Impact — span 2 */}
        <div style={{background:'rgba(10,18,32,.8)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'20px 22px',gridColumn:'span 2'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:8}}>Market Impact Assessment<div style={{flex:1,height:1,background:'var(--edge)'}}></div></div>
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            <div style={{fontSize:9,color:'rgba(251,191,36,.6)',background:'rgba(251,191,36,.06)',border:'1px solid rgba(251,191,36,.15)',padding:'6px 10px',borderRadius:'var(--r-sm)',lineHeight:1.5}}>Predictive signal only — based on historical correlation between GTI levels and market behaviour. Not financial advice. Past patterns do not guarantee future results.</div>
            {signals.map((s,i)=><div key={i} style={{display:'flex',alignItems:'center',gap:12,padding:'8px 12px',background:'var(--elev)',borderRadius:'var(--r-sm)'}}>
              <span style={{fontSize:11,fontWeight:500,color:'var(--ink2)',width:90,flexShrink:0}}>{s.asset}</span>
              <span style={{fontSize:11,fontWeight:500,width:80,flexShrink:0,color:s.signal==='bullish'?'#4ade80':s.signal==='bearish'?'#f87171':'#fbbf24'}}>{s.signal==='bullish'?'▲ Bullish':s.signal==='bearish'?'▼ Bearish':'— Neutral'}</span>
              <span style={{fontSize:10,fontWeight:300,color:'var(--ink3)'}}>{s.reason}</span>
            </div>)}
          </div>
        </div>
        {/* Intel Reports — span 3 */}
        <div style={{background:'rgba(10,18,32,.8)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'20px 22px',gridColumn:'span 3'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:8}}>Intelligence Reports ({d.articles.length})<div style={{flex:1,height:1,background:'var(--edge)'}}></div></div>
          <div style={{display:'flex',flexDirection:'column',gap:6}}>
            {d.articles.length?d.articles.slice(0,6).map((a,i)=>(
              <a key={i} href={a.url||'#'} target="_blank" rel="noopener noreferrer" style={{display:'flex',flexDirection:'column',padding:'11px 14px',background:'var(--elev)',borderRadius:'var(--r-md)',textDecoration:'none',border:'1px solid transparent',transition:'background .15s'}}>
                <div style={{fontSize:9,fontWeight:500,letterSpacing:1,color:'var(--blue)',textTransform:'uppercase',marginBottom:4}}>{a.source?.name||'Wire Service'}</div>
                <div style={{fontSize:13,fontWeight:400,color:'var(--ink)',lineHeight:1.5,marginBottom:6}}>{a.title||''}</div>
                <div style={{fontSize:11,fontWeight:300,color:'var(--ink3)',lineHeight:1.6}}>{(a.description||'').substring(0,180)}{(a.description||'').length>180?'…':''}</div>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:8}}>
                  <span style={{fontSize:9,fontWeight:300,color:'var(--ink4)'}}>{timeAgo(a.publishedAt)}</span>
                  <span style={{fontSize:10,fontWeight:500,color:'var(--blue)'}}>Read full article →</span>
                </div>
              </a>
            )):<div style={{color:'var(--ink3)',fontSize:12,padding:'12px 0'}}>No intelligence reports available.</div>}
          </div>
        </div>
        {/* Relations */}
        <div style={{background:'rgba(10,18,32,.8)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'20px 22px'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase',marginBottom:14,display:'flex',alignItems:'center',gap:8}}>Country Relationships<div style={{flex:1,height:1,background:'var(--edge)'}}></div></div>
          <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
            {d.relations.length?d.relations.slice(0,12).map((r,i)=>{const other=r.from===name?r.to:r.from;return(
              <div key={i} style={{display:'flex',alignItems:'center',gap:6,padding:'5px 12px',border:'1px solid var(--edge)',borderRadius:20,fontSize:11,color:'var(--ink2)',cursor:'pointer',transition:'all .2s'}} onClick={()=>onNavigate(other)}>
                <div style={{width:6,height:6,borderRadius:'50%',background:sentHex(r.sentiment)}}></div>{other}
              </div>
            );}):<div style={{color:'var(--ink3)',fontSize:12}}>No tracked bilateral relationships</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   INTEL PANE
═══════════════════════════════════════════ */
function IntelPane({ countries, onSelect }) {
  if(!Object.keys(countries).length) return (
    <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:40,color:'var(--ink3)',width:'100%'}}>
      <div style={{width:20,height:20,border:'1.5px solid var(--edge2)',borderTopColor:'var(--blue)',borderRadius:'50%',animation:'spin .8s linear infinite'}}></div>
      <div style={{fontSize:11,fontWeight:300}}>Loading…</div>
    </div>
  );
  return (
    <>
      {Object.entries(countries).filter(([,d])=>d.articles.length>0).sort((a,b)=>b[1].gti-a[1].gti).map(([name,d],i)=>{
        const col=gtiHex(d.gti), colCss=gtiCss(d.gti);
        return (
          <div key={name} onClick={()=>onSelect(name)} style={{'--card-color':col,background:'rgba(9,16,32,.85)',border:'1px solid var(--edge2)',borderRadius:'var(--r-lg)',padding:'18px 20px',cursor:'pointer',flex:'0 0 calc(50% - 7px)',minWidth:260,transition:'all .25s',animationDelay:`${i*0.05}s`,position:'relative',overflow:'hidden',backdropFilter:'blur(8px)'}}>
            <div style={{position:'absolute',top:0,left:0,right:0,height:2,background:col,borderRadius:'var(--r-lg) var(--r-lg) 0 0'}}></div>
            <div style={{fontSize:9,fontWeight:400,letterSpacing:'1.5px',color:'var(--ink3)',marginBottom:6,textTransform:'uppercase'}}>{d.risk} Risk · {d.articles.length} Reports</div>
            <div style={{fontSize:17,fontWeight:500,marginBottom:6,lineHeight:1.2,color:colCss}}>{name}</div>
            <div style={{fontSize:12,fontWeight:300,color:'var(--ink2)',lineHeight:1.65,marginBottom:12}}>{d.summary}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:5,marginBottom:12}}>
              {d.drivers.map((t,i)=><span key={i} style={{fontSize:10,fontWeight:400,padding:'3px 10px',border:'1px solid var(--edge)',color:'var(--ink3)',borderRadius:20}}>{t}</span>)}
            </div>
            <div style={{height:2,background:'var(--edge)',borderRadius:2,position:'relative',overflow:'hidden'}}>
              <div style={{position:'absolute',top:0,left:0,height:'100%',borderRadius:2,width:`${d.gti}%`,background:col,transition:'width 1.2s ease'}}></div>
            </div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:10}}>
              <div className={`cr-badge ${badgeClass(d.risk)}`} style={{fontSize:8,fontWeight:500,letterSpacing:'.5px',padding:'2px 7px',border:'1px solid',borderRadius:4}}>{d.risk}</div>
              <div style={{display:'flex',alignItems:'baseline',gap:4}}>
                <div style={{fontFamily:'var(--mono)',fontSize:20,fontWeight:400,color:colCss}}>{d.gti}</div>
                <div style={{fontSize:9,fontWeight:300,color:'var(--ink3)'}}>GTI</div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ═══════════════════════════════════════════
   MAIN APP
═══════════════════════════════════════════ */
export default function App() {
  const [splash, setSplash] = useState(true);
  const [splashOut, setSplashOut] = useState(false);
  const [bootMsg, setBootMsg] = useState(BOOT_MSGS[0]);
  const [activePane, setActivePane] = useState('globe');
  const [countries, setCountries] = useState({});
  const [relations, setRelations] = useState([]);
  const [articles, setArticles] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [reportCountry, setReportCountry] = useState(null);
  const [showRelations, setShowRelations] = useState(true);
  const [useSample, setUseSample] = useState(false);
  const [dsMode, setDsMode] = useState('connecting');
  const [timestamp, setTimestamp] = useState('—');
  const [marketState, setMarketState] = useState(() => {
    const s = {}; MARKET_BASE.forEach(m=>{s[m.id]={...m,prev:m.val};}); return s;
  });
  const [mktUpdated, setMktUpdated] = useState('');
  const [gtiHistory, setGtiHistory] = useState([]);
  const [avgGti, setAvgGti] = useState(0);
  const [globalRisk, setGlobalRisk] = useState('LOW');
  const [topArticles, setTopArticles] = useState([]);
  const [tickerItems, setTickerItems] = useState([]);
  const [impactSignals, setImpactSignals] = useState([]);
  const d3Loaded = useRef(false);

  // Inject CSS
  useEffect(()=>{
    const style = document.createElement('style');
    style.textContent = GLOBAL_CSS + `
      .zoom-btn{width:30px;height:30px;background:var(--glass);border:1px solid var(--edge2);color:var(--ink2);font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:var(--mono);transition:all .2s;backdrop-filter:blur(12px);border-radius:var(--r-sm);}
      .zoom-btn:hover{background:var(--elev);color:var(--ink);border-color:var(--edge3);}
      .country-row:hover{background:var(--elev);border-color:var(--edge) !important;}
      .rb-low{color:var(--risk-low);border-color:rgba(74,222,128,.3);background:rgba(74,222,128,.07);}
      .rb-med{color:var(--risk-med);border-color:rgba(251,191,36,.3);background:rgba(251,191,36,.07);}
      .rb-high{color:var(--risk-high);border-color:rgba(248,113,113,.3);background:rgba(248,113,113,.07);}
      .rb-crit{color:#ef4444;border-color:rgba(239,68,68,.3);background:rgba(239,68,68,.08);}
    `;
    document.head.appendChild(style);
    return ()=>document.head.removeChild(style);
  }, []);

  // Load D3
  useEffect(()=>{
    if(d3Loaded.current) return;
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js';
    script.onload = () => { d3Loaded.current = true; };
    document.head.appendChild(script);
  }, []);

  // Splash boot messages
  useEffect(()=>{
    let idx = 0;
    const timer = setInterval(()=>{
      idx++;
      if(idx<BOOT_MSGS.length) setBootMsg(BOOT_MSGS[idx]);
    }, 430);
    return ()=>clearInterval(timer);
  }, []);

  // Market tick
  useEffect(()=>{
    const interval = setInterval(()=>{
      setMarketState(prev=>{
        const next = {...prev};
        MARKET_BASE.forEach(m=>{
          const s = {...next[m.id]};
          s.prev = s.val;
          s.val = Math.max(0.01, s.val+(Math.random()-0.489)*s.val*0.0018);
          next[m.id] = s;
        });
        setMktUpdated(`Updated ${new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}`);
        return next;
      });
    }, 3000);
    return ()=>clearInterval(interval);
  }, []);

  const fetchData = useCallback(async (sample=false) => {
    setDsMode('connecting');
    let arts;
    if(sample) { setDsMode('sample'); arts=getMockData(); }
    else {
      try {
        const resp = await fetch(GNEWS_URL);
        if(!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const a = data.articles||[];
        if(!a.length) throw new Error('empty');
        setTimestamp(new Date().toLocaleTimeString());
        setDsMode('live');
        arts = a;
      } catch(err) {
        console.warn('GNews fetch failed:', err.message);
        setDsMode('sample');
        arts = getMockData();
      }
    }
    setArticles(arts);
    const {countries: c, relations: r} = computeAll(arts);
    setCountries(c); setRelations(r);
    const vals = Object.values(c);
    const avg = vals.length ? Math.round(vals.reduce((s,d)=>s+d.gti,0)/vals.length) : 0;
    setAvgGti(avg);
    setGlobalRisk(avg>=75?'CRITICAL':avg>=55?'HIGH':avg>=30?'MEDIUM':'LOW');
    setGtiHistory(prev=>{const n=[...prev,avg];return n.length>20?n.slice(-20):n;});
    setImpactSignals(computeImpactSignals(avg));
    // ticker
    setTickerItems(arts.map(a=>{const cc=detectCountries((a.title||'')+' '+(a.description||''));return{country:(cc[0]||'Global').toUpperCase(),title:(a.title||'').substring(0,74),full:(a.title||'').length>74};}));
    // top articles
    const ta = arts.map(a=>{
      const found=detectCountries((a.title||'')+' '+(a.description||''));
      const maxGti=found.reduce((m,cn)=>Math.max(m,c[cn]?.gti||0),0);
      const risk=found.reduce((rv,cn)=>{const cr=c[cn]?.risk;return cr==='CRITICAL'?'CRITICAL':cr==='HIGH'&&rv!=='CRITICAL'?'HIGH':rv==='MEDIUM'&&!['CRITICAL','HIGH'].includes(cr)?'MEDIUM':rv;},'LOW');
      return {...a,_gti:maxGti,_risk:risk,_region:found[0]||'Global'};
    }).sort((a,b)=>b._gti-a._gti).slice(0,4);
    setTopArticles(ta);
  }, []);

  // Boot
  useEffect(()=>{
    setTimeout(async()=>{
      await fetchData(false);
      setSplashOut(true);
      setTimeout(()=>setSplash(false), 950);
      const interval = setInterval(()=>fetchData(useSample), REFRESH_MS);
      return ()=>clearInterval(interval);
    }, 3000);
  }, []); // eslint-disable-line

  const handleToggleDataSource = () => {
    const next = !useSample;
    setUseSample(next);
    fetchData(next);
  };

  const openReport = (name) => { setReportCountry(name); setSelectedCountry(name); };
  const closeReport = () => setReportCountry(null);
  const navigateReport = (name) => { closeReport(); setTimeout(()=>openReport(name), 300); };

  return (
    <div style={{position:'relative',zIndex:1}}>
      <StarField />

      {/* SPLASH */}
      {splash && (
        <div style={{position:'fixed',inset:0,zIndex:9999,background:'#03070f',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:14,transition:'opacity .9s ease',opacity:splashOut?0:1,pointerEvents:splashOut?'none':'auto'}}>
          <div style={{fontSize:44,fontWeight:500,color:'var(--ink)',letterSpacing:'-1px',display:'flex',alignItems:'center',gap:14}}>
            <div style={{width:54,height:54,borderRadius:16,background:'linear-gradient(135deg,var(--blue2),var(--blue))',display:'flex',alignItems:'center',justifyContent:'center'}}>
              <svg viewBox="0 0 24 24" style={{width:28,height:28,fill:'none',stroke:'#fff',strokeWidth:1.8}}><circle cx="12" cy="12" r="9"/><path d="M12 3a15 15 0 010 18M12 3a15 15 0 000 18M3 12h18"/></svg>
            </div>
            Geo<span style={{color:'var(--blue)'}}>Lens</span>
          </div>
          <div style={{fontSize:11,fontWeight:300,letterSpacing:2,color:'var(--ink3)',textTransform:'uppercase'}}>Global Intelligence Platform</div>
          <div style={{width:200,height:1,background:'var(--edge2)'}}></div>
          <div style={{width:200,height:2,background:'var(--edge)',overflow:'hidden',borderRadius:2}}>
            <div style={{height:'100%',background:'linear-gradient(90deg,var(--blue2),var(--blue))',animation:'splash-load 2.8s ease forwards',borderRadius:2}}></div>
          </div>
          <div style={{fontSize:12,fontWeight:300,color:'var(--ink3)',minHeight:18}}>{bootMsg}</div>
        </div>
      )}

      {/* REPORT OVERLAY */}
      {reportCountry && <ReportOverlay name={reportCountry} countries={countries} onClose={closeReport} onNavigate={navigateReport} />}

      {/* APP */}
      <div style={{display:'flex',flexDirection:'column',height:'100vh',overflow:'hidden',position:'relative',zIndex:1}}>
        {/* MASTHEAD */}
        <div style={{flexShrink:0,background:'rgba(4,8,15,0.92)',borderBottom:'1px solid var(--edge2)',backdropFilter:'blur(20px)',zIndex:400}}>
          <div style={{display:'flex',alignItems:'center',padding:'0 20px',height:50,borderBottom:'1px solid var(--edge)',gap:14}}>
            <div style={{fontSize:18,fontWeight:600,color:'var(--ink)',display:'flex',alignItems:'center',gap:9,flexShrink:0}}>
              <div style={{width:28,height:28,borderRadius:8,background:'linear-gradient(135deg,var(--blue2),var(--blue))',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <svg viewBox="0 0 24 24" style={{width:16,height:16,fill:'none',stroke:'#fff',strokeWidth:1.8}}><circle cx="12" cy="12" r="9"/><path d="M12 3a15 15 0 010 18M12 3a15 15 0 000 18M3 12h18"/></svg>
              </div>
              <div>Geo<span style={{color:'var(--blue)'}}>Lens</span></div>
            </div>
            <div style={{width:1,height:22,background:'var(--edge2)',flexShrink:0}}></div>
            <div style={{fontSize:11,fontWeight:300,color:'var(--ink3)'}}>Global Intelligence Platform · Live Analysis</div>
            <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:10}}>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                <div style={{display:'flex',alignItems:'center',gap:5,fontSize:10,fontWeight:500,padding:'3px 10px',borderRadius:20,border:'1px solid',transition:'all .3s',...(dsMode==='live'?{color:'#4ade80',borderColor:'rgba(74,222,128,.35)',background:'rgba(74,222,128,.08)'}:dsMode==='sample'?{color:'#fbbf24',borderColor:'rgba(251,191,36,.35)',background:'rgba(251,191,36,.08)'}:{color:'var(--ink3)',borderColor:'var(--edge)',background:'transparent'})}}>
                  <div style={{width:5,height:5,borderRadius:'50%',flexShrink:0,background:'currentColor',...(dsMode==='live'?{animation:'livepip 2s ease infinite'}:{})}}></div>
                  <span>{dsMode==='live'?'Live API':dsMode==='sample'?'Sample Data':'Connecting…'}</span>
                </div>
                <button onClick={handleToggleDataSource} style={{fontSize:9,fontWeight:400,color:'var(--ink3)',border:'1px solid var(--edge)',background:'transparent',padding:'3px 9px',borderRadius:20,cursor:'pointer',whiteSpace:'nowrap'}}>{useSample?'Try Live API':'Use Sample'}</button>
              </div>
              <div style={{fontSize:10,fontWeight:300,color:'var(--ink3)'}}>{timestamp}</div>
            </div>
          </div>
          <div style={{display:'flex',alignItems:'center',padding:'0 20px',height:34,gap:3}}>
            {['globe','intel'].map(id=>(
              <div key={id} onClick={()=>setActivePane(id)} style={{fontSize:12,fontWeight:activePane===id?500:400,color:activePane===id?'var(--ink)':'var(--ink3)',padding:'0 13px',height:24,display:'flex',alignItems:'center',cursor:'pointer',borderRadius:'var(--r-sm)',background:activePane===id?'var(--elev)':'transparent',border:activePane===id?'1px solid var(--edge2)':'1px solid transparent',transition:'all .2s',userSelect:'none'}}>{id==='globe'?'Globe View':'Intelligence'}</div>
            ))}
            <div style={{marginLeft:'auto',display:'flex',alignItems:'center'}}>
              <div style={{display:'flex',alignItems:'center',gap:10,background:'var(--elev)',border:'1px solid var(--edge2)',padding:'5px 14px',borderRadius:'var(--r-md)'}}>
                <div style={{fontSize:9,fontWeight:400,letterSpacing:1,color:'var(--ink3)',textTransform:'uppercase'}}>Global GTI</div>
                <div style={{fontFamily:'var(--mono)',fontSize:20,fontWeight:400,lineHeight:1,transition:'color .4s',color:avgGti?gtiCss(avgGti):'var(--ink)'}}>{avgGti||'--'}</div>
                <div className={`risk-badge ${avgGti?badgeClass(globalRisk):'rb-load'}`} style={{fontSize:9,fontWeight:500,letterSpacing:'.8px',padding:'2px 8px',border:'1px solid',textTransform:'uppercase',borderRadius:4,...(!avgGti?{color:'var(--ink3)',borderColor:'var(--edge)'}:{})}}>{avgGti?globalRisk:'Loading'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* MARKET STRIP */}
        <div style={{flexShrink:0,height:34,display:'flex',alignItems:'center',background:'rgba(4,8,15,0.88)',borderBottom:'1px solid var(--edge)',backdropFilter:'blur(12px)',overflow:'hidden'}}>
          <div style={{fontSize:9,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink4)',textTransform:'uppercase',padding:'0 14px',flexShrink:0,whiteSpace:'nowrap',borderRight:'1px solid var(--edge)',height:'100%',display:'flex',alignItems:'center'}}>Markets</div>
          <div style={{display:'flex',alignItems:'center',flex:1,overflow:'hidden'}}>
            {MARKET_BASE.map(m=>{
              const s=marketState[m.id]||m; const diff=s.val-s.prev; const pct=(diff/(s.prev||1))*100;
              const cls=diff>0.0001?'up':diff<-0.0001?'down':'flat';
              const arr=diff>0.0001?'▲':diff<-0.0001?'▼':'—';
              const fmt=s.val>=1000?s.val.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):s.val>=10?s.val.toFixed(2):s.val.toFixed(4);
              return (
                <div key={m.id} style={{display:'flex',alignItems:'center',gap:7,padding:'0 15px',height:'100%',flexShrink:0,borderRight:'1px solid var(--edge)',cursor:'default'}}>
                  <span style={{fontSize:10,fontWeight:500,color:'var(--ink2)',whiteSpace:'nowrap'}}>{m.name}</span>
                  <span style={{fontFamily:'var(--mono)',fontSize:11,fontWeight:400,color:'var(--ink)',whiteSpace:'nowrap'}}>{fmt}</span>
                  <span style={{fontSize:10,whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:2,color:cls==='up'?'var(--up)':cls==='down'?'var(--down)':'var(--flat)'}}>{arr} {Math.abs(pct).toFixed(2)}%</span>
                </div>
              );
            })}
          </div>
          <div style={{marginLeft:'auto',padding:'0 12px',flexShrink:0,fontSize:9,fontWeight:300,color:'var(--ink4)',whiteSpace:'nowrap'}}>{mktUpdated}</div>
        </div>

        {/* IMPACT STRIP */}
        <div style={{flexShrink:0,display:'flex',alignItems:'stretch',background:'rgba(6,12,24,0.9)',borderBottom:'1px solid var(--edge)',overflow:'hidden',height:38}}>
          <div style={{fontSize:8,fontWeight:500,letterSpacing:'1.5px',color:'var(--ink4)',textTransform:'uppercase',padding:'0 12px',flexShrink:0,borderRight:'1px solid var(--edge)',display:'flex',alignItems:'center',whiteSpace:'nowrap',gap:6}}>GTI Market Signal <span style={{fontSize:8,fontWeight:400,color:'rgba(251,191,36,0.55)',letterSpacing:0}}>· Predictive only — not financial advice</span></div>
          <div style={{display:'flex',alignItems:'center',flex:1,overflow:'hidden',padding:'0 4px'}}>
            {impactSignals.map((s,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'0 14px',height:'100%',flexShrink:0,borderRight:'1px solid var(--edge)'}}>
                <span style={{fontSize:10,fontWeight:500,color:'var(--ink2)'}}>{s.asset}</span>
                <span style={{fontSize:10,fontWeight:500,display:'flex',alignItems:'center',gap:4,color:s.signal==='bullish'?'#4ade80':s.signal==='bearish'?'#f87171':'#fbbf24'}}>{s.signal==='bullish'?'▲':s.signal==='bearish'?'▼':'—'} {s.signal.toUpperCase()}</span>
                <span style={{fontSize:9,fontWeight:300,color:'var(--ink3)'}}>{s.reason}</span>
              </div>
            ))}
          </div>
        </div>

        {/* MAIN */}
        <div style={{flex:1,minHeight:0,display:'flex',overflow:'hidden',flexDirection:'column',position:'relative'}}>
          {/* GLOBE PANE */}
          {activePane==='globe'&&(
            <div style={{display:'flex',flex:1,minHeight:0,flexDirection:'column',overflow:'hidden'}}>
              <div style={{flex:1,minHeight:0,display:'flex',flexDirection:'row',overflow:'hidden'}}>
                <div style={{flex:1,minWidth:0,display:'flex',flexDirection:'column',overflow:'hidden'}}>
                  <Globe countries={countries} relations={relations} selectedCountry={selectedCountry} onCountrySelect={openReport} showRelations={showRelations} />
                  {/* Legend */}
                  <div style={{height:34,flexShrink:0,display:'flex',alignItems:'center',gap:16,padding:'0 16px',background:'rgba(4,8,15,.9)',borderTop:'1px solid var(--edge)',backdropFilter:'blur(8px)'}}>
                    <div style={{fontSize:9,fontWeight:400,letterSpacing:'1.5px',color:'var(--ink3)',textTransform:'uppercase'}}>Tension Index</div>
                    <div style={{display:'flex',gap:14}}>
                      {[['#166534','Low 0–29'],['#b45309','Med 30–54'],['#b91c1c','High 55–74'],['#7f1d1d','Critical 75+']].map(([bg,label])=>(
                        <div key={label} style={{display:'flex',alignItems:'center',gap:5,fontSize:10,fontWeight:300,color:'var(--ink3)'}}>
                          <div style={{width:8,height:8,borderRadius:2,background:bg}}></div>{label}
                        </div>
                      ))}
                    </div>
                    <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:10}}>
                      <button onClick={()=>setShowRelations(p=>!p)} style={{fontSize:10,fontWeight:400,padding:'4px 12px',border:'1px solid',borderRadius:'var(--r-sm)',backdropFilter:'blur(8px)',cursor:'pointer',transition:'all .2s',...(showRelations?{color:'var(--blue)',borderColor:'rgba(106,171,255,.35)',background:'rgba(106,171,255,.08)'}:{color:'var(--ink3)',borderColor:'var(--edge2)',background:'var(--glass)'})}}>Relations</button>
                      <span style={{fontSize:10,fontWeight:300,color:'var(--ink3)'}}>{Object.keys(countries).length ? `${Object.keys(countries).length} countries` : '— countries'}</span>
                    </div>
                  </div>
                  {/* Bottom Bar */}
                  <div style={{flexShrink:0,height:100,background:'rgba(4,8,15,0.93)',borderTop:'1px solid var(--edge2)',display:'flex',overflow:'hidden',backdropFilter:'blur(16px)'}}>
                    <div style={{width:210,flexShrink:0,borderRight:'1px solid var(--edge)',padding:'10px 14px',display:'flex',flexDirection:'column',gap:6}}>
                      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                        <span style={{fontSize:9,fontWeight:500,letterSpacing:'1.2px',color:'var(--ink3)',textTransform:'uppercase'}}>GTI Trend</span>
                        <span style={{fontFamily:'var(--mono)',fontSize:22,fontWeight:400,lineHeight:1,color:avgGti?gtiCss(avgGti):'var(--ink)'}}>{avgGti||'--'}</span>
                      </div>
                      <div style={{fontSize:9,fontWeight:300,color:'var(--ink3)'}}>{avgGti?(avgGti>=75?'Critical':avgGti>=55?'High':avgGti>=30?'Medium':'Low')+' tension globally':'Global tension index'}</div>
                      <Sparkline history={gtiHistory} gtiVal={avgGti} />
                    </div>
                    <div style={{flex:1,display:'flex',gap:0,overflow:'hidden'}}>
                      {topArticles.map((a,i)=>{
                        const col=a._gti>=75?'#ef4444':a._gti>=55?'#f87171':a._gti>=30?'#fbbf24':'#4ade80';
                        return(
                          <div key={i} onClick={()=>openReport(a._region)} style={{flex:1,minWidth:0,borderRight:i<3?'1px solid var(--edge)':'none',padding:'10px 14px',cursor:'pointer',transition:'background .15s',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
                            <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:6}}>
                              <div style={{width:3,flexShrink:0,borderRadius:2,alignSelf:'stretch',background:col}}></div>
                              <div style={{display:'flex',flexDirection:'column',gap:2,minWidth:0}}>
                                <div style={{fontSize:9,fontWeight:500,letterSpacing:'.5px',color:'var(--ink3)'}}>{a._region.toUpperCase()} · {a._risk}</div>
                                <div style={{fontSize:11,fontWeight:400,color:'var(--ink)',lineHeight:1.4,overflow:'hidden',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical'}}>{a.title||''}</div>
                              </div>
                            </div>
                            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                              <span style={{fontSize:9,fontWeight:300,color:'var(--ink4)'}}>{a.source?.name||'Wire'} · {timeAgo(a.publishedAt)}</span>
                              <span className={`nc-badge ${badgeClass(a._risk)}`} style={{fontSize:8,fontWeight:500,letterSpacing:'.5px',padding:'1px 6px',border:'1px solid',borderRadius:3}}>{a._risk}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <RightPanel countries={countries} selectedCountry={selectedCountry} onSelect={(name)=>{if(name){setSelectedCountry(name);openReport(name);}else setSelectedCountry(null);}} />
              </div>
              {/* Ticker */}
              <div style={{height:30,flexShrink:0,display:'flex',alignItems:'center',overflow:'hidden',background:'rgba(248,113,113,.06)',borderTop:'1px solid rgba(248,113,113,.18)'}}>
                <div style={{flexShrink:0,padding:'0 14px',height:'100%',display:'flex',alignItems:'center',gap:6,fontSize:10,fontWeight:500,color:'#f87171',background:'rgba(248,113,113,.1)',borderRight:'1px solid rgba(248,113,113,.2)',whiteSpace:'nowrap'}}>
                  <div style={{width:5,height:5,borderRadius:'50%',background:'#f87171',flexShrink:0,animation:'livepip 2s ease infinite'}}></div>Intelligence Feed
                </div>
                <div style={{flex:1,overflow:'hidden'}}>
                  <div style={{display:'flex',alignItems:'center',whiteSpace:'nowrap',animation:'ticker-scroll 80s linear infinite'}}>
                    {[...tickerItems,...tickerItems].map((item,i)=>(
                      <span key={i} style={{display:'inline-flex',alignItems:'center',gap:8,padding:'0 22px',fontSize:10,fontWeight:300,color:'var(--ink2)',borderRight:'1px solid var(--edge)',flexShrink:0}}>
                        <span style={{fontSize:9,fontWeight:500,background:'rgba(106,171,255,.1)',border:'1px solid rgba(106,171,255,.2)',color:'var(--blue)',padding:'1px 7px',borderRadius:3,whiteSpace:'nowrap'}}>{item.country}</span>
                        <span style={{color:'var(--ink4)'}}>—</span>
                        {item.title}{item.full?'…':''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INTEL PANE */}
          {activePane==='intel'&&(
            <div style={{flex:1,overflowY:'auto',display:'flex',flexWrap:'wrap',alignContent:'start',padding:20,gap:14,background:'var(--void)'}}>
              <IntelPane countries={countries} onSelect={openReport} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
