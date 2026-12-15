/* ============================================================
   ĐIỀU KHIỂN TRÒ 3D BẰNG TAY QUA CAMERA (Khám Phá Vũ Trụ, Giải Phẫu Khủng Long)
   Cử chỉ:
     ☝️ chỉ ngón trỏ + giữ yên        → chọn (nút bấm do tay.js lo; vật thể 3D thì gọi cb.tap)
     🤏 chụm ngón cái + ngón trỏ, kéo → xoay            (cb.drag(dx,dy))
     🤏🤏 hai tay cùng chụm, kéo ra/vào → phóng to/thu nhỏ (cb.zoom(tỉ lệ))
     🙌 hai bàn tay XÒE kéo ra xa/lại gần → cb.spread(tỉ lệ)  (phóng to, thu nhỏ — dễ hơn chụm)
     🙌 giơ hai bàn tay mở             → cb.both(true, độ dang rộng 0..1)   (lái tàu: tăng ga)
   Chọn vật đang DI CHUYỂN: vòng chọn bám theo vật (cb.hover trả về mã của vật).
   Hình của bé hiện trong khung tròn (mũ phi hành gia / nhà khoa học).
   TAY3D.start({label, cls, canvas, drag, zoom, tap, both, active}) · TAY3D.stop() · TAY3D.on
   ============================================================ */
(function(){
"use strict";
const S={on:false,video:null,pip:null,lm:null,stream:null,cb:{},sm:{},pin:{},prev:null,prevD:0,prevS:0,dw:{key:null,x:0,y:0,t:0,cool:0},ring:null,lastT:-1,raf:0,lastPoint:0};
const CSS=`
.t3-pip{position:fixed;left:12px;bottom:158px;z-index:7;width:124px;text-align:center;pointer-events:none;font:800 13px "Baloo 2",system-ui,sans-serif;color:#fff;text-shadow:0 1px 4px #000}
.t3-pip .face{width:124px;height:124px;border-radius:50%;overflow:hidden;border:5px solid #fff;box-shadow:0 6px 22px rgba(0,0,0,.6),inset 0 0 0 3px #ff9f43;background:#111;position:relative}
.t3-pip video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}
.t3-pip.space .face{border-color:#e9eef7;box-shadow:0 0 0 5px #ff8a3d,0 6px 22px rgba(0,0,0,.6)}
.t3-pip.space .face::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 30% 22%,rgba(255,255,255,.4),rgba(255,255,255,0) 38%)}
.t3-pip.dino .face{border-color:#f4e3b5;box-shadow:0 0 0 5px #7a5a2a,0 6px 22px rgba(0,0,0,.6)}
.t3-ring{position:fixed;z-index:99989;width:86px;height:86px;margin:-43px 0 0 -43px;border-radius:50%;pointer-events:none;
  background:conic-gradient(#ffcf4a var(--p,0%),rgba(255,207,74,.18) 0);-webkit-mask:radial-gradient(circle,transparent 34px,#000 35px);mask:radial-gradient(circle,transparent 34px,#000 35px)}
.t3-grab{position:fixed;z-index:99990;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;pointer-events:none;border:5px solid #ffcf4a;background:rgba(255,207,74,.3);display:grid;place-items:center;font-size:24px}
@media (max-width:700px),(orientation:portrait){.t3-pip{left:8px;bottom:auto;top:150px;width:84px;font-size:11px}.t3-pip .face{width:84px;height:84px;border-width:4px}}
@media (max-height:480px) and (orientation:landscape){.t3-pip{width:88px;bottom:66px}.t3-pip .face{width:88px;height:88px}}
`;
function css(){if(document.getElementById("t3-css"))return;const s=document.createElement("style");s.id="t3-css";s.textContent=CSS;document.head.appendChild(s);}
const d2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
/* Bộ lọc One-Euro: tay giữ yên → cực mượt, tay vẩy nhanh → bám theo ngay */
function euro(){const f={v:null,dv:0,t:0};
  const al=(c,dt)=>1/(1+1/(6.2832*c*dt));
  return (v,now)=>{if(f.v===null){f.v=v;f.t=now;return v;}
    const dt=Math.max(.001,Math.min(.1,(now-f.t)/1000));f.t=now;
    const dv=(v-f.v)/dt;f.dv+=(dv-f.dv)*al(1.5,dt);
    f.v+=(v-f.v)*al(.5+.004*Math.abs(f.dv),dt);return f.v;};}
function euroPt(){const fx=euro(),fy=euro();return (p,now)=>({x:fx(p.x,now),y:fy(p.y,now)});}
const grabs=[];
function grabEl(i){while(grabs.length<=i){const d=document.createElement("div");d.className="t3-grab";d.textContent="🤏";d.hidden=true;document.body.appendChild(d);grabs.push(d);}return grabs[i];}

/* nhận danh sách bàn tay (mỗi tay 21 điểm, toạ độ 0..1 của ảnh camera) */
function process(list,now){
  const W=innerWidth,H=innerHeight,cb=S.cb;
  /* đổi sang toạ độ màn hình (soi gương), nới 1,3 lần để tay với tới sát mép */
  let hs=(list||[]).map(L=>{
    const P=i=>({x:W/2+(.5-L[i].x)*W*1.3,y:H/2+(L[i].y-.5)*H*1.3});
    const size=Math.hypot(L[0].x-L[9].x,L[0].y-L[9].y)||.1,pd=Math.hypot(L[4].x-L[8].x,L[4].y-L[8].y)/size;
    const tip=P(8),th=P(4);return {tip,mid:{x:(tip.x+th.x)/2,y:(tip.y+th.y)/2},pd,raw:L};
  }).sort((a,b)=>a.tip.x-b.tip.x).slice(0,2);
  /* làm mượt + trạng thái chụm (có trễ để không nhấp nháy) */
  const keys=hs.length===2?["L","R"]:hs.length===1?[hs[0].tip.x<W/2?"L":"R"]:[];
  for(const k of ["L","R"])if(!keys.includes(k)){delete S.sm[k];S.pin[k]=false;}
  hs.forEach((h,i)=>{const k=keys[i];h.k=k;
    if(!S.sm[k])S.sm[k]={tip:euroPt(),mid:euroPt()};
    h.tip=S.sm[k].tip(h.tip,now);h.mid=S.sm[k].mid(h.mid,now);
    if(!S.pin[k]&&h.pd<.3)S.pin[k]=true;else if(S.pin[k]&&h.pd>.5)S.pin[k]=false;
    h.pinch=S.pin[k];});
  const pinched=hs.filter(h=>h.pinch),open=hs.filter(h=>!h.pinch);
  const act=()=>{if(cb.active)cb.active();};
  /* 🤏 xoay / 🤏🤏 phóng to */
  if(pinched.length===2){
    const d=d2(pinched[0].mid,pinched[1].mid);
    if(S.prevD>0&&d>20){const r=d/S.prevD;if(Math.abs(r-1)>.004&&cb.zoom){cb.zoom(Math.max(.9,Math.min(1.1,r)));act();}}
    S.prevD=d;S.prev=null;
  }else if(pinched.length===1){
    const m=pinched[0].mid;
    if(S.prev&&S.prev.k===pinched[0].k){const dx=m.x-S.prev.x,dy=m.y-S.prev.y;if(Math.hypot(dx,dy)>.8&&Math.hypot(dx,dy)<160&&cb.drag){cb.drag(dx,dy);act();}}
    S.prev={x:m.x,y:m.y,k:pinched[0].k};S.prevD=0;
  }else{S.prev=null;S.prevD=0;}
  pinched.forEach((h,i)=>{const g=grabEl(i);g.hidden=false;g.style.left=h.mid.x+"px";g.style.top=h.mid.y+"px";});
  for(let i=pinched.length;i<grabs.length;i++)grabs[i].hidden=true;
  /* 🙌 hai bàn tay mở như cầm vô lăng: nghiêng = rẽ, cao/thấp = ngóc lên/chúi xuống, dang rộng = siêu tốc */
  const both=open.length===2&&open.every(h=>h.tip.y<H*.92);
  if(cb.both){
    let spread=0,tilt=0,lift=0;
    if(both){const L=open[0].tip,R=open[1].tip;
      spread=Math.min(1,Math.abs(R.x-L.x)/W);
      tilt=Math.max(-1,Math.min(1,(L.y-R.y)/Math.max(140,Math.abs(R.x-L.x))));
      lift=Math.max(-1,Math.min(1,(H*.5-(L.y+R.y)/2)/(H*.42)));}
    cb.both(both,spread,tilt,lift);if(both)act();
  }
  /* 🙌 hai bàn tay xòe kéo ra/vào = phóng to/thu nhỏ */
  if(open.length===2){
    const d=d2(open[0].tip,open[1].tip);
    if(S.prevS>0&&d>40&&cb.spread){const r=d/S.prevS;if(Math.abs(r-1)>.003){cb.spread(Math.max(.92,Math.min(1.08,r)));act();}}
    S.prevS=d;
  }else S.prevS=0;
  /* ☝️ chỉ + giữ yên: nút bấm → tay.js; vật thể 3D → cb.tap */
  const pts=pinched.length?[]:open.map(h=>h.tip);
  if(window.TAY)TAY.feed(pts);
  if(pts.length)S.lastPoint=now;
  const p=pts.length===1?pts[0]:null,dw=S.dw;let prog=0;
  if(p&&cb.tap&&now>dw.cool){
    const el=document.elementFromPoint(Math.max(0,Math.min(W-1,p.x)),Math.max(0,Math.min(H-1,p.y)));
    /* key = mã vật đang chỉ vào; vật di chuyển vẫn giữ nguyên key nên vòng chọn bám theo */
    const key=el===S.cb.canvas?(cb.hover?cb.hover(p.x,p.y):"bất kỳ"):null;
    if(key&&key===dw.key){dw.x=p.x;dw.y=p.y;if(!dw.t)dw.t=now;prog=(now-dw.t)/1100;
      if(prog>=1){dw.t=0;dw.key=null;dw.cool=now+1300;prog=0;cb.tap(p.x,p.y);act();}}
    else{dw.key=key;dw.x=p.x;dw.y=p.y;dw.t=key?now:0;}
  }else{dw.t=0;dw.key=null;}
  if(S.ring){S.ring.hidden=!(prog>0.05);if(prog>0){S.ring.style.left=p.x+"px";S.ring.style.top=p.y+"px";S.ring.style.setProperty("--p",Math.min(100,prog*100)+"%");}}
  if(hs.length)act();
}
function loop(){
  S.raf=requestAnimationFrame(loop);
  const v=S.video;if(!S.on||!S.lm||!v||!v.videoWidth||document.hidden||v.currentTime===S.lastT)return;S.lastT=v.currentTime;
  const now=performance.now();
  let r;try{r=S.lm.detectForVideo(v,now);}catch(e){return;}
  let lms=r.landmarks||[];
  if(lms.length){S.lastLms=lms;S.seen=now;}
  else if(S.lastLms&&now-S.seen<400)lms=S.lastLms;   /* hụt 1-2 khung hình: giữ tay cũ, không nhảy */
  else S.lastLms=null;
  process(lms,now);
}
async function start(o){
  if(S.on)return true;
  css();S.cb=o||{};
  const pip=document.createElement("div");pip.className="t3-pip "+(o.cls||"");
  const face=document.createElement("div");face.className="face";
  const v=document.createElement("video");v.muted=true;v.playsInline=true;v.setAttribute("playsinline","");
  face.appendChild(v);pip.appendChild(face);pip.appendChild(document.createTextNode(o.label||""));
  S.ring=document.createElement("div");S.ring.className="t3-ring";S.ring.hidden=true;
  try{
    if(!o.fake){
      S.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},audio:false});
      v.srcObject=S.stream;await v.play();
      const base="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
      const {FilesetResolver,HandLandmarker}=await import(base+"/vision_bundle.mjs");
      const files=await FilesetResolver.forVisionTasks(base+"/wasm");
      const opt=d=>({baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",delegate:d},runningMode:"VIDEO",numHands:2,minHandDetectionConfidence:.4,minHandPresenceConfidence:.35,minTrackingConfidence:.35});
      try{S.lm=await HandLandmarker.createFromOptions(files,opt("GPU"));}catch(_){S.lm=await HandLandmarker.createFromOptions(files,opt("CPU"));}
    }
  }catch(e){stop();return false;}
  document.body.appendChild(pip);document.body.appendChild(S.ring);
  S.video=v;S.pip=pip;S.on=true;if(window.TAY&&TAY.always)TAY.always(true);
  if(!S.raf)loop();
  return true;
}
function stop(){
  S.on=false;try{S.stream&&S.stream.getTracks().forEach(t=>t.stop());}catch(e){}
  S.stream=null;if(S.pip)S.pip.remove();if(S.ring)S.ring.remove();S.pip=S.ring=S.video=null;
  for(const g of grabs)g.hidden=true;if(window.TAY)TAY.feed([]);
}
window.TAY3D={start,stop,get on(){return S.on;},get pointing(){return S.on&&performance.now()-S.lastPoint<400;},_process:process};
})();
