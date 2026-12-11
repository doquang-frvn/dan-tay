/* ============================================================
   CHỌN GIỌNG ĐỌC ĐÚNG NGÔN NGỮ
   Chỉ ghi lang="vi-VN" là chưa đủ: nhiều máy (Chrome trên Mac, Windows)
   vẫn dùng giọng tiếng Anh mặc định để đọc chữ tiếng Việt.
   Ở đây chọn hẳn một giọng tiếng Việt có trong máy (ví dụ "Linh").
   Máy không có giọng tiếng Việt thì KHÔNG đọc (tránh đọc kiểu Tây)
   và báo cách cài giọng một lần.
   ============================================================ */
(function(){
"use strict";
let voices=[];
function load(){try{voices=speechSynthesis.getVoices()||[];}catch(e){voices=[];}}
load();
const onchg=()=>{load();if(voices.length&&queue.length)flush();};
try{speechSynthesis.addEventListener("voiceschanged",onchg);}catch(e){try{speechSynthesis.onvoiceschanged=onchg;}catch(_){}}
function pick(lang){
  if(!voices.length)load();
  const L=lang.toLowerCase(),base=L.split("-")[0];
  const cand=voices.filter(v=>(v.lang||"").toLowerCase().replace("_","-").indexOf(base)===0);
  if(!cand.length)return null;
  /* ưu tiên đúng vùng, giọng có sẵn trên máy, giọng chất lượng cao.
     Mac/iPhone có nhiều giọng "vui" (hát, thì thầm, rô-bốt…) cũng ghi en-US: loại hẳn, nếu không trẻ nghe không ra chữ. */
  const BAD=/^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|princess|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
  const GOOD=/samantha|google|aria|jenny|guy|ava|allison|susan|karen|daniel|moira|tessa|zoe|nicky|alex|linh|hoaimy|namminh|\ban\b/i;
  const score=v=>{const l=(v.lang||"").toLowerCase().replace("_","-");let s=0;if(l===L)s+=4;if(v.localService)s+=2;
    if(/premium|enhanced|natural|neural/i.test(v.name))s+=2;if(GOOD.test(v.name))s+=3;if(v.default)s+=1;if(BAD.test(v.name))s-=20;return s;};
  return cand.sort((a,b)=>score(b)-score(a))[0];
}
let warned=false,queue=[],poll=0,polls=0,tok=0,seq=[],running=false;
function run(){
  if(running)return;const c=seq.shift();if(!c)return;running=true;
  const my=tok,u=new SpeechSynthesisUtterance(c.t);u.rate=c.rate;u.pitch=c.pitch;window.GIONG.set(u,"vi-VN");
  let done=false;
  const go=()=>{if(done)return;done=true;clearTimeout(guard);if(my!==tok)return;setTimeout(()=>{if(my!==tok)return;running=false;run();},c.p);};
  u.onend=go;u.onerror=go;
  /* phòng khi trình duyệt không báo đọc xong */
  const guard=setTimeout(go,1500+c.t.length*130/c.rate);
  try{speechSynthesis.speak(u);}catch(e){go();}
}
function stopAll(){tok++;seq.length=0;running=false;try{speechSynthesis.cancel();}catch(e){}}
/* tách câu theo dấu câu để đọc có ngắt nghỉ: phẩy nghỉ ngắn, chấm nghỉ dài.
   Chỉ tách khi sau dấu là khoảng trắng/hết câu, nên số thập phân "2,5" và "1.000" vẫn đọc liền. */
const PAUSE={",":260,";":320,":":320,".":480,"!":480,"?":480,"…":560};
function chunks(text){
  const out=[];
  const T=String(text).replace(/\s+\n/g,"\n");let last=0,m;
  const rx=/([.,!?;:…]+)(?=\s|$)|\n+/g;
  while((m=rx.exec(T))){const piece=T.slice(last,m.index+m[0].length).trim();last=m.index+m[0].length;
    const mark=m[0][0]==="\n"?".":m[0].slice(-1);if(piece.replace(/[.,!?;:…\s]/g,""))out.push({t:piece,p:PAUSE[mark]||300});}
  const rest=T.slice(last).trim();if(rest.replace(/[.,!?;:…\s]/g,""))out.push({t:rest,p:0});
  return out;
}
function flush(){const q=queue.splice(0);for(const [t,o] of q)window.GIONG.vi(t,Object.assign({},o,{cancel:false}));}
/* hộp báo nằm cuối màn hình, bấm "Đã hiểu" để tắt */
function notice(msg){
  try{
    const d=document.createElement("div");
    d.setAttribute("role","alert");
    d.style.cssText="position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;max-width:min(560px,92vw);background:#fff;color:#1a1230;border-radius:18px;padding:14px 16px;font:600 16px/1.45 'Be Vietnam Pro',system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5);display:flex;gap:12px;align-items:center";
    const t=document.createElement("div");t.textContent="🔈 "+msg;
    const b=document.createElement("button");b.textContent="Đã hiểu";b.style.cssText="flex:none;border:0;border-radius:12px;padding:10px 14px;background:#ffcf4a;color:#2a1800;font:800 16px 'Baloo 2',sans-serif;cursor:pointer;min-height:44px";
    b.onclick=()=>d.remove();d.append(t,b);document.body.appendChild(d);
  }catch(e){}
}
function guide(){
  const ua=navigator.userAgent;
  if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&"ontouchend" in document))
    return "Máy chưa có giọng đọc tiếng Việt. Vào Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt → tải giọng Linh, rồi mở lại trang.";
  if(/Macintosh/.test(ua))
    return "Máy chưa có giọng đọc tiếng Việt. Vào Cài đặt hệ thống → Trợ năng → Nội dung được đọc → Giọng hệ thống → Quản lý giọng nói → tick Tiếng Việt (Linh), rồi mở lại trang bằng Safari hoặc Chrome.";
  if(/Windows/.test(ua))
    return "Máy chưa có giọng đọc tiếng Việt. Vào Settings → Time & language → Speech → Add voices → Vietnamese, rồi mở lại trang (Microsoft Edge đọc tiếng Việt tốt nhất).";
  return "Máy chưa có giọng đọc tiếng Việt. Hãy cài giọng Tiếng Việt trong phần Chuyển văn bản thành giọng nói của máy.";
}
/* iPhone/iPad: loa chỉ chịu đọc sau khi speak() được gọi NGAY TRONG một cú chạm.
   Cú chạm đầu tiên trên trang: đọc một câu rỗng để mở khóa, từ đó về sau đọc thoải mái. */
let unlocked=false;
function unlock(){
  if(unlocked)return;unlocked=true;
  try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;u.rate=2;speechSynthesis.speak(u);}catch(e){}
}
for(const ev of ["pointerdown","touchend","click"])window.addEventListener(ev,unlock,{once:false,capture:true,passive:true});
window.GIONG={unlock,
  /* gắn giọng vào câu đọc; trả false nếu máy không có giọng của ngôn ngữ đó */
  set(u,lang){u.lang=lang;const v=pick(lang);if(v){u.voice=v;return true;}return false;},
  has(lang){return !!pick(lang);},
  ready(){if(!voices.length)load();return voices.length>0;},
  /* đọc tiếng Việt. Trình duyệt thường trả danh sách giọng CHẬM (lúc đầu rỗng),
     nên câu nào tới lúc chưa có danh sách thì xếp hàng chờ, có danh sách rồi mới đọc.
     Tuyệt đối không đọc chữ Việt bằng giọng mặc định (toàn là giọng tiếng Anh). */
  vi(text,opt){
    opt=opt||{};
    try{
      if(opt.cancel!==false){stopAll();queue.length=0;}
      if(!this.ready()){
        queue.push([text,opt]);
        /* hỏi lại danh sách giọng trong tối đa 3 giây */
        if(!poll)poll=setInterval(()=>{load();if(voices.length||(polls++>10)){clearInterval(poll);poll=0;flush();}},300);
        return true;
      }
      if(!pick("vi-VN")){
        if(!warned){warned=true;(opt.onMissing||notice)(guide());}
        return false;   /* không có giọng tiếng Việt: không đọc */
      }
      /* đọc từng đoạn, hết đoạn nghỉ đúng theo dấu câu rồi mới đọc tiếp;
         câu gọi sau (không ngắt) thì xếp hàng đọc nối tiếp */
      const parts=chunks(text);if(!parts.length)return true;
      for(const c of parts)seq.push(Object.assign(c,{rate:opt.rate||1,pitch:opt.pitch||1}));
      run();return true;
    }catch(e){return false;}
  },
  en(text,opt){
    opt=opt||{};
    try{
      const busy=speechSynthesis.speaking||speechSynthesis.pending;
      if(opt.cancel!==false)stopAll();
      const u=new SpeechSynthesisUtterance(text);u.rate=opt.rate||1;this.set(u,"en-US");
      if(busy&&opt.cancel!==false){const my=tok;setTimeout(()=>{if(my===tok)speechSynthesis.speak(u);},70);}else speechSynthesis.speak(u);
      return true;
    }catch(e){return false;}
  },
  /* dừng mọi câu đang đọc / đang chờ đọc */
  stop(){stopAll();queue.length=0;},
  guide,notice,chunks
};
})();
