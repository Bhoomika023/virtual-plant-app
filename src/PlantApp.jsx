/**
 * 🌱 Virtual Plant That Grows With You — ULTIMATE v3
 *
 * ✨ NEW IN V3:
 *  🌤  Live weather widget (sunny/cloudy/rainy) — affects background sky + plant mood
 *  🌦  Rain mode — animated raindrops fall behind the plant, plant looks cozy
 *  ☀️  Sunny mode — sun rays spin, warm gradient sky
 *  🌡  Plant "mood messages" — changes based on tasks/water/weather
 *  📊  Weekly history chart — sparkline of last 7 days' points
 *  🎯  Daily goal setter — set a target, track % toward it with ring
 *  📝  Task categories with color tags (Work 💼 / Study 📚 / Health 💪 / Fun 🎮)
 *  ⏱   Focus timer (Pomodoro) — 25min timer, completing it rewards 2 pts
 *  🌈  Seasonal themes — Spring/Summer/Autumn/Winter auto or manual
 *  🦋  Butterfly visitor — appears when all tasks done
 *  📣  Plant talks! — speech bubble with rotating cute messages
 *  🎵  Ambient background music toggle (Web Audio procedural)
 *  💌  Daily motivational quote rotator
 */

import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────
// 🌿 CORE DATA
// ─────────────────────────────────────────────
const STAGES = [
  { name:"Seed",        min:0,  max:2,  emoji:"🌰", color:"#C8A97E" },
  { name:"Sprout",      min:3,  max:5,  emoji:"🌱", color:"#7ED957" },
  { name:"Small Plant", min:6,  max:9,  emoji:"🪴", color:"#4CAF50" },
  { name:"Tree",        min:10, max:Infinity, emoji:"🌳", color:"#2E7D32" },
];

const CATEGORIES = [
  { id:"work",   label:"Work",   emoji:"💼", color:"#7C9EFF" },
  { id:"study",  label:"Study",  emoji:"📚", color:"#FF9F7A" },
  { id:"health", label:"Health", emoji:"💪", color:"#7ED957" },
  { id:"fun",    label:"Fun",    emoji:"🎮", color:"#FF8FAB" },
  { id:"other",  label:"Other",  emoji:"✨", color:"#CDB4FF" },
];

const ACHIEVEMENTS = [
  { id:"first",   icon:"🌟", label:"First Step",    desc:"Complete your first task",    check:(p,t)=>t>=1    },
  { id:"sprout",  icon:"🌱", label:"Sprout!",        desc:"Reach Sprout stage",          check:(p)  =>p>=3    },
  { id:"five",    icon:"🔥", label:"On Fire",         desc:"Complete 5 tasks in one day", check:(p,t)=>t>=5    },
  { id:"thumb",   icon:"🪴", label:"Green Thumb",     desc:"Reach Small Plant stage",     check:(p)  =>p>=6    },
  { id:"tree",    icon:"🌳", label:"Tree Hugger",     desc:"Grow a full tree!",           check:(p)  =>p>=10   },
  { id:"streak3", icon:"📅", label:"Habit Forming",   desc:"3-day streak",                check:(p,t,s)=>s>=3  },
  { id:"allcat",  icon:"🌈", label:"Well Rounded",    desc:"Use all 5 task categories",   check:(p,t,s,cats)=>cats>=5 },
  { id:"water10", icon:"💧", label:"Hydrated",        desc:"Water your plant 10 times",   check:(p,t,s,c,w)=>w>=10   },
  { id:"focus",   icon:"⏱",  label:"Deep Focus",      desc:"Complete a focus session",    check:(p,t,s,c,w,f)=>f>=1  },
  { id:"perfect", icon:"💯", label:"Perfect Day",     desc:"Complete all tasks in a day", check:(p,t,s,c,w,f,perf)=>perf },
];

const MOODS = [
  { cond:(p,w,h)=>h&&p>=8,           msg:"I'm thriving! 🌟 You're amazing!" },
  { cond:(p,w,h)=>w&&p<3,            msg:"Thank you for the water! 💧" },
  { cond:(p,w,h)=>p>=6&&!w,          msg:"A little water would be nice... 🥺" },
  { cond:(p,w,h)=>h,                 msg:"You're doing great today! 😊" },
  { cond:(p,w,h)=>p===0,             msg:"Let's grow together today! 🌱" },
  { cond:(p,w,h)=>p>=3,              msg:"Look how much I've grown! 🌿" },
  { cond:()=>true,                   msg:"I believe in you! 💜" },
];

const QUOTES = [
  "Small steps every day lead to big growth. 🌱",
  "Progress, not perfection. 💪",
  "You're doing amazing — keep going! ✨",
  "Every task completed is a step forward. 🌟",
  "Consistency is the key to flourishing. 🌿",
  "Your future self will thank you! 💌",
  "Even tiny seeds grow into mighty trees. 🌳",
  "Today's effort is tomorrow's harvest. 🍎",
];

const SEASONS = {
  spring: { name:"Spring", emoji:"🌸", bg:"#FFF0F8", sky1:"#FFE0F0", sky2:"#E8F5E9", accent:"#FF69B4" },
  summer: { name:"Summer", emoji:"☀️", bg:"#FFFDE7", sky1:"#FFF9C4", sky2:"#E0F7FA", accent:"#FF8F00" },
  autumn: { name:"Autumn", emoji:"🍂", bg:"#FFF3E0", sky1:"#FFE0B2", sky2:"#F3E5F5", accent:"#E65100" },
  winter: { name:"Winter", emoji:"❄️", bg:"#F0F4FF", sky1:"#E8EAF6", sky2:"#E3F2FD", accent:"#1565C0" },
};

function getSeason() {
  const m = new Date().getMonth();
  if (m>=2&&m<=4) return "spring";
  if (m>=5&&m<=7) return "summer";
  if (m>=8&&m<=10) return "autumn";
  return "winter";
}

// ─────────────────────────────────────────────
// 🔧 HELPERS
// ─────────────────────────────────────────────
function getStage(p){ for(let i=STAGES.length-1;i>=0;i--) if(p>=STAGES[i].min) return i; return 0; }
function getPct(p){ const i=getStage(p); if(i===STAGES.length-1)return 100; return Math.round(((p-STAGES[i].min)/(STAGES[i+1].min-STAGES[i].min))*100); }

// ─────────────────────────────────────────────
// 💾 PERSISTENCE
// ─────────────────────────────────────────────
const KEY="plant-v3";
function today(){ return new Date().toISOString().slice(0,10); }

function load(){
  try{
    const s=localStorage.getItem(KEY);
    if(s){
      const p=JSON.parse(s);
      if(p.date===today()) return p;
      const d=new Date(); d.setDate(d.getDate()-1);
      const streak=p.date===d.toISOString().slice(0,10)?(p.streak||1)+1:1;
      // Save yesterday's points to history
      const hist=[...(p.hist||[]),{date:p.date,pts:p.points||0}].slice(-7);
      return {tasks:[],points:0,date:today(),streak,unlocked:p.unlocked||[],
              sound:p.sound??true,night:p.night??false,weather:p.weather||"sunny",
              goal:p.goal||5,waterCount:p.waterCount||0,focusDone:p.focusDone||0,
              hist, season:p.season||getSeason(), usedCats:p.usedCats||[]};
    }
  }catch{}
  return {tasks:[],points:0,date:today(),streak:1,unlocked:[],sound:true,night:false,
          weather:"sunny",goal:5,waterCount:0,focusDone:0,hist:[],season:getSeason(),usedCats:[]};
}
function save(s){ try{localStorage.setItem(KEY,JSON.stringify({...s,date:today()}))}catch{} }

// ─────────────────────────────────────────────
// 🔊 SOUNDS
// ─────────────────────────────────────────────
function playChime(){ try{ const c=new(window.AudioContext||window.webkitAudioContext)(); [523,659,784,1047].forEach((f,i)=>{ const o=c.createOscillator(),g=c.createGain(); o.connect(g);g.connect(c.destination); o.frequency.value=f;o.type="sine"; const t=c.currentTime+i*.12; g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.14,t+.05);g.gain.linearRampToValueAtTime(0,t+.38); o.start(t);o.stop(t+.45); }); }catch{} }
function playWater(){ try{ const c=new(window.AudioContext||window.webkitAudioContext)(); for(let i=0;i<8;i++){const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=300+Math.random()*800;o.type="sine";const t=c.currentTime+i*.07;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+.03);g.gain.linearRampToValueAtTime(0,t+.2);o.start(t);o.stop(t+.24);} }catch{} }
function playEvolution(){ try{ const c=new(window.AudioContext||window.webkitAudioContext)(); [[261,.0],[329,.15],[392,.3],[523,.5],[659,.7],[784,.9]].forEach(([f,d])=>{ const o=c.createOscillator(),g=c.createGain(); o.connect(g);g.connect(c.destination); o.frequency.value=f;o.type="sine"; const t=c.currentTime+d; g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.08);g.gain.linearRampToValueAtTime(0,t+.6); o.start(t);o.stop(t+.65); }); }catch{} }
function playTimer(){ try{ const c=new(window.AudioContext||window.webkitAudioContext)(); [880,1100,880,1100].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=f;o.type="square";const t=c.currentTime+i*.22;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.04);g.gain.linearRampToValueAtTime(0,t+.2);o.start(t);o.stop(t+.25);}); }catch{} }

// ─────────────────────────────────────────────
// 🎨 THEMES
// ─────────────────────────────────────────────
const TH={
  light:{ bg:"#F7F5FF",card:"#ffffff",border:"#E8E0FF",text:"#4A3F6B",sub:"#9B8CBE",accent:"#6B4FA0",inp:"#FAFAFE",inpB:"#E0D9F5",prog:"#E8E0FF",stat:"#F7F5FF",blobs:["#E8D5FF","#D5F5E3","#FFE5F5","#FFF9C4"] },
  dark:{  bg:"#0F0D1F",card:"#1A1535",border:"#2E2755",text:"#E8E0FF",sub:"#6A5EA0",accent:"#C4B5FD",inp:"#150F30",inpB:"#2E2755",prog:"#1E1845",stat:"#150F30",blobs:["#1E1545","#0F2018","#281040","#201A08"] },
};

// ─────────────────────────────────────────────
// 🎨 GLOBAL CSS
// ─────────────────────────────────────────────
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Pacifico&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{
  font-family:'Nunito',sans-serif;
  min-height:100vh;
  transition:background .6s;
  margin:0;
  display:flex;
  justify-content:center;
}
input,select{outline:none}
::-webkit-scrollbar{width:5px}
::-webkit-scrollbar-thumb{background:#c4b5fd;border-radius:99px}

/* Plant */
@keyframes idle{0%,100%{transform:rotate(-1deg) translateY(0)}40%{transform:rotate(1.2deg) translateY(-5px)}70%{transform:rotate(-.5deg) translateY(-2px)}}
@keyframes grow{0%{transform:scale(1)}18%{transform:scale(.78) rotate(-6deg)}52%{transform:scale(1.22) rotate(4deg)}76%{transform:scale(.95) rotate(-1deg)}91%{transform:scale(1.05)}100%{transform:scale(1)}}
@keyframes happy{0%,100%{transform:translateY(0) rotate(0)}30%{transform:translateY(-10px) rotate(-3deg)}70%{transform:translateY(-5px) rotate(3deg)}}
@keyframes waterAnim{0%,100%{transform:rotate(0) translateY(0)}25%{transform:rotate(-4deg) translateY(-5px)}50%{transform:rotate(4deg) translateY(-8px)}75%{transform:rotate(-2deg) translateY(-4px)}}

/* Bee */
@keyframes beeFly{0%{transform:translate(0,0) rotate(5deg)}15%{transform:translate(58px,-34px) rotate(-8deg)}30%{transform:translate(96px,14px) rotate(10deg)}45%{transform:translate(62px,54px) rotate(-5deg)}60%{transform:translate(-24px,44px) rotate(8deg)}75%{transform:translate(-66px,-6px) rotate(-10deg)}90%{transform:translate(-30px,-44px) rotate(5deg)}100%{transform:translate(0,0) rotate(5deg)}}
@keyframes wings{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.22)}}

/* Butterfly */
@keyframes butterflyFly{0%{transform:translate(-20px,0) rotate(-5deg)}25%{transform:translate(30px,-30px) rotate(8deg)}50%{transform:translate(80px,10px) rotate(-6deg)}75%{transform:translate(50px,35px) rotate(5deg)}100%{transform:translate(-20px,0) rotate(-5deg)}}
@keyframes bfWing{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.2)}}

/* Weather */
@keyframes sunSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes sunRay{0%,100%{opacity:.6;transform:scaleX(1)}50%{opacity:1;transform:scaleX(1.3)}}
@keyframes rainDrop{0%{transform:translateY(-10px);opacity:0}10%{opacity:.8}90%{opacity:.6}100%{transform:translateY(100vh);opacity:0}}
@keyframes cloudDrift{0%,100%{transform:translateX(0)}50%{transform:translateX(18px)}}
@keyframes snowFlake{0%{transform:translateY(-10px) rotate(0deg);opacity:0}10%{opacity:.9}100%{transform:translateY(100vh) rotate(360deg);opacity:0}}

/* Water drops */
@keyframes dropFall{0%{opacity:1;transform:translateY(0) scaleY(1)}80%{opacity:.8;transform:translateY(60px) scaleY(1.3)}100%{opacity:0;transform:translateY(76px) scaleY(.4)}}
@keyframes splash{0%{opacity:0;transform:scale(0)}40%{opacity:.8;transform:scale(1.1)}100%{opacity:0;transform:scale(2.4)}}

/* Confetti */
@keyframes cf0{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(-68px,-98px) rotate(560deg)}}
@keyframes cf1{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(68px,-98px) rotate(-510deg)}}
@keyframes cf2{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-32px,-118px) rotate(640deg)}}
@keyframes cf3{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(32px,-118px) rotate(-600deg)}}
@keyframes cf4{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-88px,-75px) rotate(440deg)}}
@keyframes cf5{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(88px,-75px) rotate(-470deg)}}
@keyframes cf6{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(6px,-128px) rotate(760deg)}}
@keyframes cf7{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-48px,-108px) rotate(-660deg)}}
@keyframes cf8{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(48px,-88px) rotate(500deg)}}
@keyframes cf9{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(-18px,-130px) rotate(-700deg)}}

/* Sparkle orbit */
@keyframes orbit{0%{opacity:0;transform:rotate(var(--a)) translateX(70px) scale(0)}30%{opacity:1;transform:rotate(var(--a)) translateX(72px) scale(1.4)}100%{opacity:0;transform:rotate(calc(var(--a)+220deg)) translateX(116px) scale(0)}}

/* Floating petals */
@keyframes petal{0%{transform:translateY(0) translateX(0) rotate(0);opacity:0}8%{opacity:.8}90%{opacity:.5}100%{transform:translateY(-105vh) translateX(var(--dx)) rotate(var(--dr));opacity:0}}

/* Speech bubble */
@keyframes bubblePop{0%{opacity:0;transform:scale(.5) translateY(8px)}60%{transform:scale(1.06) translateY(-2px)}100%{opacity:1;transform:scale(1) translateY(0)}}
@keyframes bubbleFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}

/* UI */
@keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideIn{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:translateX(0)}}
@keyframes blob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-26px) scale(1.07)}}
@keyframes pulseGlow{0%,100%{box-shadow:0 0 0 0 rgba(126,217,87,.5)}50%{box-shadow:0 0 0 10px rgba(126,217,87,0)}}
@keyframes achievePop{0%{opacity:0;transform:scale(.4) translateY(22px)}60%{transform:scale(1.1) translateY(-5px)}100%{opacity:1;transform:scale(1) translateY(0)}}
@keyframes shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
@keyframes vinePulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.2)}}
@keyframes titleBob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(.5deg)}}
@keyframes ringFill{from{stroke-dashoffset:220}to{stroke-dashoffset:var(--dash)}}
@keyframes timerTick{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes badgeShine{0%{opacity:0;transform:translateX(-100%) skewX(-20deg)}100%{opacity:.4;transform:translateX(200%) skewX(-20deg)}}
@keyframes heartbeat{0%,100%{transform:scale(1)}14%{transform:scale(1.3)}28%{transform:scale(1)}}
@keyframes sparkleSpread{0%{opacity:0;transform:scale(0) rotate(0deg)}50%{opacity:1;transform:scale(1.2) rotate(180deg)}100%{opacity:0;transform:scale(1.8) rotate(360deg)}}

.p-idle{animation:idle 3.8s ease-in-out infinite}
.p-grow{animation:grow .82s cubic-bezier(.36,.07,.19,.97) forwards}
.p-happy{animation:happy .68s ease-in-out 3}
.p-water{animation:waterAnim .52s ease-in-out 2}
.t-in{animation:slideIn .28s ease}
.btn{transition:transform .15s,box-shadow .15s;cursor:pointer;border:none}
.btn:hover{transform:translateY(-2px) scale(1.05)}
.btn:active{transform:scale(.94)!important}
.card{transition:transform .22s,box-shadow .22s}
.card:hover{transform:translateY(-3px)}
`;

// ─────────────────────────────────────────────
// 🌤 WEATHER EFFECTS
// ─────────────────────────────────────────────
function WeatherLayer({weather, night}){
  if(night) return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",overflow:"hidden",borderRadius:"inherit"}}>
      <div style={{position:"absolute",top:14,right:16,width:52,height:52,borderRadius:"50%",background:"radial-gradient(circle at 35% 35%,#FFFDE7 0%,#FFF4B1 55%,#F7D774 100%)",boxShadow:"0 0 24px rgba(255,236,150,.45), 0 0 48px rgba(255,236,150,.2)"}}/>
      <div style={{position:"absolute",top:14,right:6,width:52,height:52,borderRadius:"50%",background:"rgba(15,13,31,.92)"}}/>
    </div>
  );
  if(weather==="rainy") return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",overflow:"hidden",borderRadius:"inherit"}}>
      {[...Array(18)].map((_,i)=>(
        <div key={i} style={{position:"absolute",left:`${(i*17)%100}%`,top:-10,width:1.5,height:12,background:"rgba(100,160,255,.55)",borderRadius:2,animation:`rainDrop ${.6+Math.random()*.4}s linear ${i*.12}s infinite`}}/>
      ))}
      {/* Cloud */}
      <div style={{position:"absolute",top:8,left:"50%",transform:"translateX(-50%)",animation:"cloudDrift 4s ease-in-out infinite"}}>
        <svg width="80" height="32" viewBox="0 0 80 32"><ellipse cx="40" cy="22" rx="38" ry="14" fill="rgba(180,200,255,.35)"/><ellipse cx="28" cy="18" rx="18" ry="14" fill="rgba(180,200,255,.3)"/><ellipse cx="52" cy="16" rx="16" ry="13" fill="rgba(180,200,255,.28)"/></svg>
      </div>
    </div>
  );
  if (weather === "sunny") return (
  <div style={{position:"absolute",top:12,right:12,pointerEvents:"none",zIndex:2}}>
    <div style={{position:"relative",width:40,height:40}}>

      <div style={{position:"absolute",inset:0,animation:"sunSpin 10s linear infinite"}}>
        {[0,45,90,135,180,225,270,315].map(a=>(
  <div
    key={a}
    style={{
      position:"absolute",
      top:"50%",
      left:"50%",
      width:8,
      height:2,
      background:"rgba(255,200,60,.9)",
      borderRadius:4,
      transform:`translate(-50%,-50%) rotate(${a}deg) translateY(-18px)`
    }}
  />
))}
      </div>

      <div style={{
        position:"absolute",
        inset:8,
        borderRadius:"50%",
        background:"radial-gradient(circle,#FFE066,#FFB300)",
        boxShadow:"0 0 16px rgba(255,200,60,.8)"
      }}/>

    </div>
  </div>
);
  if(weather==="snowy") return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",overflow:"hidden",borderRadius:"inherit"}}>
      {[...Array(12)].map((_,i)=>(
        <div key={i} style={{position:"absolute",left:`${(i*23)%100}%`,top:-12,fontSize:10,animation:`snowFlake ${1.5+Math.random()}s linear ${i*.25}s infinite`}}>❄️</div>
      ))}
    </div>
  );
  return null;
}

// ─────────────────────────────────────────────
// 🐝 BEE
// ─────────────────────────────────────────────
function Bee({night}){
  return (
    <div style={{position:"absolute",bottom:60,left:22,animation:"beeFly 9.5s ease-in-out infinite",pointerEvents:"none",zIndex:5,filter:night?"brightness(.6)":"none"}}>
      <svg width="34" height="28" viewBox="0 0 34 28">
        <ellipse cx="10" cy="9" rx="9" ry="6" fill="#B3E5FC" opacity=".8" style={{transformOrigin:"10px 14px",animation:"wings .13s ease-in-out infinite"}}/>
        <ellipse cx="24" cy="9" rx="9" ry="6" fill="#B3E5FC" opacity=".8" style={{transformOrigin:"24px 14px",animation:"wings .13s ease-in-out infinite .065s"}}/>
        <ellipse cx="17" cy="16" rx="10" ry="7" fill="#FFD600"/>
        <rect x="10" y="12" width="4" height="3" rx="1.2" fill="#333" opacity=".85"/>
        <rect x="14" y="15" width="4" height="3" rx="1.2" fill="#333" opacity=".85"/>
        <rect x="18" y="12" width="4" height="3" rx="1.2" fill="#333" opacity=".85"/>
        <circle cx="23" cy="13" r="1.6" fill="#333"/><circle cx="23.5" cy="12.5" r=".6" fill="#fff"/>
        <path d="M7 16 Q4 16 3 17" stroke="#888" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <path d="M20 10 Q22 6 25 5" stroke="#555" strokeWidth="1.1" fill="none" strokeLinecap="round"/>
        <circle cx="25" cy="5" r="1.6" fill="#FF7043"/>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────
// 🦋 BUTTERFLY (appears when all tasks done)
// ─────────────────────────────────────────────
function Butterfly({visible}){
  if(!visible) return null;
  return (
    <div style={{position:"absolute",top:30,right:20,animation:"butterflyFly 7s ease-in-out infinite",pointerEvents:"none",zIndex:6}}>
      <svg width="32" height="28" viewBox="0 0 32 28">
        <ellipse cx="8" cy="12" rx="8" ry="11" fill="#FF8FAB" opacity=".85" style={{transformOrigin:"16px 14px",animation:"bfWing .35s ease-in-out infinite"}}/>
        <ellipse cx="24" cy="12" rx="8" ry="11" fill="#CDB4FF" opacity=".85" style={{transformOrigin:"16px 14px",animation:"bfWing .35s ease-in-out infinite .175s"}}/>
        <ellipse cx="8" cy="20" rx="6" ry="7" fill="#FFB6C1" opacity=".7" style={{transformOrigin:"16px 14px",animation:"bfWing .35s ease-in-out infinite"}}/>
        <ellipse cx="24" cy="20" rx="6" ry="7" fill="#B8A9F5" opacity=".7" style={{transformOrigin:"16px 14px",animation:"bfWing .35s ease-in-out infinite .175s"}}/>
        <ellipse cx="16" cy="14" rx="2.5" ry="8" fill="#555"/>
        <path d="M14 7 Q12 3 10 2" stroke="#555" strokeWidth="1" fill="none" strokeLinecap="round"/>
        <path d="M18 7 Q20 3 22 2" stroke="#555" strokeWidth="1" fill="none" strokeLinecap="round"/>
        <circle cx="10" cy="2" r="1.5" fill="#FF7043"/><circle cx="22" cy="2" r="1.5" fill="#FF7043"/>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────
// 💬 PLANT SPEECH BUBBLE
// ─────────────────────────────────────────────
function SpeechBubble({msg,t}){
  return (
    <div style={{animation:"bubblePop .5s ease, bubbleFloat 3s ease-in-out .5s infinite"}}>
      <div style={{background:t.card,border:`2px solid ${t.border}`,borderRadius:18,padding:"8px 14px",fontSize:12,fontWeight:700,color:t.text,maxWidth:200,textAlign:"center",position:"relative",boxShadow:`0 4px 16px rgba(107,79,160,.12)`}}>
        {msg}
        <div style={{position:"absolute",bottom:-10,left:"50%",transform:"translateX(-50%)",width:0,height:0,borderLeft:"8px solid transparent",borderRight:"8px solid transparent",borderTop:`10px solid ${t.border}`}}/>
        <div style={{position:"absolute",bottom:-8,left:"50%",transform:"translateX(-50%)",width:0,height:0,borderLeft:"7px solid transparent",borderRight:"7px solid transparent",borderTop:`9px solid ${t.card}`}}/>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ⏱ FOCUS TIMER
// ─────────────────────────────────────────────
function FocusTimer({onComplete,t,sound}){
  const [secs,setSecs]=useState(25*60);
  const [running,setRunning]=useState(false);
  const [done,setDone]=useState(false);
  const iv=useRef(null);

  useEffect(()=>{
    if(running&&secs>0){ iv.current=setInterval(()=>setSecs(s=>s-1),1000); }
    else if(running&&secs===0){ clearInterval(iv.current); setRunning(false); setDone(true); if(sound)playTimer(); onComplete(); }
    return()=>clearInterval(iv.current);
  },[running,secs]);

  const mm=String(Math.floor(secs/60)).padStart(2,"0");
  const ss=String(secs%60).padStart(2,"0");
  const pct=1-(secs/(25*60));
  const circ=220;
  const dash=circ*(1-pct);

  function reset(){ clearInterval(iv.current); setSecs(25*60); setRunning(false); setDone(false); }

  return (
    <div style={{width:"100%",background:t.card,borderRadius:22,padding:"18px",border:`1.5px solid ${t.border}`,boxShadow:`0 4px 20px rgba(107,79,160,.07)`,display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",width:"100%"}}>
        <p style={{fontSize:13,fontWeight:800,color:t.sub}}>Focus Timer</p>
        <span style={{fontSize:11,fontWeight:700,color:"#FF8A65",background:"rgba(255,138,101,.1)",padding:"2px 8px",borderRadius:99}}>+2 pts on complete</span>
      </div>
      <div style={{position:"relative",width:110,height:110}}>
        <svg width="110" height="110" viewBox="0 0 80 80" style={{transform:"rotate(-90deg)"}}>
          <circle cx="40" cy="40" r="35" fill="none" stroke={t.prog} strokeWidth="6"/>
          <circle cx="40" cy="40" r="35" fill="none" stroke="url(#timerGrad)" strokeWidth="6"
            strokeDasharray={circ} strokeDashoffset={dash} strokeLinecap="round"
            style={{transition:"stroke-dashoffset .8s ease"}}/>
          <defs><linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#CDB4FF"/><stop offset="100%" stopColor="#FF8FAB"/></linearGradient></defs>
        </svg>
        <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
          <span style={{fontSize:22,fontWeight:900,color:t.accent,animation:running?"timerTick 1s ease-in-out infinite":"none"}}>{mm}:{ss}</span>
          <span style={{fontSize:9,fontWeight:700,color:t.sub}}>{done?"Done!":(running?"FOCUS":"READY")}</span>
        </div>
      </div>
      <div style={{display:"flex",gap:8}}>
        <button className="btn" onClick={()=>setRunning(r=>!r)} disabled={done}
          style={{padding:"8px 18px",borderRadius:12,background:running?"linear-gradient(135deg,#FFB6C1,#FF8FAB)":"linear-gradient(135deg,#CDB4FF,#9B7FFF)",color:"#fff",fontWeight:800,fontSize:13,boxShadow:"0 3px 10px rgba(155,127,255,.4)"}}>
          {running?"Pause":"Start"}
        </button>
        <button className="btn" onClick={reset}
          style={{padding:"8px 14px",borderRadius:12,background:t.stat,color:t.sub,fontWeight:700,fontSize:13,border:`1.5px solid ${t.border}`}}>
          Reset
        </button>
      </div>
    </div>
  );
}
function GoalRing({done,goal,t}){
  const pct=Math.min(100,Math.round((done/Math.max(goal,1))*100));
  const circ=2*Math.PI*28;
  const offset=circ*(1-pct/100);
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
      <div style={{position:"relative",width:70,height:70}}>
        <svg width="70" height="70" viewBox="0 0 70 70" style={{transform:"rotate(-90deg)"}}>
          <circle cx="35" cy="35" r="28" fill="none" stroke={t.prog} strokeWidth="7"/>
          <circle cx="35" cy="35" r="28" fill="none" stroke="url(#goalGrad)" strokeWidth="7"
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            style={{transition:"stroke-dashoffset .8s ease"}}/>
          <defs><linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#7ED957"/><stop offset="100%" stopColor="#CDB4FF"/></linearGradient></defs>
        </svg>
        <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
          <span style={{fontSize:14,fontWeight:900,color:t.accent}}>{pct}%</span>
        </div>
      </div>
      <span style={{fontSize:10,fontWeight:700,color:t.sub}}>{done}/{goal} goal</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// 📊 WEEKLY HISTORY SPARKLINE
// ─────────────────────────────────────────────
function WeeklyChart({hist,today_pts,t}){
  const days=[...hist,{date:today(),pts:today_pts}].slice(-7);
  const max=Math.max(...days.map(d=>d.pts),1);
  const w=280, h=60, pad=20;
  const pts=days.map((d,i)=>({ x:pad+i*((w-pad*2)/(Math.max(days.length-1,1))), y:h-pad-(d.pts/max)*(h-pad*1.5), pts:d.pts, date:d.date }));

  return (
    <div style={{width:"100%",background:t.card,borderRadius:22,padding:"16px 18px",border:`1.5px solid ${t.border}`,boxShadow:`0 4px 20px rgba(107,79,160,.07)`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <p style={{fontSize:13,fontWeight:800,color:t.sub}}>📊 Weekly Progress</p>
        <span style={{fontSize:11,fontWeight:700,color:t.sub}}>Last 7 days</span>
      </div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{overflow:"visible"}}>
        {/* Grid lines */}
        {[0,.5,1].map((_,i)=>(
          <line key={i} x1={pad} y1={h-pad-(i*.5)*(h-pad*1.5)} x2={w-pad} y2={h-pad-(i*.5)*(h-pad*1.5)} stroke={t.border} strokeWidth="1" strokeDasharray="4,4"/>
        ))}
        {/* Area fill */}
        {pts.length>1&&(
          <path d={`M${pts[0].x},${h-pad} L${pts.map(p=>`${p.x},${p.y}`).join(" L")} L${pts[pts.length-1].x},${h-pad} Z`}
            fill="url(#chartFill)" opacity=".35"/>
        )}
        {/* Line */}
        {pts.length>1&&(
          <polyline points={pts.map(p=>`${p.x},${p.y}`).join(" ")} fill="none" stroke="url(#chartLine)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        )}
        {/* Dots */}
        {pts.map((p,i)=>(
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="5" fill={i===pts.length-1?"#7ED957":t.card} stroke={i===pts.length-1?"#4CAF50":"#CDB4FF"} strokeWidth="2"/>
            {p.pts>0&&<text x={p.x} y={p.y-9} textAnchor="middle" fontSize="9" fill={t.sub} fontWeight="700">{p.pts}</text>}
            <text x={p.x} y={h-4} textAnchor="middle" fontSize="8" fill={t.sub}>{i===pts.length-1?"Today":p.date.slice(5)}</text>
          </g>
        ))}
        <defs>
          <linearGradient id="chartFill" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stopColor="#7ED957"/><stop offset="100%" stopColor="transparent"/></linearGradient>
          <linearGradient id="chartLine" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#CDB4FF"/><stop offset="100%" stopColor="#7ED957"/></linearGradient>
        </defs>
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────
// 💌 MOTIVATIONAL QUOTE
// ─────────────────────────────────────────────
function QuoteCard({t}){
  const q=QUOTES[new Date().getDay()%QUOTES.length];
  return (
    <div style={{background:`linear-gradient(135deg,${t.card},${t.stat})`,borderRadius:18,padding:"14px 18px",border:`1.5px solid ${t.border}`,textAlign:"center",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,transparent,rgba(205,180,255,.08),transparent)",backgroundSize:"200% 100%",animation:"shimmer 4s ease-in-out infinite"}}/>
      <p style={{fontSize:11,fontWeight:700,color:t.sub,letterSpacing:.5,marginBottom:4}}>💌 DAILY WISDOM</p>
      <p style={{fontSize:13,fontWeight:700,color:t.text,fontStyle:"italic",lineHeight:1.5}}>{q}</p>
    </div>
  );
}

// ─────────────────────────────────────────────
// 💧 WATER DROPS
// ─────────────────────────────────────────────
function WaterDrops({on}){
  if(!on) return null;
  const d=[{l:"34%",d:"0s",s:8},{l:"44%",d:".1s",s:6},{l:"54%",d:".05s",s:10},{l:"41%",d:".18s",s:7},{l:"58%",d:".14s",s:5},{l:"50%",d:".22s",s:9}];
  return (
    <div style={{position:"absolute",top:16,left:0,right:0,pointerEvents:"none",zIndex:20}}>
      {d.map((x,i)=><div key={i} style={{position:"absolute",left:x.l,top:0,width:x.s,height:x.s*1.5,borderRadius:"50% 50% 50% 50%/40% 40% 60% 60%",background:"linear-gradient(180deg,#81D4FA,#29B6F6)",opacity:0,animation:`dropFall .75s ease-in ${x.d} forwards`,boxShadow:"0 0 6px rgba(41,182,246,.6)"}}/>)}
      <div style={{position:"absolute",left:"50%",top:60,transform:"translateX(-50%)",width:44,height:13,borderRadius:"50%",background:"rgba(129,212,250,.35)",animation:"splash .5s ease-out .6s forwards",opacity:0}}/>
    </div>
  );
}

// ─────────────────────────────────────────────
// 🎊 CONFETTI
// ─────────────────────────────────────────────
function Confetti({on}){
  if(!on) return null;
  const pieces=["#FFB6C1","#7ED957","#FFE5A5","#CDB4FF","#FF8FAB","#B2EBF2","#FFCC80","#CE93D8","#A5D6A7","#FF8A65"];
  return (
    <div style={{position:"absolute",top:"50%",left:"50%",pointerEvents:"none",zIndex:30}}>
      {pieces.map((c,i)=><div key={i} style={{position:"absolute",width:i%3?7:9,height:i%3?7:9,background:c,borderRadius:i%2?"50%":"3px",animation:`cf${i} .9s cubic-bezier(.25,.46,.45,.94) forwards`,boxShadow:`0 0 4px ${c}`}}/>)}
    </div>
  );
}

// ─────────────────────────────────────────────
// ✨ SPARKLE RING
// ─────────────────────────────────────────────
function SparkleRing({on}){
  if(!on) return null;
  return (
    <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",pointerEvents:"none",zIndex:25}}>
      {[0,40,80,120,160,200,240,280,320].map((a,i)=>(
        <div key={i} style={{position:"absolute","--a":`${a}deg`,fontSize:i%2?18:14,animation:`orbit 1.2s ease-out ${i*.07}s forwards`,opacity:0}}>
          {["✨","⭐","💫","🌟","🌸"][i%5]}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 🌸 FLOATING PETALS
// ─────────────────────────────────────────────
function Petals({night,season}){
  const s=SEASONS[season]||SEASONS.spring;
  const base=["🌸","🍃","✨","⭐","💫","🍀"];
  const extra=season==="autumn"?["🍂","🍁"]:season==="winter"?["❄️","🌨"]:season==="summer"?["🌻","🌞"]:["🌷","🌼"];
  const all=[...base,...extra];
  const items=all.map((e,i)=>({e,l:`${5+i*9}%`,d:`${i*.7}s`,dur:`${10+i%5}s`,dx:`${(i%2?1:-1)*(20+i*3)}px`,dr:`${(i%2?1:-1)*320}deg`}));
  return (
    <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0,overflow:"hidden"}}>
      {items.map((it,i)=>(
        <div key={i} style={{position:"absolute",bottom:-40,left:it.l,fontSize:14,"--dx":it.dx,"--dr":it.dr,animation:`petal ${it.dur} ease-in-out ${it.d} infinite`,opacity:night?.25:.65}}>{it.e}</div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// 📊 VINE PROGRESS BAR
// ─────────────────────────────────────────────
function VineBar({pts,t}){
  const i=getStage(pts), pct=getPct(pts), max=i===STAGES.length-1;
  return (
    <div style={{width:"100%"}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
        <span style={{fontSize:12,fontWeight:700,color:t.sub}}>{max?"🌟 MAX LEVEL!":`🌿 Toward ${STAGES[i+1]?.name}…`}</span>
        <span style={{fontSize:13,fontWeight:900,background:"linear-gradient(90deg,#7ED957,#4CAF50)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>{pts} pts</span>
      </div>
      <div style={{position:"relative",height:20,background:t.prog,borderRadius:99,overflow:"hidden",boxShadow:"inset 0 2px 6px rgba(0,0,0,.1)"}}>
        <div style={{height:"100%",width:`${pct}%`,minWidth:pct>0?14:0,background:"linear-gradient(90deg,#A8E063,#56AB2F)",borderRadius:99,transition:"width .8s cubic-bezier(.4,0,.2,1)",animation:"vinePulse 2.2s ease-in-out infinite",boxShadow:"0 0 10px rgba(126,217,87,.55)",position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,transparent,rgba(255,255,255,.4),transparent)",backgroundSize:"200% 100%",animation:"shimmer 2s ease-in-out infinite"}}/>
          {pct>22&&<span style={{position:"absolute",left:"18%",top:"50%",transform:"translateY(-50%)",fontSize:11}}>🍃</span>}
          {pct>52&&<span style={{position:"absolute",left:"50%",top:"50%",transform:"translateY(-50%)",fontSize:11}}>🌸</span>}
          {pct>82&&<span style={{position:"absolute",left:"78%",top:"50%",transform:"translateY(-50%)",fontSize:11}}>⭐</span>}
        </div>
        {pct>16&&<span style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",fontSize:10,fontWeight:900,color:pct>60?"#fff":t.sub}}>{pct}%</span>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 🏆 BADGE
// ─────────────────────────────────────────────
function Badge({a,unlocked,t}){
  const [hov,setHov]=useState(false);
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,opacity:unlocked?1:.3,animation:unlocked?"achievePop .55s ease":"none",transition:"opacity .35s",position:"relative"}}
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}>
      <div style={{width:48,height:48,borderRadius:14,background:unlocked?"linear-gradient(135deg,#FFE5A5,#FFB6C1)":t.stat,border:`2px solid ${unlocked?"#FFB6C1":t.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,boxShadow:unlocked?"0 4px 16px rgba(255,182,193,.45)":"none",transition:"all .3s",position:"relative",overflow:"hidden"}}>
        {unlocked&&<div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent)",animation:"badgeShine 2.5s ease-in-out infinite"}}/>}
        {unlocked?a.icon:"🔒"}
      </div>
      <span style={{fontSize:9,fontWeight:800,color:t.sub,textAlign:"center",maxWidth:54,lineHeight:1.2}}>{unlocked?a.label:"???"}</span>
      {hov&&unlocked&&<div style={{position:"absolute",bottom:52,left:"50%",transform:"translateX(-50%)",background:t.card,border:`1.5px solid ${t.border}`,borderRadius:10,padding:"5px 10px",fontSize:10,fontWeight:700,color:t.text,whiteSpace:"nowrap",boxShadow:"0 4px 12px rgba(0,0,0,.15)",zIndex:50}}>{a.desc}</div>}
    </div>
  );
}

// ─────────────────────────────────────────────
// 🌱 KAWAII SVG PLANTS (with weather-aware looks)
// ─────────────────────────────────────────────
function SeedSVG({happy,weather}){
  const wet=weather==="rainy";
  return (
    <svg viewBox="0 0 200 220" width="188" height="208">
      <ellipse cx="100" cy="195" rx="60" ry="14" fill="#C8A97E" opacity=".4"/>
      <ellipse cx="100" cy="192" rx="50" ry="10" fill={wet?"#8B6B4A":"#A0785A"} opacity=".5"/>
      <ellipse cx="100" cy="172" rx="22" ry="15" fill="url(#sg)"/>
      <ellipse cx="100" cy="168" rx="14" ry="9" fill="#E8C49A" opacity=".48"/>
      <circle cx="93" cy="169" r="2.6" fill="#7A5C3A"/><circle cx="107" cy="169" r="2.6" fill="#7A5C3A"/>
      <circle cx="94" cy="168" r="1" fill="#fff" opacity=".8"/><circle cx="108" cy="168" r="1" fill="#fff" opacity=".8"/>
      {happy?<path d="M93 175 Q100 181 107 175" stroke="#7A5C3A" strokeWidth="1.8" fill="none" strokeLinecap="round"/>:<path d="M94 177 Q100 174 106 177" stroke="#7A5C3A" strokeWidth="1.8" fill="none" strokeLinecap="round"/>}
      <circle cx="89" cy="173" r="4" fill="#FFB6C1" opacity=".55"/><circle cx="111" cy="173" r="4" fill="#FFB6C1" opacity=".55"/>
      <path d="M100 155 Q100 148 100 142" stroke="#7ED957" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
      <ellipse cx="100" cy="140" rx="7" ry="5" fill="#7ED957" opacity=".68" transform="rotate(-20 100 140)"/>
      {wet&&<text x="86" y="135" fontSize="10">💧</text>}
      {happy&&!wet&&<text x="115" y="152" fontSize="13" opacity=".9">✨</text>}
      <defs><radialGradient id="sg" cx="40%" cy="35%"><stop offset="0%" stopColor="#E8C49A"/><stop offset="100%" stopColor="#9B6E45"/></radialGradient></defs>
    </svg>
  );
}

function SproutSVG({happy,weather}){
  const wet=weather==="rainy";
  return (
    <svg viewBox="0 0 200 240" width="200" height="240">
      <path d="M65 210 L70 230 L130 230 L135 210 Z" fill="#FF8A65"/>
      <rect x="60" y="200" width="80" height="14" rx="4" fill="#FF7043"/>
      <path d="M75 208 Q100 202 125 208" stroke="#fff" strokeWidth="1.2" fill="none" opacity=".28"/>
      <ellipse cx="100" cy="200" rx="38" ry="8" fill={wet?"#5D4037":"#6D4C41"}/>
      <path d="M100 198 Q98 175 100 150" stroke="#66BB6A" strokeWidth="5" fill="none" strokeLinecap="round"/>
      <ellipse cx="82" cy="162" rx="19" ry="11" fill="#81C784" transform="rotate(-30 82 162)"/>
      <path d="M100 168 Q90 163 82 162" stroke="#66BB6A" strokeWidth="2" fill="none"/>
      <ellipse cx="118" cy="162" rx="19" ry="11" fill="#A5D6A7" transform="rotate(30 118 162)"/>
      <path d="M100 168 Q110 163 118 162" stroke="#66BB6A" strokeWidth="2" fill="none"/>
      <circle cx="100" cy="143" r="16" fill="url(#spf)"/>
      <circle cx="94" cy="141" r="2.5" fill="#555"/><circle cx="106" cy="141" r="2.5" fill="#555"/>
      <circle cx="95" cy="140" r="1" fill="#fff" opacity=".8"/><circle cx="107" cy="140" r="1" fill="#fff" opacity=".8"/>
      {/* Rain umbrella */}
      {wet&&<><path d="M90 135 Q100 124 110 135" stroke="#7C4DFF" strokeWidth="2" fill="rgba(124,77,255,.2)"/><line x1="100" y1="135" x2="100" y2="142" stroke="#7C4DFF" strokeWidth="1.5"/></>}
      {happy&&!wet?<path d="M94 148 Q100 153 106 148" stroke="#555" strokeWidth="1.8" fill="none" strokeLinecap="round"/>:<path d="M95 150 Q100 147 105 150" stroke="#555" strokeWidth="1.8" fill="none" strokeLinecap="round"/>}
      <circle cx="90" cy="145" r="4" fill="#FFB6C1" opacity=".6"/><circle cx="110" cy="145" r="4" fill="#FFB6C1" opacity=".6"/>
      {happy&&!wet&&<><text x="128" y="133" fontSize="14" opacity=".9">✨</text><text x="62" y="138" fontSize="12" opacity=".7">🌸</text></>}
      <defs><radialGradient id="spf" cx="40%" cy="35%"><stop offset="0%" stopColor="#FFF59D"/><stop offset="100%" stopColor="#FFD54F"/></radialGradient></defs>
    </svg>
  );
}

function SmallPlantSVG({happy,weather}){
  const wet=weather==="rainy";
  return (
    <svg viewBox="0 0 220 280" width="220" height="280">
      <path d="M60 240 L68 268 L152 268 L160 240 Z" fill="#CE93D8"/>
      <rect x="54" y="228" width="112" height="16" rx="6" fill="#BA68C8"/>
      <path d="M70 242 Q110 234 150 242" stroke="#fff" strokeWidth="1.5" fill="none" opacity=".22"/>
      <ellipse cx="110" cy="228" rx="52" ry="10" fill={wet?"#4A3228":"#5D4037"}/>
      <path d="M110 226 Q107 195 110 158" stroke="#4CAF50" strokeWidth="6" fill="none" strokeLinecap="round"/>
      <path d="M108 188 Q88 175 72 178" stroke="#66BB6A" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <path d="M110 175 Q130 162 146 165" stroke="#66BB6A" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <ellipse cx="65" cy="174" rx="23" ry="14" fill="#66BB6A" transform="rotate(-15 65 174)"/>
      <ellipse cx="150" cy="162" rx="23" ry="14" fill="#81C784" transform="rotate(15 150 162)"/>
      <ellipse cx="100" cy="150" rx="16" ry="10" fill="#A5D6A7" transform="rotate(-20 100 150)"/>
      <ellipse cx="120" cy="148" rx="16" ry="10" fill="#C8E6C9" transform="rotate(20 120 148)"/>
      {[0,60,120,180,240,300].map((d,i)=>(
        <ellipse key={i} cx={110+12*Math.cos(d*Math.PI/180)} cy={132+12*Math.sin(d*Math.PI/180)} rx="7" ry="5"
          fill={i%2?"#FF8FAB":"#FFB6C1"} transform={`rotate(${d} ${110+12*Math.cos(d*Math.PI/180)} ${132+12*Math.sin(d*Math.PI/180)})`}/>
      ))}
      <circle cx="110" cy="132" r="9" fill="#FFE5A5"/>
      <circle cx="107" cy="130" r="2" fill="#795548"/><circle cx="113" cy="130" r="2" fill="#795548"/>
      <circle cx="107.8" cy="129.2" r=".8" fill="#fff" opacity=".8"/><circle cx="113.8" cy="129.2" r=".8" fill="#fff" opacity=".8"/>
      {wet&&<><path d="M85 148 Q110 138 135 148" stroke="#7C4DFF" strokeWidth="2" fill="rgba(124,77,255,.15)"/><line x1="110" y1="148" x2="110" y2="158" stroke="#7C4DFF" strokeWidth="1.5"/></>}
      {happy&&!wet?<path d="M106 134 Q110 138 114 134" stroke="#795548" strokeWidth="1.4" fill="none" strokeLinecap="round"/>:<path d="M107 136 Q110 133 113 136" stroke="#795548" strokeWidth="1.4" fill="none" strokeLinecap="round"/>}
      {happy&&!wet&&<><text x="152" y="115" fontSize="15" opacity=".9">✨</text><text x="65" y="130" fontSize="13" opacity=".78">🌸</text></>}
    </svg>
  );
}

function TreeSVG({happy,weather}){
  const wet=weather==="rainy";
  return (
    <svg viewBox="0 0 260 320" width="256" height="316">
      <path d="M80 278 L90 308 L170 308 L180 278 Z" fill="#F48FB1"/>
      <rect x="73" y="263" width="114" height="18" rx="7" fill="#F06292"/>
      <path d="M85 272 Q130 264 175 272" stroke="#fff" strokeWidth="1.5" fill="none" opacity=".22"/>
      <ellipse cx="130" cy="263" rx="53" ry="11" fill={wet?"#3E2723":"#4E342E"}/>
      <path d="M130 260 Q126 225 130 175" stroke="#795548" strokeWidth="10" fill="none" strokeLinecap="round"/>
      <path d="M130 240 Q126 225 130 200" stroke="#A1887F" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".48"/>
      <path d="M128 210 Q100 192 78 196" stroke="#795548" strokeWidth="6" fill="none" strokeLinecap="round"/>
      <path d="M130 195 Q158 178 178 182" stroke="#795548" strokeWidth="6" fill="none" strokeLinecap="round"/>
      <path d="M128 230 Q105 220 88 225" stroke="#8D6E63" strokeWidth="4" fill="none" strokeLinecap="round"/>
      <ellipse cx="130" cy="135" rx="62" ry="50" fill="#388E3C"/>
      <ellipse cx="130" cy="125" rx="54" ry="44" fill="#43A047"/>
      <ellipse cx="107" cy="145" rx="38" ry="30" fill="#4CAF50"/>
      <ellipse cx="152" cy="140" rx="38" ry="30" fill="#66BB6A"/>
      <ellipse cx="130" cy="108" rx="44" ry="34" fill="#81C784"/>
      <ellipse cx="115" cy="115" rx="28" ry="22" fill="#A5D6A7" opacity=".7"/>
      {[[90,122],[155,118],[130,95],[108,138],[152,140]].map(([x,y],i)=>(
        <g key={i}>{[0,72,144,216,288].map((d,j)=>(
          <ellipse key={j} cx={x+8*Math.cos(d*Math.PI/180)} cy={y+8*Math.sin(d*Math.PI/180)} rx="5" ry="4"
            fill={j%2?"#F8BBD0":"#FFB6C1"} transform={`rotate(${d} ${x+8*Math.cos(d*Math.PI/180)} ${y+8*Math.sin(d*Math.PI/180)})`}/>
        ))}<circle cx={x} cy={y} r="5" fill="#FFE5A5"/></g>
      ))}
      {[[96,152],[162,148],[130,160]].map(([x,y],i)=>(
        <g key={i}><circle cx={x} cy={y} r="8" fill={["#FF5252","#FF7043","#FFCA28"][i]}/><path d={`M${x} ${y-8} Q${x+3} ${y-14} ${x+2} ${y-18}`} stroke="#4CAF50" strokeWidth="1.5" fill="none"/></g>
      ))}
      {/* Rain effect on leaves */}
      {wet&&[100,135,160].map((x,i)=><text key={i} x={x} y={85+i*15} fontSize="11" opacity=".6">💧</text>)}
      {happy&&!wet&&(
        <g><circle cx="130" cy="112" r="13" fill="rgba(255,235,165,.68)"/>
          <circle cx="126" cy="110" r="2" fill="#795548"/><circle cx="134" cy="110" r="2" fill="#795548"/>
          <path d="M125 115 Q130 119 135 115" stroke="#795548" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
          <circle cx="123" cy="113" r="3" fill="#FFB6C1" opacity=".6"/><circle cx="137" cy="113" r="3" fill="#FFB6C1" opacity=".6"/>
        </g>
      )}
      {happy&&!wet&&<><text x="188" y="108" fontSize="17" opacity=".9">✨</text><text x="62" y="120" fontSize="15" opacity=".78">🌸</text><text x="180" y="162" fontSize="13" opacity=".8">🍎</text></>}
    </svg>
  );
}

const PLANTS=[SeedSVG,SproutSVG,SmallPlantSVG,TreeSVG];

// ─────────────────────────────────────────────
// 💧 WATERING CAN
// ─────────────────────────────────────────────
function WCan(){
  return <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><ellipse cx="8" cy="13" rx="6" ry="5" fill="#81D4FA"/><path d="M14 11 Q18 8 20 6" stroke="#81D4FA" strokeWidth="2.5" strokeLinecap="round"/><circle cx="20" cy="5" r="2" fill="#29B6F6"/><path d="M2 13 Q1 18 3 19 Q8 21 13 19 Q15 18 14 13" fill="#B3E5FC"/><path d="M5 8 Q3 8 2 13" stroke="#81D4FA" strokeWidth="1.5" strokeLinecap="round"/><circle cx="10" cy="19.5" r="1.2" fill="#29B6F6" opacity=".7"/><circle cx="6" cy="20" r=".9" fill="#29B6F6" opacity=".5"/><circle cx="14" cy="20" r=".8" fill="#29B6F6" opacity=".6"/></svg>;
}

// ─────────────────────────────────────────────
// ✅ TASK ITEM
// ─────────────────────────────────────────────
function TaskItem({task,onComplete,onDelete,t}){
  const [burst,setBurst]=useState(false);
  const cat=CATEGORIES.find(c=>c.id===task.cat)||CATEGORIES[4];
  function doComplete(){
    if(task.completed)return;
    setBurst(true);setTimeout(()=>setBurst(false),950);
    onComplete(task.id);
  }
  return (
    <div className="t-in" style={{display:"flex",alignItems:"center",gap:10,position:"relative",
      background:task.completed?(t===TH.dark?"#0F2010":"#F0FFF4"):t.card,
      border:`1.5px solid ${task.completed?"#A5D6A7":t.border}`,borderRadius:16,padding:"10px 14px",
      transition:"all .25s",opacity:task.completed?.78:1,
      boxShadow:task.completed?"none":`0 2px 8px rgba(107,79,160,.06)`}}>
      {burst&&<Confetti on/>}
      {/* Category tag */}
      <div style={{width:3,height:32,borderRadius:2,background:cat.color,flexShrink:0}}/>
      <button onClick={doComplete} disabled={task.completed} className="btn"
        style={{width:30,height:30,borderRadius:"50%",flexShrink:0,border:`2.5px solid ${task.completed?"#7ED957":"#C4B5FD"}`,
          background:task.completed?"linear-gradient(135deg,#7ED957,#4CAF50)":"transparent",
          cursor:task.completed?"default":"pointer",display:"flex",alignItems:"center",justifyContent:"center",
          animation:task.completed?"none":"pulseGlow 2.5s infinite",boxShadow:task.completed?"0 2px 8px rgba(126,217,87,.5)":"none",transition:"all .2s"}}>
        {task.completed&&<span style={{color:"#fff",fontWeight:900,fontSize:14}}>✓</span>}
      </button>
      <span style={{flex:1,fontSize:14,fontWeight:600,color:task.completed?t.sub:t.text,textDecoration:task.completed?"line-through":"none",wordBreak:"break-word"}}>{task.text}</span>
      <span style={{fontSize:14,flexShrink:0}}>{cat.emoji}</span>
      {task.completed&&<span style={{background:"rgba(76,175,80,.12)",color:"#4CAF50",fontSize:10,fontWeight:800,padding:"2px 8px",borderRadius:99,flexShrink:0,border:"1px solid #A5D6A7"}}>+1 🌿</span>}
      <button onClick={()=>onDelete(task.id)}
        style={{background:"none",border:"none",cursor:"pointer",color:t.sub,fontSize:18,lineHeight:1,flexShrink:0,transition:"color .15s,transform .15s",borderRadius:"50%",width:24,height:24,display:"flex",alignItems:"center",justifyContent:"center"}}
        onMouseEnter={e=>{e.currentTarget.style.color="#FF8FAB";e.currentTarget.style.transform="scale(1.25)";}}
        onMouseLeave={e=>{e.currentTarget.style.color=t.sub;e.currentTarget.style.transform="scale(1)";}}>×</button>
    </div>
  );
}

// ─────────────────────────────────────────────
// 🌱 MAIN APP
// ─────────────────────────────────────────────
export default function PlantApp(){
  const init=load();
  const [tasks,    setTasks]    = useState(init.tasks||[]);
  const [points,   setPoints]   = useState(init.points||0);
  const [streak,   setStreak]   = useState(init.streak||1);
  const [sound,    setSound]    = useState(init.sound??true);
  const [night,    setNight]    = useState(init.night??false);
  const [unlocked, setUnlocked] = useState(init.unlocked||[]);
  const [weather,  setWeather]  = useState(init.weather||"sunny");
  const [goal,     setGoal]     = useState(init.goal||5);
  const [waterCnt, setWaterCnt] = useState(init.waterCount||0);
  const [focusDone,setFocusDone]= useState(init.focusDone||0);
  const [hist,     setHist]     = useState(init.hist||[]);
  const [season,   setSeason]   = useState(init.season||getSeason());
  const [usedCats, setUsedCats] = useState(init.usedCats||[]);

  const [input,    setInput]    = useState("");
  const [selCat,   setSelCat]   = useState("other");
  const [anim,     setAnim]     = useState("idle");
  const [evolved,  setEvolved]  = useState(false);
  const [sparks,   setSparks]   = useState(false);
  const [watering, setWatering] = useState(false);
  const [glowing,  setGlowing]  = useState(false);
  const [newBadge, setNewBadge] = useState(null);
  const [showBubble,setShowBubble]=useState(false);
  const [editGoal, setEditGoal] = useState(false);
  const [goalInput,setGoalInput]=useState(String(goal));
  const [activeTab,setActiveTab]=useState("tasks"); // tasks | focus | stats
  const [isMobileView,setIsMobileView]=useState(()=>{
    if(typeof window==="undefined") return false;
    return window.matchMedia("(max-width: 768px)").matches;
  });

  const prevStage=useRef(getStage(init.points||0));
  const inputRef=useRef(null);
  const animTimer=useRef(null);
  const bubbleTimer=useRef(null);
  const t=night?TH.dark:TH.light;
  const si=getStage(points);
  const stage=STAGES[si];
  const Plant=PLANTS[si];
  const done=tasks.filter(x=>x.completed).length;
  const total=tasks.length;
  const happy=done/Math.max(total,1)>=.5||done>=3;
  const allDone=total>0&&done===total;
  const s=SEASONS[season]||SEASONS.spring;

  const moodMsg=MOODS.find(m=>m.cond(points,waterCnt>0,happy))?.msg||"I believe in you! 💜";

  function go(name,ms){ clearTimeout(animTimer.current); setAnim(name); animTimer.current=setTimeout(()=>setAnim("idle"),ms); }

  // Show speech bubble periodically
  useEffect(()=>{
    const show=()=>{ setShowBubble(true); bubbleTimer.current=setTimeout(()=>setShowBubble(false),4000); };
    show();
    const iv=setInterval(show,18000);
    return()=>{ clearInterval(iv); clearTimeout(bubbleTimer.current); };
  },[]);

  useEffect(()=>{
    if(typeof window==="undefined") return;
    const mq=window.matchMedia("(max-width: 768px)");
    const onChange=(e)=>setIsMobileView(e.matches);
    setIsMobileView(mq.matches);
    if(mq.addEventListener) mq.addEventListener("change",onChange);
    else mq.addListener(onChange);
    return ()=>{
      if(mq.removeEventListener) mq.removeEventListener("change",onChange);
      else mq.removeListener(onChange);
    };
  },[]);

  // Persist + achievements
  useEffect(()=>{
    const nu=[...unlocked];
    let any=false;
    const perf=allDone&&total>0;
    ACHIEVEMENTS.forEach(a=>{
      if(!nu.includes(a.id)&&a.check(points,done,streak,usedCats.length,waterCnt,focusDone,perf)){
        nu.push(a.id);any=true;
        setNewBadge(a);setTimeout(()=>setNewBadge(null),4000);
      }
    });
    if(any)setUnlocked(nu);
    save({tasks,points,streak,sound,night,unlocked:any?nu:unlocked,weather,goal,waterCount:waterCnt,focusDone,hist,season,usedCats});

    const ns=getStage(points);
    if(ns>prevStage.current){
      go("grow",900);setEvolved(true);setSparks(true);setGlowing(true);
      setTimeout(()=>setEvolved(false),3500);
      setTimeout(()=>setSparks(false),1400);
      setTimeout(()=>setGlowing(false),2200);
      if(sound)playEvolution();
      prevStage.current=ns;
    }
  },[tasks,points,streak,sound,night,weather,goal,waterCnt,focusDone,season,usedCats]);

  useEffect(()=>{ document.body.style.background=t.bg; },[night]);

  function addTask(){
    const text=input.trim();if(!text)return;
    setTasks(p=>[...p,{id:Date.now(),text,completed:false,cat:selCat}]);
    setInput("");
    if(!usedCats.includes(selCat))setUsedCats(p=>[...p,selCat]);
    inputRef.current?.focus();
  }
  function completeTask(id){
    setTasks(p=>p.map(x=>x.id===id?{...x,completed:true}:x));
    setPoints(p=>p+1);
    go("happy",2000);setGlowing(true);setTimeout(()=>setGlowing(false),1800);
    if(sound)playChime();
  }
  function deleteTask(id){
    const task=tasks.find(x=>x.id===id);
    setTasks(p=>p.filter(x=>x.id!==id));
    if(task?.completed)setPoints(p=>Math.max(0,p-1));
  }
  function doWater(){
    if(watering)return;
    setWatering(true);go("water",1200);
    setWaterCnt(n=>n+1);
    if(sound)playWater();
    setTimeout(()=>setWatering(false),1500);
  }
  function onFocusComplete(){
    setPoints(p=>p+2);
    setFocusDone(n=>n+1);
    go("happy",2000);
  }

  const cls=anim==="grow"?"p-grow":anim==="happy"?"p-happy":anim==="water"?"p-water":"p-idle";
  const WEATHERS=["sunny","cloudy","rainy","snowy"];
  const SEASON_KEYS=Object.keys(SEASONS);

  return (
    <>
      <style>{CSS}</style>
      <Petals night={night} season={season}/>

      {/* Background blobs */}
      <div style={{position:"fixed",inset:0,pointerEvents:"none",overflow:"hidden",zIndex:0}}>
        {t.blobs.map((c,i)=>(
          <div key={i} style={{position:"absolute",width:[300,240,190,160][i],height:[300,240,190,160][i],borderRadius:"50%",background:c,
            top:["4%","58%","auto","32%"][i],left:["-9%","auto","4%","auto"][i],right:["auto","-7%","auto","9%"][i],bottom:["auto","auto","4%","auto"][i],
            animation:`blob ${6+i*1.2}s ease-in-out infinite`,animationDelay:["0s","1.5s","3s","2s"][i],
            opacity:night?.2:.45,filter:"blur(4px)"}}/>
        ))}
      </div>

      {/* Achievement toast */}
      {newBadge&&(
        <div style={{position:"fixed",bottom:32,left:"50%",transform:"translateX(-50%)",background:t.card,border:"2.5px solid #FFB6C1",borderRadius:22,padding:"14px 24px",display:"flex",alignItems:"center",gap:12,boxShadow:"0 10px 40px rgba(255,182,193,.45)",animation:"achievePop .5s ease",zIndex:200,whiteSpace:"nowrap"}}>
          <span style={{fontSize:32,animation:"heartbeat 1s ease-in-out 3"}}>{newBadge.icon}</span>
          <div><div style={{fontSize:14,fontWeight:900,color:t.accent}}>Achievement Unlocked! 🎉</div><div style={{fontSize:12,fontWeight:700,color:t.sub}}>{newBadge.label} — {newBadge.desc}</div></div>
        </div>
      )}

      {/* Main layout */}
      <div style={{position:"relative",zIndex:1,padding:isMobileView?"12px 8px 30px":"24px 16px 72px",display:"flex",justifyContent:"center"}}>
        <div style={{width:"100%",maxWidth:isMobileView?430:1080,background:night?"#0B0A1A":"#F3F0FF",border:isMobileView?"10px solid #141414":`1.5px solid ${night?"#2E2755":"#DCD2F8"}`,borderRadius:isMobileView?36:18,boxShadow:isMobileView?"0 16px 50px rgba(0,0,0,.35)":"0 14px 42px rgba(48,33,84,.2)",overflow:"hidden",position:"relative"}}>
          {!isMobileView&&(
            <div style={{height:34,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 12px",background:night?"#120F28":"#ECE8FF",borderBottom:`1px solid ${night?"#2E2755":"#DCD2F8"}`}}>
              <div style={{display:"flex",gap:6}}>
                {["#FF5F57","#FEBC2E","#28C840"].map((c,i)=><span key={i} style={{width:9,height:9,borderRadius:"50%",background:c,display:"inline-block"}}/>)}
              </div>
              <span style={{fontSize:11,fontWeight:800,color:night?"#A99EE0":"#6A5EA0"}}>Virtual Plant</span>
              <span style={{width:39}}/>
            </div>
          )}
          {isMobileView&&<div style={{position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",width:120,height:20,background:"#141414",borderBottomLeftRadius:14,borderBottomRightRadius:14,zIndex:3}}/>}
          <div style={{padding:isMobileView?"28px 10px 16px":"0"}}>
            <div style={{width:"100%",maxWidth:1000,margin:"0 auto",minHeight:"100vh",display:"flex",flexDirection:"column",gap:16,animation:"fadeUp .5s ease"}}>

          {/* ── HEADER ── */}
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div>
              <h1 style={{fontFamily:"'Pacifico',cursive",fontSize:24,color:night?t.accent:s.accent,animation:"titleBob 3.5s ease-in-out infinite",display:"inline-block"}}>
                {s.emoji} My Little Plant
              </h1>
              <p style={{fontSize:11,color:t.sub,marginTop:1,fontWeight:600}}>Complete tasks to help your plant grow!</p>
            </div>
            <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap",justifyContent:"flex-end"}}>
              <div style={{background:t.stat,border:`1.5px solid ${t.border}`,borderRadius:12,padding:"5px 9px",display:"flex",flexDirection:"column",alignItems:"center"}}>
                <span style={{fontSize:15}}>🔥</span>
                <span style={{fontSize:10,fontWeight:900,color:"#FF8A65"}}>{streak}d</span>
              </div>
              {[
  { icon: sound ? "🔔" : "🔕", action: () => setSound(s => !s) },
  { icon: night ? "☀️" : "🌙", action: () => setNight(n => !n) }
].map(({ icon, action }) => (
  <button
    key={icon}
    className="btn"
    onClick={action}
    style={{
      width: 36,
      height: 36,
      borderRadius: 11,
      border: `1.5px solid ${t.border}`,
      background: t.card,
      fontSize: 16,
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}
  >
    {icon}
  </button>
))}
            </div>
          </div>

          {/* ── DAILY QUOTE ── */}
          <QuoteCard t={t}/>

          {/* ── PLANT CARD ── */}
          <div className="card" style={{background:night?`linear-gradient(160deg,#1A1535,#0F0D1F)`:`linear-gradient(160deg,${s.bg},#FFFFFF)`,borderRadius:28,padding:"20px 18px 18px",boxShadow:night?"0 10px 40px rgba(0,0,0,.5)":"0 8px 32px rgba(107,79,160,.14)",border:`1.5px solid ${t.border}`,display:"flex",flexDirection:"column",alignItems:"center",gap:12,position:"relative",overflow:"hidden"}}>

            {/* Weather + season controls (compact top row) */}
            <div style={{display:"flex",gap:6,alignSelf:"stretch",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{display:"flex",gap:4}}>
                {WEATHERS.map(w=>(
                  <button key={w} className="btn" onClick={()=>setWeather(w)}
                    style={{padding:"3px 8px",borderRadius:99,fontSize:12,background:weather===w?"linear-gradient(135deg,#CDB4FF,#9B7FFF)":t.stat,border:`1px solid ${weather===w?"#9B7FFF":t.border}`,color:weather===w?"#fff":t.sub,fontWeight:weather===w?800:600,transition:"all .2s"}}>
                    {{"sunny":"☀️","cloudy":"⛅","rainy":"🌧","snowy":"❄️"}[w]}
                  </button>
                ))}
              </div>
              <div style={{display:"flex",gap:4}}>
                {SEASON_KEYS.map(sk=>(
                  <button key={sk} className="btn" onClick={()=>setSeason(sk)}
                    style={{padding:"3px 8px",borderRadius:99,fontSize:12,background:season===sk?`linear-gradient(135deg,${s.sky1},${s.sky2})`:t.stat,border:`1px solid ${season===sk?s.accent:t.border}`,color:season===sk?s.accent:t.sub,fontWeight:season===sk?800:600,transition:"all .2s"}}>
                    {SEASONS[sk].emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Evolved banner */}
            {evolved&&(
              <div style={{position:"absolute",top:14,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(90deg,#FFB6C1,#FFE5A5,#7ED957,#CDB4FF)",backgroundSize:"300% 100%",animation:"shimmer 1.3s linear infinite",color:"#fff",fontWeight:900,fontSize:13,padding:"7px 22px",borderRadius:99,boxShadow:"0 4px 20px rgba(0,0,0,.25)",whiteSpace:"nowrap",zIndex:10,textShadow:"0 1px 3px rgba(0,0,0,.3)"}}>
                🎉 Your plant evolved into a {stage.name}!
              </div>
            )}
            <SparkleRing on={sparks}/>

            {/* Stage + mood */}
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <div style={{background:night?"linear-gradient(135deg,#2A1F50,#182540)":"linear-gradient(135deg,#E8D5FF,#D5F0FF)",borderRadius:99,padding:"4px 16px",fontSize:12,fontWeight:800,color:t.accent,letterSpacing:.5,border:`1px solid ${t.border}`}}>
                {stage.emoji} Stage {si+1}: {stage.name.toUpperCase()}
              </div>
              {allDone&&<span style={{fontSize:18,animation:"sparkleSpread 1.5s ease-in-out infinite"}}>🦋</span>}
            </div>

            {/* Speech bubble */}
            {showBubble&&<SpeechBubble msg={moodMsg} t={t}/>}

            {/* Plant */}
            <div style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center"}}>
              {!night&&(
                <div style={{position:"absolute",inset:0,borderRadius:18,background:`linear-gradient(180deg,${s.sky1},${s.sky2})`,opacity:.35,pointerEvents:"none"}}/>
              )}
              <WeatherLayer weather={weather} night={night}/>
              <WaterDrops on={watering}/>
              <div className={cls} style={{display:"flex",alignItems:"center",justifyContent:"center",filter:glowing?"drop-shadow(0 0 20px rgba(126,217,87,.8))":"none",transition:"filter .7s"}}>
                <Plant happy={happy} weather={weather}/>
              </div>
              <Bee night={night}/>
              <Butterfly visible={allDone}/>
            </div>

            {/* Actions row */}
            <div style={{display:"flex",gap:8,width:"100%"}}>
              <button className="btn" onClick={doWater} disabled={watering}
                style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:7,padding:"9px 0",borderRadius:99,background:watering?"#E3F2FD":"linear-gradient(135deg,#81D4FA,#29B6F6)",color:"#fff",fontWeight:800,fontSize:13,boxShadow:watering?"none":"0 4px 14px rgba(41,182,246,.42)",transition:"all .2s"}}>
                <WCan/>{watering?"Watering…":"Water 💧"}
              </button>
              <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:6,background:t.stat,borderRadius:99,padding:"9px 0",border:`1.5px solid ${t.border}`,fontSize:12,fontWeight:700,color:t.sub}}>
                💧×{waterCnt} today
              </div>
            </div>

            {/* Vine bar */}
            <div style={{width:"100%",padding:"0 2px"}}><VineBar pts={points} t={t}/></div>

            {/* Stats + goal ring */}
            <div style={{display:"flex",gap:8,width:"100%",alignItems:"stretch"}}>
              <div style={{flex:1,display:"flex",flexDirection:"column",gap:8}}>
                {[{l:"Points",v:points,i:"⭐",c:"#6B4FA0"},{l:"Done",v:done,i:"✅",c:"#4CAF50"},{l:"Streak",v:`${streak}d`,i:"🔥",c:"#FF8A65"}].map(({l,v,i,c})=>(
                  <div key={l} style={{flex:1,display:"flex",alignItems:"center",gap:8,background:t.stat,borderRadius:12,padding:"7px 12px",border:`1.5px solid ${t.border}`}}>
                    <span style={{fontSize:18}}>{i}</span>
                    <div><div style={{fontSize:16,fontWeight:900,color:c,lineHeight:1}}>{v}</div><div style={{fontSize:9,fontWeight:700,color:t.sub}}>{l}</div></div>
                  </div>
                ))}
              </div>
              {/* Goal ring */}
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:t.stat,borderRadius:16,padding:"12px",border:`1.5px solid ${t.border}`,gap:6}}>
                <GoalRing done={done} goal={goal} t={t}/>
                {editGoal?(
                  <div style={{display:"flex",gap:4}}>
                    <input value={goalInput} onChange={e=>setGoalInput(e.target.value)} type="number" min="1" max="20"
                      style={{width:44,borderRadius:8,border:`1.5px solid ${t.border}`,background:t.inp,color:t.text,fontSize:12,fontWeight:700,textAlign:"center",padding:"2px 4px"}}/>
                    <button className="btn" onClick={()=>{setGoal(Math.max(1,parseInt(goalInput)||5));setEditGoal(false);}} style={{background:"#7ED957",borderRadius:8,color:"#fff",fontWeight:800,fontSize:11,padding:"3px 8px"}}>✓</button>
                  </div>
                ):(
                  <button className="btn" onClick={()=>setEditGoal(true)} style={{background:t.prog,borderRadius:99,border:`1px solid ${t.border}`,color:t.sub,fontSize:10,fontWeight:700,padding:"3px 10px"}}>🎯 Goal: {goal}</button>
                )}
              </div>
            </div>
          </div>

          {/* ── TABS ── */}
          <div style={{display:"flex",gap:0,background:t.card,borderRadius:18,padding:4,border:`1.5px solid ${t.border}`}}>
            {[{k:"tasks",l:"📝 Tasks"},{k:"focus",l:"⏱ Focus"},{k:"stats",l:"📊 Stats"}].map(({k,l})=>(
              <button key={k} className="btn" onClick={()=>setActiveTab(k)}
                style={{flex:1,padding:"9px 0",borderRadius:14,background:activeTab===k?"linear-gradient(135deg,#CDB4FF,#9B7FFF)":t.card,color:activeTab===k?"#fff":t.sub,fontWeight:800,fontSize:12,border:"none",transition:"all .2s",boxShadow:activeTab===k?"0 3px 10px rgba(155,127,255,.35)":"none"}}>
                {l}
              </button>
            ))}
          </div>

          {/* ── TASKS TAB ── */}
          {activeTab==="tasks"&&(
            <>
              {/* Add task */}
              <div style={{width:"100%",background:t.card,borderRadius:22,padding:"16px",boxShadow:`0 4px 20px rgba(107,79,160,.08)`,border:`1.5px solid ${t.border}`}}>
                <p style={{fontSize:13,fontWeight:800,color:t.sub,marginBottom:10}}>➕ Add a Task</p>
                {/* Category selector */}
                <div style={{display:"flex",gap:6,marginBottom:10,flexWrap:"wrap"}}>
                  {CATEGORIES.map(c=>(
                    <button key={c.id} className="btn" onClick={()=>setSelCat(c.id)}
                      style={{padding:"4px 10px",borderRadius:99,fontSize:11,fontWeight:800,background:selCat===c.id?c.color:"transparent",color:selCat===c.id?"#fff":t.sub,border:`1.5px solid ${selCat===c.id?c.color:t.border}`,transition:"all .2s"}}>
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
                <div style={{display:"flex",gap:8}}>
                  <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTask()}
                    placeholder="What will you accomplish today? ✨" maxLength={80}
                    style={{flex:1,padding:"11px 15px",borderRadius:14,border:`1.5px solid ${input.trim()?"#C4B5FD":t.inpB}`,background:t.inp,fontSize:13,fontWeight:600,color:t.text,transition:"all .2s",fontFamily:"'Nunito',sans-serif"}}
                    onFocus={e=>{e.target.style.borderColor="#C4B5FD";e.target.style.boxShadow="0 0 0 3px rgba(196,181,253,.2)";}}
                    onBlur={e=>{e.target.style.borderColor=t.inpB;e.target.style.boxShadow="none";}}/>
                  <button onClick={addTask} disabled={!input.trim()} className="btn"
                    style={{padding:"11px 17px",borderRadius:14,background:input.trim()?"linear-gradient(135deg,#A8E063,#56AB2F)":t.prog,color:input.trim()?"#fff":t.sub,fontWeight:800,fontSize:21,flexShrink:0,boxShadow:input.trim()?"0 4px 14px rgba(126,217,87,.45)":"none",transition:"all .2s"}}>＋</button>
                </div>
              </div>

              {/* Task list */}
              {tasks.length>0?(
                <div style={{width:"100%",background:t.card,borderRadius:22,padding:"16px",boxShadow:`0 4px 20px rgba(107,79,160,.08)`,border:`1.5px solid ${t.border}`,display:"flex",flexDirection:"column",gap:8}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:2}}>
                    <p style={{fontSize:13,fontWeight:800,color:t.sub}}>🌸 Your Tasks</p>
                    <span style={{fontSize:11,fontWeight:700,color:done===total&&total>0?"#7ED957":t.sub}}>{done}/{total} done{done===total&&total>0?" 🎉":""}</span>
                  </div>
                  {tasks.filter(x=>!x.completed).map(task=><TaskItem key={task.id} task={task} onComplete={completeTask} onDelete={deleteTask} t={t}/>)}
                  {tasks.filter(x=>x.completed).length>0&&(
                    <><div style={{height:1,background:t.border,margin:"4px 0"}}/><p style={{fontSize:10,fontWeight:700,color:t.sub,padding:"0 2px"}}>Completed ✓</p>
                    {tasks.filter(x=>x.completed).map(task=><TaskItem key={task.id} task={task} onComplete={completeTask} onDelete={deleteTask} t={t}/>)}</>
                  )}
                </div>
              ):(
                <div style={{textAlign:"center",padding:"10px 0",color:t.sub,fontSize:13,fontWeight:600}}>Add a task above to start growing your plant! 🌱</div>
              )}
            </>
          )}

          {/* ── FOCUS TAB ── */}
          {activeTab==="focus"&&(
            <FocusTimer onComplete={onFocusComplete} t={t} sound={sound}/>
          )}

          {/* ── STATS TAB ── */}
          {activeTab==="stats"&&(
            <>
              <WeeklyChart hist={hist} today_pts={points} t={t}/>

              {/* Achievements */}
              <div style={{width:"100%",background:t.card,borderRadius:22,padding:"16px 18px",border:`1.5px solid ${t.border}`,boxShadow:`0 4px 20px rgba(107,79,160,.07)`}}>
                <p style={{fontSize:12,fontWeight:800,color:t.sub,marginBottom:14}}>🏆 Achievements ({unlocked.length}/{ACHIEVEMENTS.length})</p>
                <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"space-around"}}>
                  {ACHIEVEMENTS.map(a=><Badge key={a.id} a={a} unlocked={unlocked.includes(a.id)} t={t}/>)}
                </div>
              </div>

              {/* Growth guide */}
              <div style={{width:"100%",background:`linear-gradient(135deg,${night?"#1A1535":"#FFF9F0"},${night?"#201840":"#F5F0FF"})`,borderRadius:18,padding:"14px 18px",border:`1.5px solid ${night?"#3A3010":"#FFE5A5"}`}}>
                <p style={{fontSize:12,fontWeight:800,color:night?"#C8A835":"#B08A40",marginBottom:10}}>🌱 Growth Guide</p>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {STAGES.map((sg,i)=>(
                    <div key={sg.name} style={{display:"flex",alignItems:"center",gap:10,opacity:si===i?1:.4,transition:"opacity .3s"}}>
                      <span style={{fontSize:20}}>{sg.emoji}</span>
                      <div style={{flex:1}}>
                        <span style={{fontSize:12,fontWeight:700,color:t.accent}}>{sg.name}</span>
                        <span style={{fontSize:11,color:t.sub,marginLeft:6}}>{i===STAGES.length-1?`${sg.min}+ pts`:`${sg.min}–${sg.max} pts`}</span>
                      </div>
                      {si===i&&<span style={{fontSize:10,fontWeight:800,background:"linear-gradient(135deg,#7ED957,#4CAF50)",color:"#fff",padding:"2px 10px",borderRadius:99,boxShadow:"0 2px 6px rgba(126,217,87,.4)"}}>NOW</span>}
                      {si>i&&<span style={{fontSize:14}}>✅</span>}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <p style={{textAlign:"center",fontSize:11,color:t.sub,fontWeight:600}}>🌙 Resets every day — come back tomorrow to grow again!</p>
            </div>
          </div>
          {isMobileView&&<div style={{height:5,width:90,borderRadius:99,background:"#2B2B2B",margin:"0 auto 10px",opacity:.8}}/>}
        </div>
      </div>
    </>
  );
}


