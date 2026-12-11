/* ============================================================
   GIỚI HẠN GIỜ CHƠI (dùng chung mọi trò)
   - Đếm tổng thời gian CHƠI THẬT trong ngày của tất cả các trò.
   - Mỗi 10 phút: nghỉ mắt 1 phút (vươn vai, nhìn xa, uống nước).
   - Còn 2 phút: nhắc. Hết giờ (mặc định 45 phút/ngày): khóa,
     bố mẹ giải một phép tính khó để mở thêm 10 phút.
   - Không ngắt giữa chừng: đợi bé chơi xong ván/đoạn đang chơi
     (tối đa 90 giây) rồi mới hiện màn nghỉ / màn hết giờ.
   Dùng trong trò:
     GioiHan.init({isPlaying:()=>bool, pause:()=>{}, resume:()=>{}})
   Trang sân chơi: GioiHan.status() / GioiHan.settings(el)
   ============================================================ */
(function(){
"use strict";
const CFG_KEY="gh_cfg",DAY_KEY="gh_day";
const DEF={limit:45,breakEvery:10,breakLen:60};
function today(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function cfg(){try{return Object.assign({},DEF,JSON.parse(localStorage.getItem(CFG_KEY)||"{}"));}catch(e){return Object.assign({},DEF);}}
/* đổi mặc định 30 → 45 phút: máy đã lưu 30 thì nâng lên 45 một lần */
try{if(!localStorage.getItem("gh_v45")){const c=JSON.parse(localStorage.getItem(CFG_KEY)||"null");if(c&&c.limit===30){c.limit=45;localStorage.setItem(CFG_KEY,JSON.stringify(c));}localStorage.setItem("gh_v45","1");}}catch(e){}
function setCfg(c){try{localStorage.setItem(CFG_KEY,JSON.stringify(c));}catch(e){}}
function day(){
  let d;try{d=JSON.parse(localStorage.getItem(DAY_KEY)||"null");}catch(e){d=null;}
  if(!d||d.date!==today())d={date:today(),used:0,sinceBreak:0,extra:0,warned:false};
  return d;
}
function saveDay(d){try{localStorage.setItem(DAY_KEY,JSON.stringify(d));}catch(e){}}
function allowed(c,d){return c.limit>0?c.limit*60+d.extra*60:Infinity;}

/* ---------- giao diện ---------- */
const CSS=`
.gh-cover{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(8,6,22,.94);backdrop-filter:blur(8px);font-family:"Be Vietnam Pro",system-ui,sans-serif;color:#fff8ee;overflow:auto}
.gh-card{background:linear-gradient(165deg,#2b1f58,#151032);border:1px solid rgba(255,255,255,.16);border-radius:28px;padding:26px 24px;max-width:560px;width:100%;text-align:center;display:flex;flex-direction:column;gap:12px;margin:auto}
.gh-card h2{font-family:"Baloo 2",system-ui,sans-serif;font-weight:800;font-size:clamp(28px,5vw,40px);margin:0;line-height:1.1;color:#ffcf4a}
.gh-card p{margin:0;font-size:18px;color:#d9d0f0}
.gh-big{font-size:84px;line-height:1}
.gh-tip{font-family:"Baloo 2",system-ui,sans-serif;font-weight:800;font-size:clamp(24px,4.4vw,34px);color:#fff;min-height:1.3em}
.gh-ring{width:150px;height:150px;margin:6px auto}
.gh-btn{font:inherit;font-family:"Baloo 2",system-ui,sans-serif;font-weight:800;font-size:18px;min-height:52px;border-radius:16px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;padding:10px 16px;cursor:pointer}
.gh-btn.main{background:#ffcf4a;color:#2a1800;border-color:transparent}
.gh-link{background:none;border:0;color:#b9aed6;text-decoration:underline;font-size:15px;cursor:pointer;min-height:40px}
.gh-math{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;font-family:"Baloo 2",system-ui,sans-serif;font-weight:800;font-size:28px}
.gh-math input{width:120px;font:inherit;font-size:26px;text-align:center;border-radius:12px;border:2px solid #ffcf4a;background:#fff;color:#1a1230;padding:6px}
.gh-err{color:#ff9aa8;font-weight:700;min-height:1.4em}
.gh-toast{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99998;background:#fff;color:#1a1230;border-radius:16px;padding:10px 18px;font:700 17px "Be Vietnam Pro",system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4);max-width:92vw;text-align:center}
`;
function injectCss(){if(document.getElementById("gh-css"))return;const st=document.createElement("style");st.id="gh-css";st.textContent=CSS;document.head.appendChild(st);}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function speak(t){try{if(window.GIONG)GIONG.vi(t,{rate:1});}catch(e){}}
function toast(t,ms){injectCss();const d=el("div","gh-toast",t);document.body.appendChild(d);setTimeout(()=>d.remove(),ms||4000);}

/* phép tính cho bố mẹ: hai chữ số nhân một chữ số (bé lớp 1–3 chưa tự làm được) */
function parentGate(card,onOk,label){
  const wrap=el("div");wrap.style.cssText="display:flex;flex-direction:column;gap:10px";
  const p=el("p",null,label||"Bố mẹ giải phép tính để mở khóa:");
  const m=el("div","gh-math"),q=el("span"),inp=document.createElement("input");
  inp.type="text";inp.inputMode="numeric";inp.autocomplete="off";inp.setAttribute("aria-label","Kết quả");
  const ok=el("button","gh-btn main","Mở");const err=el("div","gh-err");
  let a,b;const next=()=>{a=23+Math.floor(Math.random()*67);b=6+Math.floor(Math.random()*4);q.textContent=a+" × "+b+" =";inp.value="";};
  next();m.append(q,inp,ok);wrap.append(p,m,err);card.appendChild(wrap);
  let wrong=0;
  const check=()=>{if(parseInt(inp.value,10)===a*b){onOk();}else{wrong++;err.textContent="Chưa đúng, thử phép tính khác nhé.";next();if(wrong>=3)inp.blur();}};
  ok.onclick=check;inp.addEventListener("keydown",e=>{if(e.key==="Enter")check();});
  setTimeout(()=>{try{inp.focus();}catch(e){}},100);
  return wrap;
}

/* ---------- màn nghỉ mắt ---------- */
const TIPS=["🙆 Vươn vai thật cao nào!","👀 Nhìn ra cửa sổ, nhìn thật xa","😌 Nhắm mắt lại, đếm chậm đến 10","💧 Uống một ngụm nước","🦒 Xoay cổ nhẹ nhàng sang hai bên","🤸 Nhảy tại chỗ 5 cái!","👐 Xoa hai bàn tay cho ấm rồi áp lên mắt"];
let overlay=null;
function showBreak(c,done){
  injectCss();
  const cov=el("div","gh-cover"),card=el("div","gh-card");cov.setAttribute("role","dialog");cov.setAttribute("aria-label","Nghỉ mắt");
  card.append(el("div","gh-big","⏸️"),el("h2",null,"Nghỉ mắt 1 phút nhé!"));
  const tip=el("div","gh-tip",TIPS[0]);card.appendChild(tip);
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("class","gh-ring");
  const bg=document.createElementNS(ns,"circle"),fg=document.createElementNS(ns,"circle"),tx=document.createElementNS(ns,"text");
  for(const [n,col] of [[bg,"rgba(255,255,255,.15)"],[fg,"#2fd6a3"]]){n.setAttribute("cx",50);n.setAttribute("cy",50);n.setAttribute("r",44);n.setAttribute("fill","none");n.setAttribute("stroke",col);n.setAttribute("stroke-width",9);}
  fg.setAttribute("stroke-linecap","round");fg.setAttribute("transform","rotate(-90 50 50)");fg.setAttribute("stroke-dasharray",String(2*Math.PI*44));
  tx.setAttribute("x",50);tx.setAttribute("y",58);tx.setAttribute("text-anchor","middle");tx.setAttribute("fill","#fff");tx.setAttribute("font-size","26");tx.setAttribute("font-weight","800");
  svg.append(bg,fg,tx);card.appendChild(svg);
  card.appendChild(el("p",null,"Hết giờ nghỉ thì chơi tiếp được ngay."));
  const skip=el("button","gh-link","Bố mẹ cho bỏ qua");card.appendChild(skip);
  cov.appendChild(card);document.body.appendChild(cov);overlay=cov;
  speak("Nghỉ mắt một phút nhé! "+TIPS[0].replace(/^\S+\s/,""));
  const total=c.breakLen,t0=Date.now();let ti=0;
  const close=()=>{clearInterval(iv);cov.remove();overlay=null;done();};
  const iv=setInterval(()=>{
    const left=Math.max(0,total-(Date.now()-t0)/1000);
    tx.textContent=Math.ceil(left);fg.setAttribute("stroke-dashoffset",String(2*Math.PI*44*(1-left/total)));
    const k=Math.floor((total-left)/12)%TIPS.length;if(k!==ti){ti=k;tip.textContent=TIPS[k];speak(TIPS[k].replace(/^\S+\s/,""));}
    if(left<=0){speak("Giỏi lắm! Chơi tiếp nào!");close();}
  },250);
  skip.onclick=()=>{skip.remove();parentGate(card,close,"Bố mẹ giải phép tính để bỏ qua giờ nghỉ:");};
}

/* ---------- màn hết giờ ---------- */
function showLock(c,d,onUnlock){
  injectCss();
  const cov=el("div","gh-cover"),card=el("div","gh-card");cov.setAttribute("role","dialog");cov.setAttribute("aria-label","Hết giờ chơi");
  card.append(el("div","gh-big","🌙"),el("h2",null,"Hôm nay chơi đủ "+(c.limit+d.extra)+" phút rồi!"),
    el("p",null,"Mắt cần được nghỉ ngơi. Bé đi uống nước, chơi đồ chơi khác hoặc ra ngoài vận động nhé. Mai mình chơi tiếp!"));
  const b=el("button","gh-btn main","👨‍👩‍👧 Bố mẹ mở thêm 10 phút");card.appendChild(b);
  const home=el("a","gh-link","⟵ Về sân chơi");home.href="./";card.appendChild(home);
  cov.appendChild(card);document.body.appendChild(cov);overlay=cov;
  speak("Hôm nay bé chơi đủ rồi! Nghỉ mắt, đi uống nước nào. Mai mình chơi tiếp nhé!");
  b.onclick=()=>{b.remove();parentGate(card,()=>{const dd=day();dd.extra+=10;dd.warned=false;saveDay(dd);cov.remove();overlay=null;onUnlock();toast("Đã mở thêm 10 phút chơi.");});};
}

/* ---------- đếm giờ trong trò ---------- */
let H=null,pendingBreak=0,pendingLock=0,pausedByUs=false;
/* mỗi giây đọc – cộng – ghi lại ngay, nên mở nhiều trò/nhiều tab cũng không ghi đè lẫn nhau */
function tick(){
  if(!H||overlay)return;
  const c=cfg(),d=day();
  const playing=document.visibilityState==="visible"&&!!H.isPlaying();
  const now=Date.now();
  if(playing){d.used++;d.sinceBreak++;}
  /* sắp hết giờ */
  const left=allowed(c,d)-d.used;
  if(c.limit>0&&left<=120&&left>0&&!d.warned){d.warned=true;toast("⏰ Còn 2 phút chơi nữa thôi nhé!",5000);speak("Còn hai phút chơi nữa thôi nhé!");}
  /* hết giờ: đợi hết ván (tối đa 90 giây) */
  if(c.limit>0&&left<=0){
    if(!pendingLock)pendingLock=now;
    if(!playing||now-pendingLock>90000){pendingLock=0;saveDay(d);doPause();showLock(c,d,doResume);return;}
  }else if(c.breakEvery>0&&d.sinceBreak>=c.breakEvery*60){
    if(!pendingBreak)pendingBreak=now;
    if(!playing||now-pendingBreak>90000){pendingBreak=0;d.sinceBreak=0;saveDay(d);doPause();showBreak(c,doResume);}
  }
  if(playing||d.warned)saveDay(d);
}
/* luôn gọi pause/resume của trò (trò tự bỏ qua nếu không có gì để dừng) */
function doPause(){if(H&&H.pause){try{H.pause();pausedByUs=true;}catch(e){}}}
function doResume(){if(pausedByUs&&H&&H.resume){try{H.resume();}catch(e){}}pausedByUs=false;}

window.GioiHan={
  init(hooks){
    H=hooks||{isPlaying:()=>true};
    const c=cfg(),d=day();
    /* vào trò khi đã hết giờ: khóa ngay */
    const go=()=>{if(c.limit>0&&allowed(c,d)-d.used<=0)showLock(c,d,()=>{});};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
    setInterval(tick,1000);
  },
  /* cho trang sân chơi */
  status(){const c=cfg(),d=day();return {limit:c.limit,used:Math.floor(d.used/60),left:c.limit>0?Math.max(0,Math.ceil((allowed(c,d)-d.used)/60)):null,breakEvery:c.breakEvery};},
  config:cfg,
  /* đang chơi một ván (để tắt bấm nút bằng tay cho khỏi bấm nhầm) */
  playing(){try{return !!(H&&H.isPlaying());}catch(e){return false;}},
  setConfig(c){setCfg(Object.assign(cfg(),c));},
  resetToday(){saveDay({date:today(),used:0,sinceBreak:0,extra:0,warned:false});},
  gate(container,onOk,label){injectCss();return parentGate(container,onOk,label);},
  toast
};
})();
