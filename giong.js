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
  /* ưu tiên đúng vùng, giọng có sẵn trên máy, giọng chất lượng cao */
  const score=v=>{const l=(v.lang||"").toLowerCase().replace("_","-");let s=0;if(l===L)s+=4;if(v.localService)s+=2;
    if(/premium|enhanced|natural|neural|google|linh|an\b|hoaimy|namminh/i.test(v.name))s+=1;return s;};
  return cand.sort((a,b)=>score(b)-score(a))[0];
}
let warned=false,queue=[],poll=0,polls=0;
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
window.GIONG={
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
      if(opt.cancel!==false){speechSynthesis.cancel();queue.length=0;}
      if(!this.ready()){
        queue.push([text,opt]);
        /* hỏi lại danh sách giọng trong tối đa 3 giây */
        if(!poll)poll=setInterval(()=>{load();if(voices.length||(polls++>10)){clearInterval(poll);poll=0;flush();}},300);
        return true;
      }
      const u=new SpeechSynthesisUtterance(text);u.rate=opt.rate||1;u.pitch=opt.pitch||1;
      if(!this.set(u,"vi-VN")){
        if(!warned){warned=true;(opt.onMissing||notice)(guide());}
        return false;   /* không có giọng tiếng Việt: không đọc */
      }
      speechSynthesis.speak(u);return true;
    }catch(e){return false;}
  },
  en(text,opt){
    opt=opt||{};
    try{if(opt.cancel!==false)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=opt.rate||1;this.set(u,"en-US");speechSynthesis.speak(u);return true;}catch(e){return false;}
  },
  guide,notice
};
})();
