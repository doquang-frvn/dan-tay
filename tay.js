/* ============================================================
   ĐIỀU KHIỂN BẰNG TAY (dùng chung cho trang chủ và mọi trò)
   - Bật một lần ở trang chủ ("✋ Chơi bằng tay"): nhớ lại, các trò mở ra tự bật camera.
   - Bàn tay hiện thành con trỏ ✋. Chỉ vào nút / thẻ / đường dẫn nào và giữ yên ~1,3 giây → bấm.
   - Trong lúc đang chơi một ván (GioiHan.playing() = true) thì tắt bấm để không bấm nhầm.
   API:
     TAY.on() / TAY.set(true|false)      bật / tắt (nhớ trong máy)
     TAY.feed([{x,y}], {draw})           trò gửi vị trí ngón trỏ (toạ độ màn hình) mỗi khung hình
     TAY.auto(fn)                         nếu đang bật: tự chạy fn (vd bấm "Bật camera") khi trang mở
     TAY.camera(opts)                     trang chủ: tự mở camera + bộ nhận diện bàn tay riêng
   ============================================================ */
(function(){
"use strict";
const KEY="tay_on",HOLD=1300;
const S={pts:[],t:0,draw:true,cur:[],target:null,p:0,armT:0,last:performance.now(),acs:[],block:null};
function on(){try{return localStorage.getItem(KEY)==="1";}catch(e){return false;}}
function set(v){try{localStorage.setItem(KEY,v?"1":"0");}catch(e){}}

/* ---- âm thanh: trình duyệt chặn tiếng tới khi được chạm thật một lần ---- */
const AC=window.AudioContext||window.webkitAudioContext;
if(AC&&!AC.__tay){
  const Wrapped=function(...a){const c=new AC(...a);S.acs.push(c);return c;};
  Wrapped.prototype=AC.prototype;Wrapped.__tay=true;
  window.AudioContext=Wrapped;if(window.webkitAudioContext)window.webkitAudioContext=Wrapped;
}
function resumeAll(){for(const c of S.acs)try{if(c.state==="suspended")c.resume();}catch(e){}
  try{if(window.GIONG&&GIONG.unlock)GIONG.unlock();}catch(e){}}
for(const ev of ["pointerdown","touchend","keydown","click"])window.addEventListener(ev,e=>{if(e.isTrusted)resumeAll();},{capture:true,passive:true});

/* ---- giao diện ---- */
const CSS=`
.tay-cur{position:fixed;z-index:99990;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;pointer-events:none;display:grid;place-items:center;
  font-size:34px;background:conic-gradient(#2fd6a3 var(--p,0%),rgba(47,214,163,.28) 0);box-shadow:0 4px 18px rgba(0,0,0,.45)}
.tay-cur::before{content:"";position:absolute;inset:7px;border-radius:50%;background:rgba(14,20,40,.55)}
.tay-cur span{position:relative}
.tay-hov{outline:5px solid #2fd6a3!important;outline-offset:3px;box-shadow:0 0 28px rgba(47,214,163,.7)!important}
.tay-snd{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99991;background:#ffcf4a;color:#2a1800;border-radius:999px;
  padding:10px 20px;font:800 18px "Baloo 2",system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);pointer-events:none}
`;
function css(){if(document.getElementById("tay-css"))return;const s=document.createElement("style");s.id="tay-css";s.textContent=CSS;document.head.appendChild(s);}
function cursor(i){while(S.cur.length<=i){const d=document.createElement("div");d.className="tay-cur";d.innerHTML="<span>✋</span>";d.hidden=true;document.body.appendChild(d);S.cur.push(d);}return S.cur[i];}

const CLICKABLE='a[href],button,[data-tay],[role="button"],summary,label.btn';
function pick(x,y){
  let el=document.elementFromPoint(x,y);if(!el)return null;
  el=el.closest(CLICKABLE);
  if(!el||el.disabled||el.dataset.tay==="off"||el.closest("[hidden]"))return null;
  return el;
}
function blocked(){
  if(S.always)return false;      /* trò 3D: lúc nào cũng điều khiển bằng tay */
  try{if(S.block&&S.block())return true;}catch(e){}
  try{if(window.GioiHan&&GioiHan.playing&&GioiHan.playing())return true;}catch(e){}
  return false;
}
function setTarget(el){
  if(S.target===el)return;
  if(S.target)S.target.classList.remove("tay-hov");
  S.target=el;S.p=0;
  if(el)el.classList.add("tay-hov");
}
function loop(){
  requestAnimationFrame(loop);
  const now=performance.now(),dt=Math.min(100,now-S.last);S.last=now;
  const pts=now-S.t<350?S.pts:[];
  const stop=blocked()||now<S.armT;
  /* con trỏ */
  for(let i=0;i<Math.max(pts.length,S.cur.length);i++){
    const d=cursor(i),p=pts[i];
    if(!p||!S.draw||blocked()){d.hidden=true;continue;}
    d.hidden=false;d.style.left=Math.max(0,Math.min(innerWidth,p.x))+"px";d.style.top=Math.max(0,Math.min(innerHeight,p.y))+"px";
  }
  if(stop||!pts.length){setTarget(null);for(const d of S.cur)d.style.setProperty("--p","0%");return;}
  /* nút đang được chỉ vào: lấy bàn tay đầu tiên chỉ trúng nút */
  let el=null,who=-1;
  for(let i=0;i<pts.length;i++){const e=pick(pts[i].x,pts[i].y);if(e){el=e;who=i;break;}}
  setTarget(el);
  S.cur.forEach((d,i)=>d.style.setProperty("--p",(i===who?Math.min(100,S.p/HOLD*100):0)+"%"));
  if(!el)return;
  S.p+=dt;
  if(S.p>=HOLD){
    const t=el;setTarget(null);S.armT=now+1200;
    t.click();
  }
}

/* nhắc chạm màn hình nếu tiếng đang bị chặn */
let sndTip=null;
function checkSound(){
  const sus=S.acs.some(c=>c.state==="suspended");
  if(sus&&!sndTip&&on()){sndTip=document.createElement("div");sndTip.className="tay-snd";sndTip.textContent="🔊 Chạm vào màn hình một lần để bật tiếng";document.body.appendChild(sndTip);}
  if(!sus&&sndTip){sndTip.remove();sndTip=null;}
}

/* ---- camera riêng cho trang chủ ---- */
async function camera(o){
  o=o||{};
  const v=document.createElement("video");v.muted=true;v.playsInline=true;v.setAttribute("playsinline","");v.className=o.cls||"tay-video";
  document.body.prepend(v);
  const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},audio:false});
  v.srcObject=st;await v.play();
  const base="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const {FilesetResolver,HandLandmarker}=await import(base+"/vision_bundle.mjs");
  const files=await FilesetResolver.forVisionTasks(base+"/wasm");
  const opt=d=>({baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",delegate:d},runningMode:"VIDEO",numHands:2,minHandDetectionConfidence:.4,minHandPresenceConfidence:.35,minTrackingConfidence:.35});
  let lm;try{lm=await HandLandmarker.createFromOptions(files,opt("GPU"));}catch(_){lm=await HandLandmarker.createFromOptions(files,opt("CPU"));}
  let lastT=-1;const sm={};let lastLms=null,seen=0;
  /* Bộ lọc One-Euro: tay giữ yên → cực mượt, tay vẩy nhanh → bám theo ngay */
  const euro=()=>{const f={v:null,dv:0,t:0};const al=(c,dt)=>1/(1+1/(6.2832*c*dt));
    return (v,now)=>{if(f.v===null){f.v=v;f.t=now;return v;}
      const dt=Math.max(.001,Math.min(.1,(now-f.t)/1000));f.t=now;
      const dv=(v-f.v)/dt;f.dv+=(dv-f.dv)*al(1.5,dt);
      f.v+=(v-f.v)*al(.5+.004*Math.abs(f.dv),dt);return f.v;};};
  const tick=()=>{
    requestAnimationFrame(tick);
    if(document.hidden||!v.videoWidth||v.currentTime===lastT)return;lastT=v.currentTime;
    const now=performance.now();
    let r;try{r=lm.detectForVideo(v,now);}catch(e){return;}
    let lms=r.landmarks||[];
    if(lms.length){lastLms=lms;seen=now;}
    else if(lastLms&&now-seen<400)lms=lastLms;    /* hụt 1-2 khung hình: giữ tay cũ */
    else lastLms=null;
    const W=innerWidth,H=innerHeight,s=Math.max(W/v.videoWidth,H/v.videoHeight),ox=(W-v.videoWidth*s)/2,oy=(H-v.videoHeight*s)/2;
    const pts=lms.map((L,i)=>{
      const p=L[8],x=W-(p.x*v.videoWidth*s+ox),y=p.y*v.videoHeight*s+oy;   /* ảnh soi gương */
      const k="h"+i;if(!sm[k])sm[k]={fx:euro(),fy:euro()};
      return {x:sm[k].fx(x,now),y:sm[k].fy(y,now)};
    });
    if(!lms.length)for(const k in sm)delete sm[k];
    S.pts=pts;S.t=now;S.draw=true;
  };
  tick();
  return v;
}

window.TAY={
  on,set,camera,HOLD,
  feed(pts,opt){S.pts=(pts||[]).filter(p=>p&&isFinite(p.x)&&isFinite(p.y));S.t=performance.now();S.draw=!opt||opt.draw!==false;},
  block(fn){S.block=fn;},
  always(v){S.always=!!v;},
  auto(fn){if(!on())return;const go=()=>setTimeout(()=>{try{fn();}catch(e){}},350);
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();}
};
const start=()=>{css();S.armT=performance.now()+1500;loop();setInterval(checkSound,1500);};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
