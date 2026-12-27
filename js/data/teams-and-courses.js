function singleSharpChicane(p, centerP, dir) {
  var d = (p - centerP) / 0.14;
  var env = Math.exp(-d * d);
  var bend = Math.tanh(d * 2.4) * 170 * dir;
  var snap = Math.exp(-Math.pow(d * 2.8, 2)) * 110 * (-dir);
  return env * (bend + snap);
}

function chicaneWave(p) {
  var base = Math.sin(p) * 50;
  var ch1 = singleSharpChicane(p, 1.95, 1);
  var ch2 = singleSharpChicane(p, 4.15, -1);
  return base + ch1 + ch2;
}

var chicaneCenters = [1.95, 4.15];

function monacoCourseWave(p) {
  var base = Math.sin(p * 1.15 + 0.2) * 34 + Math.sin(p * 2.3 - 0.5) * 22;
  var turns = [
    { c: 0.62, d: 1, w: 0.105, a: 108 },
    { c: 1.28, d: -1, w: 0.090, a: 126 },
    { c: 1.72, d: 1, w: 0.080, a: 142 },
    { c: 2.22, d: -1, w: 0.090, a: 118 },
    { c: 3.18, d: 1, w: 0.105, a: 112 },
    { c: 4.10, d: -1, w: 0.085, a: 132 },
    { c: 5.12, d: 1, w: 0.095, a: 116 }
  ];
  var value = base;
  for (var i = 0; i < turns.length; i++) {
    var t = turns[i];
    var delta = Math.atan2(Math.sin(p - t.c), Math.cos(p - t.c));
    var d = delta / t.w;
    value += Math.tanh(d * 1.8) * t.a * t.d * Math.exp(-d * d * 0.18);
  }
  return value;
}

function monacoElevation(p) {
  return 22 * Math.sin(p * 1.1 - 0.4) + 13 * Math.sin(p * 2.8 + 0.7) + 5 * Math.sin(p * 5.2 - 0.3);
}

function localizedTurnWave(p, turns, base) {
  var value = base || 0;
  for (var i = 0; i < turns.length; i++) {
    var t = turns[i];
    var delta = Math.atan2(Math.sin(p - t.c), Math.cos(p - t.c));
    var d = delta / t.w;
    value += Math.tanh(d * 1.65) * t.a * t.d * Math.exp(-d * d * 0.16);
  }
  return value;
}
function silverstoneCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.42,d:1,w:.18,a:92},{c:1.05,d:-1,w:.16,a:105},{c:1.72,d:1,w:.20,a:115},
    {c:2.52,d:-1,w:.17,a:92},{c:3.35,d:1,w:.19,a:108},{c:4.28,d:-1,w:.16,a:100},{c:5.28,d:1,w:.20,a:112}
  ], Math.sin(p*1.1)*22);
}
function monzaCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.78,d:1,w:.075,a:145},{c:1.02,d:-1,w:.075,a:142},
    {c:2.35,d:1,w:.08,a:130},{c:2.58,d:-1,w:.08,a:126},
    {c:4.08,d:1,w:.09,a:118},{c:4.34,d:-1,w:.09,a:116},
    {c:5.48,d:1,w:.10,a:102}
  ], Math.sin(p*0.75)*18);
}
function spaCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.48,d:1,w:.18,a:120},{c:1.12,d:-1,w:.20,a:105},{c:1.82,d:1,w:.22,a:135},
    {c:2.70,d:-1,w:.16,a:98},{c:3.45,d:1,w:.18,a:112},{c:4.32,d:-1,w:.20,a:125},{c:5.35,d:1,w:.18,a:108}
  ], Math.sin(p*1.4)*34 + Math.sin(p*2.2)*18);
}
function suzukaCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.38,d:1,w:.10,a:86},{c:.62,d:-1,w:.10,a:92},{c:.88,d:1,w:.11,a:98},
    {c:1.55,d:-1,w:.14,a:112},{c:2.18,d:1,w:.17,a:118},{c:3.08,d:-1,w:.12,a:105},
    {c:4.05,d:1,w:.10,a:95},{c:4.30,d:-1,w:.10,a:100},{c:5.35,d:1,w:.16,a:112}
  ], Math.sin(p*1.3)*18);
}
function interlagosCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.52,d:1,w:.14,a:110},{c:1.35,d:-1,w:.12,a:122},{c:2.25,d:1,w:.18,a:108},
    {c:3.25,d:-1,w:.14,a:116},{c:4.15,d:1,w:.18,a:104},{c:5.25,d:-1,w:.13,a:120}
  ], Math.sin(p*1.1)*32 + Math.sin(p*2.1)*15);
}
function redBullRingCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.72,d:1,w:.09,a:140},{c:1.55,d:-1,w:.12,a:112},{c:2.62,d:1,w:.10,a:132},
    {c:3.68,d:-1,w:.13,a:110},{c:4.82,d:1,w:.11,a:126}
  ], Math.sin(p*0.8)*25);
}
function singaporeCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.38,d:1,w:.08,a:118},{c:.82,d:-1,w:.08,a:120},{c:1.32,d:1,w:.07,a:128},
    {c:1.92,d:-1,w:.09,a:116},{c:2.55,d:1,w:.08,a:122},{c:3.20,d:-1,w:.07,a:130},
    {c:3.88,d:1,w:.09,a:118},{c:4.58,d:-1,w:.08,a:124},{c:5.35,d:1,w:.09,a:112}
  ], Math.sin(p*2)*12);
}
function montrealCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.82,d:1,w:.09,a:132},{c:1.08,d:-1,w:.09,a:126},
    {c:2.55,d:1,w:.10,a:120},{c:2.82,d:-1,w:.10,a:118},
    {c:4.12,d:1,w:.08,a:138},{c:4.38,d:-1,w:.08,a:134},
    {c:5.45,d:1,w:.11,a:110}
  ], Math.sin(p*0.8)*18);
}
function barcelonaCourseWave(p) {
  return localizedTurnWave(p, [
    {c:.52,d:1,w:.14,a:100},{c:1.18,d:-1,w:.12,a:112},{c:2.02,d:1,w:.16,a:105},
    {c:2.82,d:-1,w:.11,a:118},{c:3.62,d:1,w:.13,a:104},{c:4.55,d:-1,w:.12,a:110},
    {c:5.42,d:1,w:.14,a:96}
  ], Math.sin(p*1.0)*20);
}

function desertMirageWave(p) {
  return localizedTurnWave(p,[{c:.72,d:1,w:.24,a:72},{c:2.05,d:-1,w:.20,a:68},{c:3.42,d:1,w:.23,a:74},{c:5.18,d:-1,w:.19,a:62}],Math.sin(p*.55)*34+Math.sin(p*1.1)*18);
}
function dragonRidgeWave(p) {
  return localizedTurnWave(p,[{c:.48,d:1,w:.12,a:128},{c:1.02,d:-1,w:.10,a:116},{c:1.62,d:1,w:.11,a:138},{c:2.38,d:-1,w:.13,a:124},{c:3.24,d:1,w:.10,a:142},{c:4.18,d:-1,w:.12,a:130},{c:5.32,d:1,w:.11,a:136}],Math.sin(p*1.4)*38);
}
function neonBayWave(p) {
  return localizedTurnWave(p,[{c:.42,d:1,w:.075,a:118},{c:.88,d:-1,w:.075,a:120},{c:1.38,d:1,w:.07,a:126},{c:2.02,d:-1,w:.08,a:122},{c:2.72,d:1,w:.075,a:128},{c:3.46,d:-1,w:.07,a:124},{c:4.22,d:1,w:.08,a:118},{c:5.18,d:-1,w:.075,a:126}],Math.sin(p*2.6)*9);
}
function ironValleyWave(p) {
  return localizedTurnWave(p,[{c:.55,d:1,w:.075,a:148},{c:.92,d:-1,w:.07,a:152},{c:1.34,d:1,w:.075,a:146},{c:2.22,d:-1,w:.08,a:150},{c:2.62,d:1,w:.07,a:154},{c:3.55,d:-1,w:.075,a:148},{c:4.02,d:1,w:.07,a:152},{c:5.22,d:-1,w:.08,a:145}],Math.sin(p*1.8)*12);
}
function thunderRunWave(p) {
  return localizedTurnWave(p,[{c:.92,d:1,w:.22,a:82},{c:2.48,d:-1,w:.21,a:88},{c:4.22,d:1,w:.23,a:84}],Math.sin(p*.65)*22+Math.sin(p*1.3)*12);
}
function greenForestWave(p) {
  return localizedTurnWave(p,[{c:.42,d:1,w:.13,a:104},{c:.88,d:-1,w:.11,a:118},{c:1.52,d:1,w:.20,a:82},{c:2.42,d:-1,w:.10,a:132},{c:3.12,d:1,w:.18,a:88},{c:4.02,d:-1,w:.11,a:126},{c:4.82,d:1,w:.19,a:86},{c:5.52,d:-1,w:.12,a:112}],Math.sin(p*1.7)*28);
}
function skylineWave(p) {
  return localizedTurnWave(p,[{c:.62,d:1,w:.15,a:105},{c:1.52,d:-1,w:.13,a:116},{c:2.38,d:1,w:.16,a:108},{c:3.22,d:-1,w:.14,a:120},{c:4.18,d:1,w:.15,a:112},{c:5.22,d:-1,w:.13,a:118}],Math.sin(p*.9)*24);
}
function deadZoneWave(p) {
  return localizedTurnWave(p,[{c:.68,d:1,w:.10,a:128},{c:1.62,d:-1,w:.18,a:92},{c:2.52,d:1,w:.075,a:142},{c:3.48,d:-1,w:.20,a:86},{c:4.42,d:1,w:.07,a:148},{c:5.38,d:-1,w:.16,a:98}],Math.sin(p*1.2)*18);
}
function crossfireWave(p) {
  return localizedTurnWave(p,[{c:.48,d:1,w:.07,a:132},{c:.72,d:-1,w:.07,a:130},{c:1.72,d:1,w:.08,a:138},{c:1.98,d:-1,w:.075,a:136},{c:3.12,d:1,w:.07,a:142},{c:3.38,d:-1,w:.07,a:140},{c:4.58,d:1,w:.08,a:134},{c:4.84,d:-1,w:.075,a:132}],Math.sin(p*2.1)*14);
}
function oceanLinkWave(p) {
  return localizedTurnWave(p,[{c:.58,d:1,w:.20,a:96},{c:1.62,d:-1,w:.17,a:112},{c:2.68,d:1,w:.22,a:92},{c:3.72,d:-1,w:.18,a:116},{c:4.82,d:1,w:.20,a:100}],Math.sin(p*.8)*26+Math.sin(p*1.6)*15);
}

var courses = {
  mix: {
    name: "コースA（標準ミックス）",
    grass: "#26632b",
    road: "#343942",
    roadWidth: 172,
    fn: function(p) { return Math.sin(p * 2) * 115 + Math.sin(p * 5) * 58; },
    elevationFn: function(p) { return 34 * Math.sin(p - 0.35) + 18 * Math.sin(p * 2 + 0.6) + 7 * Math.sin(p * 4 - 0.2); }
  },
  tech: {
    name: "コースB（テクニカル）",
    grass: "#2d5a3c",
    road: "#2f343d",
    roadWidth: 172,
    fn: function(p) { return Math.sin(p * 3) * 125 + Math.sin(p * 8) * 72; },
    elevationFn: function(p) { return 48 * Math.sin(p * 1.2 + 0.2) + 22 * Math.sin(p * 3 - 0.7) + 9 * Math.sin(p * 5 + 0.4); }
  },
  speed: {
    name: "コースC（ハイスピード）",
    grass: "#3b5e2b",
    road: "#383d47",
    roadWidth: 172,
    fn: function(p) { return Math.sin(p * 1) * 105 + Math.sin(p * 3) * 42; },
    elevationFn: function(p) { return 58 * Math.sin(p * 0.8 - 0.5) + 15 * Math.sin(p * 2.1 + 0.9) + 5 * Math.sin(p * 4.2); }
  },
  chicane: {
    name: "コースD（急シケイン）",
    grass: "#2e5735",
    road: "#30353e",
    roadWidth: 172,
    fn: chicaneWave,
    elevationFn: function(p) { return 28 * Math.sin(p + 0.1) + 31 * Math.sin(p * 2.5 - 0.8) + 12 * Math.sin(p * 5.5 + 0.3); }
  },
  wide: {
    name: "コースE（ワイド・超広幅ストレート）",
    grass: "#245c32",
    road: "#363c46",
    roadWidth: 345,
    fn: function(p) { return 0; },
    elevationFn: function(p) { return 42 * Math.sin(p - 0.9) + 12 * Math.sin(p * 2 + 0.25); }
  },
  narrow: {
    name: "コースF（ナロー・2/3幅カーブ）",
    grass: "#2a5738",
    road: "#323740",
    roadWidth: 115,
    fn: function(p) { return Math.sin(p * 2) * 85 + Math.sin(p * 4) * 35; },
    elevationFn: function(p) { return 39 * Math.sin(p * 1.4 + 0.5) + 26 * Math.sin(p * 3.2 - 0.4) + 8 * Math.sin(p * 6); }
  },
  monaco: {
    name: "リヴィエラ・ストリート（狭路・低速ヘアピン）",
    grass: "#31583b",
    road: "#343942",
    roadWidth: 115,
    fn: monacoCourseWave,
    elevationFn: monacoElevation
  },
  silverstone: {
    name: "グリーンフィールドGP（高速コーナー連続）",
    grass: "#3c6735", road: "#343942", roadWidth: 172, fn: silverstoneCourseWave,
    elevationFn: function(p) { return 16*Math.sin(p*1.1)+8*Math.sin(p*2.4+0.3); }
  },
  monza: {
    name: "ロンバルディア・スピードウェイ（超高速・シケイン）",
    grass: "#376333", road: "#343942", roadWidth: 172, fn: monzaCourseWave,
    elevationFn: function(p) { return 10*Math.sin(p*0.8)+5*Math.sin(p*2.1); }
  },
  spa: {
    name: "アルペン・フォレスト（山岳・高速複合）",
    grass: "#315b37", road: "#343942", roadWidth: 172, fn: spaCourseWave,
    elevationFn: function(p) { return 62*Math.sin(p*0.85-0.5)+24*Math.sin(p*2.0+0.4)+8*Math.sin(p*4.1); }
  },
  suzuka: {
    name: "サクラ・テクニカル（連続S字・複合コーナー）",
    grass: "#35613b", road: "#343942", roadWidth: 172, fn: suzukaCourseWave,
    elevationFn: function(p) { return 28*Math.sin(p*1.1)+14*Math.sin(p*2.8-0.5)+5*Math.sin(p*5); }
  },
  interlagos: {
    name: "サンパウロ・ヒル（起伏・リズム変化）",
    grass: "#41663a", road: "#343942", roadWidth: 172, fn: interlagosCourseWave,
    elevationFn: function(p) { return 55*Math.sin(p*1.0-0.7)+23*Math.sin(p*2.3)+8*Math.sin(p*4.5); }
  },
  redbullring: {
    name: "アルペン・リンク（高低差・高速コーナー）",
    grass: "#4a6c3a", road: "#343942", roadWidth: 172, fn: redBullRingCourseWave,
    elevationFn: function(p) { return 58*Math.sin(p*0.9-0.6)+20*Math.sin(p*2.2)+6*Math.sin(p*4); }
  },
  singapore: {
    name: "マリーナ・ナイトサーキット（夜間市街地）",
    grass: "#4b5942", road: "#343942", roadWidth: 150, fn: singaporeCourseWave,
    elevationFn: function(p) { return 8*Math.sin(p*1.2)+4*Math.sin(p*3.1); }
  },
  montreal: {
    name: "セントローレンス・パーク（ストップ＆ゴー）",
    grass: "#38623a", road: "#343942", roadWidth: 172, fn: montrealCourseWave,
    elevationFn: function(p) { return 12*Math.sin(p*0.9)+6*Math.sin(p*2.5); }
  },
  barcelona: {
    name: "イベリア・グランプリサーキット（総合テクニカル）",
    grass: "#657044", road: "#343942", roadWidth: 172, fn: barcelonaCourseWave,
    elevationFn: function(p) { return 22*Math.sin(p*1.0-0.3)+11*Math.sin(p*2.6)+4*Math.sin(p*5); }
  },
  desertmirage: { name:"砂漠の蜃気楼（超高速・長直線）", grass:"#b59a62", road:"#45413a", roadWidth:172, fn:desertMirageWave, elevationFn:function(p){return 8*Math.sin(p*.7)+4*Math.sin(p*1.4);} },
  dragonridge: { name:"ドラゴンリッジ（険しい山岳・急勾配）", grass:"#526044", road:"#343942", roadWidth:172, fn:dragonRidgeWave, elevationFn:function(p){return 92*Math.sin(p*.9-.4)+38*Math.sin(p*2.2)+14*Math.sin(p*4.5);} },
  neonbay: { name:"ネオンベイ（夜景の超低速市街地）", grass:"#263b49", road:"#292d39", roadWidth:150, fn:neonBayWave, elevationFn:function(p){return 5*Math.sin(p*1.2)+3*Math.sin(p*2.8);} },
  ironvalley: { name:"アイアンバレー（極狭・連続ヘアピン）", grass:"#454b43", road:"#30343a", roadWidth:115, fn:ironValleyWave, elevationFn:function(p){return 18*Math.sin(p*1.1)+9*Math.sin(p*3.2);} },
  thunderrun: { name:"サンダーラン（超高速S字）", grass:"#64734b", road:"#343942", roadWidth:172, fn:thunderRunWave, elevationFn:function(p){return 24*Math.sin(p*.8)+10*Math.sin(p*1.6);} },
  greenforest: { name:"グリーンフォレスト（緩急変化の森林コース）", grass:"#174d2b", road:"#343942", roadWidth:172, fn:greenForestWave, elevationFn:function(p){return 42*Math.sin(p*1.0)+20*Math.sin(p*2.7)+8*Math.sin(p*5.1);} },
  skyline: { name:"スカイライン（極端な高低差）", grass:"#596b79", road:"#343942", roadWidth:172, fn:skylineWave, elevationFn:function(p){return 125*Math.sin(p*.8-.3)+48*Math.sin(p*1.7)+18*Math.sin(p*3.4);} },
  deadzone: { name:"デッドゾーン（極端な道幅変化を想定した難所）", grass:"#56534a", road:"#343942", roadWidth:150, fn:deadZoneWave, elevationFn:function(p){return 30*Math.sin(p*1.0)+14*Math.sin(p*2.6);} },
  crossfire: { name:"クロスファイア（複合シケイン連続）", grass:"#5c5144", road:"#343942", roadWidth:172, fn:crossfireWave, elevationFn:function(p){return 20*Math.sin(p*1.2)+9*Math.sin(p*3.0);} },
  oceanlink: { name:"オーシャンリンク（海岸沿い高速複合）", grass:"#397c82", road:"#343942", roadWidth:172, fn:oceanLinkWave, elevationFn:function(p){return 34*Math.sin(p*.9)+15*Math.sin(p*2.1);} },
  indoordome: { name:"インドア・ドームサーキット（全天候型・屋内）", grass:"#343a43", road:"#454b55", roadWidth:172, fn:function(p){return Math.sin(p*1.5)*82+Math.sin(p*3.2)*34;}, elevationFn:function(p){return 4*Math.sin(p*1.1)+2*Math.sin(p*2.3);}, indoor:true }
};

var courseWeatherProfiles = {
  mix: { weights:[55,28,13,4], volatility:"medium" },
  tech: { weights:[38,36,20,6], volatility:"medium" },
  speed: { weights:[72,20,7,1], volatility:"low" },
  chicane: { weights:[55,28,13,4], volatility:"medium" },
  wide: { weights:[82,13,4,1], volatility:"low" },
  narrow: { weights:[35,35,23,7], volatility:"high" },
  monaco: { weights:[55,30,12,3], volatility:"medium" },
  silverstone: { weights:[38,35,21,6], volatility:"medium" },
  monza: { weights:[72,20,7,1], volatility:"low" },
  spa: { weights:[25,34,28,13], volatility:"very_high" },
  suzuka: { weights:[35,34,23,8], volatility:"high" },
  interlagos: { weights:[43,25,22,10], volatility:"high" },
  redbullring: { weights:[58,27,12,3], volatility:"medium" },
  singapore: { weights:[25,30,30,15], volatility:"high" },
  montreal: { weights:[58,27,12,3], volatility:"medium" },
  barcelona: { weights:[75,18,6,1], volatility:"low" },
  desertmirage: { weights:[94,5,1,0], volatility:"low" },
  dragonridge: { weights:[15,30,35,20], volatility:"very_high" },
  neonbay: { weights:[18,27,35,20], volatility:"medium" },
  ironvalley: { weights:[32,33,25,10], volatility:"high" },
  thunderrun: { weights:[78,17,4,1], volatility:"low" },
  greenforest: { weights:[28,35,27,10], volatility:"high" },
  skyline: { weights:[20,30,32,18], volatility:"very_high" },
  deadzone: { weights:[92,6,2,0], volatility:"low" },
  crossfire: { weights:[58,27,12,3], volatility:"medium" },
  oceanlink: { weights:[22,30,32,16], volatility:"high" },
  indoordome: { weights:[100,0,0,0], volatility:"fixed", fixed:"clear" }
};

var courseWeatherByKey = {
  mix:"clear", tech:"cloudy", speed:"clear", chicane:"rain", wide:"clear", narrow:"cloudy",
  monaco:"clear", silverstone:"cloudy", monza:"clear", spa:"rain", suzuka:"cloudy",
  interlagos:"rain", redbullring:"cloudy", singapore:"rain", montreal:"cloudy", barcelona:"clear",
  desertmirage:"clear", thunderrun:"cloudy", oceanlink:"cloudy", indoordome:"clear", greenforest:"rain",
  skyline:"cloudy", dragonridge:"rain", neonbay:"clear", ironvalley:"cloudy", deadzone:"rain", crossfire:"cloudy"
};
Object.keys(courses).forEach(function(key) {
  courses[key].initialWeather = courseWeatherByKey[key] || "clear";
});

var courseElevationProfiles = {};
Object.keys(courses).forEach(function(courseKey) {
  courseElevationProfiles[courseKey] = courses[courseKey].elevationFn;
});

var cars = {
  std: { name: "バランス型", body: "#1f6feb", wing: "#79c0ff", maxSpd: 21.2, accel: 0.38, steer: 1.10, wear: 1.0, turbo: 1.18, desc: "万能型（ブルー）" },
  spd: { name: "最高速型", body: "#da3633", wing: "#ffa657", maxSpd: 22.4, accel: 0.42, steer: 0.92, wear: 1.25, turbo: 1.24, desc: "直線＆ターボ重視（レッド）" },
  grip: { name: "コーナリング型", body: "#2ea043", wing: "#f2cc60", maxSpd: 20.4, accel: 0.36, steer: 1.38, wear: 0.68, turbo: 1.15, desc: "旋回＆タイヤ温存（グリーン）" },
  light: { name: "軽量ノンターボ型", body: "#c9d1d9", wing: "#58a6ff", maxSpd: 22.0, accel: 0.46, steer: 1.24, wear: 0.82, turbo: 0, noTurbo: true, desc: "軽量化による高い通常加速・最高速（ターボ非搭載）" },
  invincible: { name: "無敵型（テスト用）", body: "#ffd60a", wing: "#ffffff", maxSpd: 22.0, accel: 0.42, steer: 1.25, wear: 0.0, turbo: 1.25, invincible: true, desc: "HP・タイヤ・ターボ減少なし（テスト用・ゴールド）" }
};

var diffs = {
  easy: { label: "EASY", rMul: 0.99, cBrake: 0.84, wMul: 0.9, lFreq: 0.014, cLoss: 0.60, dmg: 16, turboPower: 1.00 },
  normal: { label: "NORMAL", rMul: 1.045, cBrake: 0.91, wMul: 1.1, lFreq: 0.022, cLoss: 0.46, dmg: 22, turboPower: 0.70 },
  hard: { label: "HARD", rMul: 1.09, cBrake: 0.96, wMul: 1.35, lFreq: 0.032, cLoss: 0.35, dmg: 30, turboPower: 0.40 }
};

var teamPalette = [
  { code: "FER", body: "#dc0000", wing: "#ffd60a", sub: "#141820", helmet: "#ffd60a" },
  { code: "NIC", body: "#1f6feb", wing: "#16181d", sub: "#58a6ff", helmet: "#f0f6fc" },
  { code: "VLT", body: "#6f42c1", wing: "#39d353", sub: "#f0f6fc", helmet: "#39d353" },
  { code: "MCL", body: "#ff8000", wing: "#1b1f26", sub: "#2ea8ff", helmet: "#ff8000" },
  { code: "MER", body: "#b8c2cc", wing: "#00d2be", sub: "#161b22", helmet: "#00d2be" },
  { code: "COR", body: "#ff6b6b", wing: "#2b2d42", sub: "#edf2f4", helmet: "#edf2f4" },
  { code: "RBR", body: "#141c3a", wing: "#e10600", sub: "#ffd60a", helmet: "#ffd60a" },
  { code: "WIL", body: "#f4f6f9", wing: "#1d4ed8", sub: "#d97706", helmet: "#1d4ed8" },
  { code: "LOT", body: "#16181d", wing: "#d4af37", sub: "#f0f6fc", helmet: "#f0f6fc" },
  { code: "BEN", body: "#1e90ff", wing: "#4cd964", sub: "#ffd60a", helmet: "#ffd60a" },
  { code: "ALP", body: "#ff4da6", wing: "#0077cc", sub: "#141820", helmet: "#f0f6fc" },
  { code: "ARA", body: "#2e8540", wing: "#d4af37", sub: "#141820", helmet: "#ffd60a" },
  { code: "AST", body: "#00594f", wing: "#cedc00", sub: "#f0f6fc", helmet: "#cedc00" },
  { code: "JOR", body: "#f5c71a", wing: "#14161a", sub: "#dc2626", helmet: "#dc2626" },
  { code: "ROO", body: "#f5c71a", wing: "#39d353", sub: "#141820", helmet: "#f0f6fc" }
];

var rivalSpecs = [
  { spd: 21.5, lane: -75, wear: 1.12, turbo: 1.22 },
  { spd: 21.1, lane: 65, wear: 0.98, turbo: 1.18 },
  { spd: 20.7, lane: -30, wear: 0.92, turbo: 1.17 },
  { spd: 20.3, lane: 95, wear: 0.92, turbo: 1.17 },
  { spd: 19.9, lane: -105, wear: 0.74, turbo: 1.15 },
  { spd: 19.5, lane: 20, wear: 0.74, turbo: 1.15 },
  { spd: 19.1, lane: -55, wear: 1.12, turbo: 1.22 },
  { spd: 21.3, lane: -15, wear: 0.98, turbo: 1.18 },
  { spd: 20.6, lane: 45, wear: 0.92, turbo: 1.17 },
  { spd: 19.8, lane: -88, wear: 0.74, turbo: 1.15 },
  { spd: 21.0, lane: 80, wear: 1.12, turbo: 1.22 },
  { spd: 20.2, lane: -65, wear: 0.98, turbo: 1.18 },
  { spd: 19.4, lane: 10, wear: 0.92, turbo: 1.17 },
  { spd: 21.4, lane: -42, wear: 1.10, turbo: 1.21 },
  { spd: 20.8, lane: 55, wear: 0.96, turbo: 1.18 },
  { spd: 20.4, lane: -95, wear: 0.88, turbo: 1.16 },
  { spd: 20.0, lane: 32, wear: 0.82, turbo: 1.16 },
  { spd: 19.6, lane: -20, wear: 0.76, turbo: 1.15 },
  { spd: 19.2, lane: 88, wear: 0.90, turbo: 1.17 }
];

var driverMaster = {
  NPC_01: { qualifyingAbility: 0.920, consistency: 0.96 },
  NPC_02: { qualifyingAbility: 0.935, consistency: 0.94 },
  NPC_03: { qualifyingAbility: 0.950, consistency: 0.95 },
  NPC_04: { qualifyingAbility: 0.965, consistency: 0.91 },
  NPC_05: { qualifyingAbility: 0.980, consistency: 0.93 },
  NPC_06: { qualifyingAbility: 1.000, consistency: 0.90 },
  NPC_07: { qualifyingAbility: 1.035, consistency: 0.88 },
  NPC_08: { qualifyingAbility: 0.945, consistency: 0.94 },
  NPC_09: { qualifyingAbility: 0.970, consistency: 0.92 },
  NPC_10: { qualifyingAbility: 1.015, consistency: 0.89 },
  NPC_11: { qualifyingAbility: 0.955, consistency: 0.93 },
  NPC_12: { qualifyingAbility: 0.985, consistency: 0.91 },
  NPC_13: { qualifyingAbility: 1.025, consistency: 0.88 },
  NPC_14: { qualifyingAbility: 0.930, consistency: 0.95 },
  NPC_15: { qualifyingAbility: 0.960, consistency: 0.93 },
  NPC_16: { qualifyingAbility: 0.990, consistency: 0.92 },
  NPC_17: { qualifyingAbility: 1.005, consistency: 0.90 },
  NPC_18: { qualifyingAbility: 1.030, consistency: 0.89 },
  NPC_19: { qualifyingAbility: 1.045, consistency: 0.87 }
};

var qualifyingSeasonYear = 1;

var teamMasterData = [
  { teamId:"TM_0001", ownerId:"OWN_0001", number:1, rank:"S", rankFrameColor:"rainbow", code:"FER", name:"フェラリオン", ownerName:"ミシェル", bodyColor:"#dc0000", wingColor:"#ffd60a", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0002", ownerId:"OWN_0002", number:2, rank:"S", rankFrameColor:"rainbow", code:"NIC", name:"ニコラス", ownerName:"ニック", bodyColor:"#1f6feb", wingColor:"#16181d", special:{ capitalBonus:true, rocketTechnology:true, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0003", ownerId:"OWN_0003", number:3, rank:"S", rankFrameColor:"rainbow", code:"VLT", name:"バイオレットバイパー", ownerName:"ヴァイオレット", bodyColor:"#6f42c1", wingColor:"#39d353", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"コード・色候補" },
  { teamId:"TM_0004", ownerId:"OWN_0004", number:4, rank:"A", rankFrameColor:"gold", code:"MCL", name:"マクラール", ownerName:"アイル", bodyColor:"#ff8000", wingColor:"#1b1f26", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0005", ownerId:"OWN_0005", number:5, rank:"A", rankFrameColor:"gold", code:"MER", name:"メルツァー", ownerName:"ルーク", bodyColor:"#b8c2cc", wingColor:"#00d2be", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0006", ownerId:"OWN_0006", number:6, rank:"A", rankFrameColor:"gold", code:"COR", name:"コーラルディープシー", ownerName:"コリンヌ", bodyColor:"#ff6b6b", wingColor:"#2b2d42", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"コード・色候補" },
  { teamId:"TM_0007", ownerId:"OWN_0007", number:7, rank:"B", rankFrameColor:"silverBlue", code:"RBR", name:"リベルタ", ownerName:"バスティアン", bodyColor:"#141c3a", wingColor:"#e10600", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0008", ownerId:"OWN_0008", number:8, rank:"B", rankFrameColor:"silverBlue", code:"WIL", name:"ウィルソン", ownerName:"クララ", bodyColor:"#f4f6f9", wingColor:"#1d4ed8", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0009", ownerId:"OWN_0009", number:9, rank:"B", rankFrameColor:"silverBlue", code:"LOT", name:"ロータリオ", ownerName:"キース", bodyColor:"#16181d", wingColor:"#d4af37", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0010", ownerId:"OWN_0010", number:10, rank:"C", rankFrameColor:"bronze", code:"BEN", name:"ベネット", ownerName:"フェルノ", bodyColor:"#1e90ff", wingColor:"#4cd964", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0011", ownerId:"OWN_0011", number:11, rank:"C", rankFrameColor:"bronze", code:"ALP", name:"アルパイン", ownerName:"アルノー", bodyColor:"#ff4da6", wingColor:"#0077cc", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0012", ownerId:"OWN_0012", number:12, rank:"C", rankFrameColor:"bronze", code:"ARA", name:"ペトロ・アラビア", ownerName:"ターカス", bodyColor:"#2e8540", wingColor:"#d4af37", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:true, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0013", ownerId:"OWN_0013", number:13, rank:"D", rankFrameColor:"emerald", code:"AST", name:"アストラル", ownerName:"ジェンセン", bodyColor:"#00594f", wingColor:"#cedc00", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0014", ownerId:"OWN_0014", number:14, rank:"D", rankFrameColor:"emerald", code:"JOR", name:"ジョルダニア", ownerName:"タクヤ", bodyColor:"#f5c71a", wingColor:"#14161a", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:false, prizeReduction:false }, status:"確定" },
  { teamId:"TM_0015", ownerId:"OWN_0015", number:15, rank:"D", rankFrameColor:"emerald", code:"ROO", name:"エフ・スタ", ownerName:"ケンジ", bodyColor:"#f5c71a", wingColor:"#39d353", special:{ capitalBonus:false, rocketTechnology:false, cashBonus:false, qualifyingImmunity:true, prizeReduction:true }, status:"確定" }
];

var teamMasterDataValid = teamMasterData.length === 15 && teamMasterData.every(function(team, index) {
  return team.teamId === "TM_" + String(index + 1).padStart(4, "0") &&
         team.ownerId === "OWN_" + String(index + 1).padStart(4, "0");
});

var npcDrivers30 = [
  { driverId: "DRV_0001", name: "L.ロッシ", rank: "S", teamId: "TM_0001", seat: "1st" },
  { driverId: "DRV_0002", name: "M.コンティ", rank: "S", teamId: "TM_0001", seat: "2nd" },
  { driverId: "DRV_0003", name: "NX-01 ボット", rank: "S", teamId: "TM_0002", seat: "1st" },
  { driverId: "DRV_0004", name: "K.ヴァンス", rank: "A", teamId: "TM_0002", seat: "2nd" },
  { driverId: "DRV_0005", name: "L.リン", rank: "S", teamId: "TM_0003", seat: "1st" },
  { driverId: "DRV_0006", name: "Z.チェン", rank: "A", teamId: "TM_0003", seat: "2nd" },
  { driverId: "DRV_0007", name: "R.シルバ", rank: "A", teamId: "TM_0004", seat: "1st" },
  { driverId: "DRV_0008", name: "T.ノリス", rank: "B", teamId: "TM_0004", seat: "2nd" },
  { driverId: "DRV_0009", name: "J.ハミルトン", rank: "A", teamId: "TM_0005", seat: "1st" },
  { driverId: "DRV_0010", name: "G.ラッセル", rank: "B", teamId: "TM_0005", seat: "2nd" },
  { driverId: "DRV_0011", name: "H.サトウ", rank: "A", teamId: "TM_0006", seat: "1st" },
  { driverId: "DRV_0012", name: "M.モリ", rank: "B", teamId: "TM_0006", seat: "2nd" },
  { driverId: "DRV_0013", name: "S.フェルスタッペン", rank: "B", teamId: "TM_0007", seat: "1st" },
  { driverId: "DRV_0014", name: "C.ペレス", rank: "B", teamId: "TM_0007", seat: "2nd" },
  { driverId: "DRV_0015", name: "A.アルボン", rank: "B", teamId: "TM_0008", seat: "1st" },
  { driverId: "DRV_0016", name: "L.サージェント", rank: "C", teamId: "TM_0008", seat: "2nd" },
  { driverId: "DRV_0017", name: "K.ライコネン", rank: "B", teamId: "TM_0009", seat: "1st" },
  { driverId: "DRV_0018", name: "V.ボッタス", rank: "C", teamId: "TM_0009", seat: "2nd" },
  { driverId: "DRV_0019", name: "F.アロンソ", rank: "C", teamId: "TM_0010", seat: "1st" },
  { driverId: "DRV_0020", name: "G.フィジケラ", rank: "C", teamId: "TM_0010", seat: "2nd" },
  { driverId: "DRV_0021", name: "P.ガスリー", rank: "C", teamId: "TM_0011", seat: "1st" },
  { driverId: "DRV_0022", name: "E.オコン", rank: "C", teamId: "TM_0011", seat: "2nd" },
  { driverId: "DRV_0023", name: "T.アル・サイード", rank: "C", teamId: "TM_0012", seat: "1st" },
  { driverId: "DRV_0024", name: "F.マッサ", rank: "D", teamId: "TM_0012", seat: "2nd" },
  { driverId: "DRV_0025", name: "L.ストロール", rank: "D", teamId: "TM_0013", seat: "1st" },
  { driverId: "DRV_0026", name: "D.リカルド", rank: "D", teamId: "TM_0013", seat: "2nd" },
  { driverId: "DRV_0027", name: "K.コバヤシ", rank: "D", teamId: "TM_0014", seat: "1st" },
  { driverId: "DRV_0028", name: "N.ヒュルケンベルグ", rank: "D", teamId: "TM_0014", seat: "2nd" },
  { driverId: "DRV_0029", name: "S.ツノダ", rank: "D", teamId: "TM_0015", seat: "1st" },
  { driverId: "DRV_0030", name: "O.ベアマン", rank: "D", teamId: "TM_0015", seat: "2nd" }
];

var npcDrivers30Valid = Array.isArray(npcDrivers30) && npcDrivers30.length === 30 && npcDrivers30.every(function(d, idx) {
  return d.driverId === "DRV_" + String(idx + 1).padStart(4, "0");
});

function applyPlayer1stSeatSwap(selectedTeamId) {
  var reservePool = [];
  var lineup = npcDrivers30.map(function(drv) {
    return {
      driverId: drv.driverId,
      name: drv.name,
      rank: drv.rank,
      teamId: drv.teamId,
      seat: drv.seat,
      isPlayer: false
    };
  });
  var displacedDriver = null;
  if (selectedTeamId) {
    for (var i = 0; i < lineup.length; i++) {
      if (lineup[i].teamId === selectedTeamId && lineup[i].seat === "1st") {
        displacedDriver = {
          driverId: lineup[i].driverId,
          name: lineup[i].name,
          rank: lineup[i].rank,
          fromTeamId: selectedTeamId,
          fromSeat: "1st",
          status: "reserve"
        };
        reservePool.push(displacedDriver);
        lineup[i] = {
          driverId: "PLAYER",
          name: "YOU",
          rank: null,
          teamId: selectedTeamId,
          seat: "1st",
          isPlayer: true
        };
        break;
      }
    }
  }
  return { lineup: lineup, reservePool: reservePool, displacedDriver: displacedDriver };
}

function buildThirtyCarEntrantList(selectedTeamId) {
  var swap = applyPlayer1stSeatSwap(selectedTeamId);
  var entrants = [];
  var entryNo = 1;
  for (var tIdx = 0; tIdx < teamMasterData.length; tIdx++) {
    var team = teamMasterData[tIdx];
    var bodyHex = team.bodyColor || "#59636e";
    var wingHex = team.wingColor || "#aab2bd";
    ["1st", "2nd"].forEach(function(seatRole) {
      var matched = null;
      for (var dIdx = 0; dIdx < swap.lineup.length; dIdx++) {
        if (swap.lineup[dIdx].teamId === team.teamId && swap.lineup[dIdx].seat === seatRole) {
          matched = swap.lineup[dIdx];
          break;
        }
      }
      var charName = matched ? matched.name : "TBD";
      entrants.push({
        entryNo: entryNo++,
        entrantId: team.teamId + "_" + seatRole,
        teamId: team.teamId,
        teamCode: team.code,
        teamName: team.name,
        teamRank: team.rank,
        seat: seatRole,
        driverId: matched ? matched.driverId : ("DRV_UNASSIGNED_" + entryNo),
        driverName: charName,
        displayLabel: charName + "：" + team.name,
        driverRank: matched ? matched.rank : null,
        isPlayer: !!(matched && matched.isPlayer),
        body: bodyHex,
        wing: wingHex
      });
    });
  }
  return {
    entrants: entrants,
    reservePool: swap.reservePool,
    displacedDriver: swap.displacedDriver
  };
}
