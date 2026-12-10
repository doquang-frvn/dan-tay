/* ============================================================
   NHẠC NỀN SÂN CHƠI VẬN ĐỘNG
   Nhạc tự sáng tác, máy tự chơi bằng Web Audio, không cần file nhạc.
   Mỗi trò một bài; càng chơi lâu / càng giỏi nhạc càng dồn dập (level 1→3).
   Dùng trong game:
     Nhac.play(actx,"kiem" | "nhen" | "vuot")   bắt đầu / đổi bài
     Nhac.level(1..3)                           độ kịch tính
     Nhac.stop()                                dừng (lúc thua / hết giờ)
     Nhac.jingle()                              đoạn nhạc kết thúc vui
     Nhac.toggle() -> true/false                bật / tắt nhạc (máy nhớ)
   ============================================================ */
(function(){
"use strict";
const SEMI={C:0,"C#":1,D:2,"D#":3,E:4,F:5,"F#":6,G:7,"G#":8,A:9,"A#":10,B:11};
function hz(n){
  const m=/^([A-G]#?)(\d)$/.exec(n);
  return 440*Math.pow(2,(12*(+m[2]+1)+SEMI[m[1]]-69)/12);
}
/* mỗi bài: 4 ô nhịp, mỗi ô 1 hợp âm [nốt bass, 4 nốt rải]; giai điệu 32 nốt móc đơn (0 = nghỉ) */
const THEMES={
  /* Kiếm Ánh Sáng: hùng tráng, La thứ */
  kiem:{bpm:132,lead:"square",chords:[
    ["A2",["A3","C4","E4","A4"]],["F2",["F3","A3","C4","F4"]],
    ["C3",["C4","E4","G4","C5"]],["G2",["G3","B3","D4","G4"]]],
    melody:["E5",0,"E5","D5","C5",0,"A4",0,  "F5",0,"E5",0,"C5",0,"A4","C5",
            "G5",0,"E5",0,"C5",0,"D5","E5",  "D5",0,"B4",0,"G4","A4","B4","D5"]},
  /* Người Nhện: nảy tưng tưng, tinh nghịch */
  nhen:{bpm:140,lead:"triangle",chords:[
    ["D3",["D4","F4","A4","D5"]],["A#2",["A#3","D4","F4","A#4"]],
    ["F2",["F3","A3","C4","F4"]],["C3",["C4","E4","G4","C5"]]],
    melody:["D5",0,"F5",0,"A5",0,"F5","D5",  "D5",0,"A#4",0,"F4",0,"A#4","D5",
            "C5",0,"A4","C5","F5",0,"E5","C5",  "E5",0,"G5",0,"E5","D5","C5",0]},
  /* Vượt Chướng Ngại: chạy hết tốc lực */
  vuot:{bpm:138,lead:"square",chords:[
    ["E2",["E3","G3","B3","E4"]],["C3",["C4","E4","G4","C5"]],
    ["G2",["G3","B3","D4","G4"]],["D3",["D4","F#4","A4","D5"]]],
    melody:["B4",0,"E5",0,"G5","F#5","E5",0,  "G5",0,"E5",0,"C5",0,"E5","G5",
            "B5",0,"G5",0,"D5",0,"G5","B5",  "A5",0,"F#5",0,"D5","E5","F#5","A5"]}
};
const VOL=.24;
let ctx=null,out=null,theme=null,themeName="",timer=null,step=0,nextT=0,lvl=1;
let on=true,active=false,running=false,noiseBuf=null;
try{on=localStorage.getItem("nhac_on")!=="0";}catch(e){}

function noise(c){
  if(noiseBuf&&noiseBuf.sampleRate===c.sampleRate)return noiseBuf;
  const n=(c.sampleRate*.4)|0;noiseBuf=c.createBuffer(1,n,c.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  return noiseBuf;
}
function env(g,t,a,peak,dec){
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(peak,t+a);
  g.gain.exponentialRampToValueAtTime(.0001,t+a+dec);
}
/* ----- nhạc cụ ----- */
function kick(c,o,t){
  const s=c.createOscillator(),g=c.createGain();s.type="sine";
  s.frequency.setValueAtTime(150,t);s.frequency.exponentialRampToValueAtTime(42,t+.13);
  env(g,t,.002,.95,.2);s.connect(g);g.connect(o);s.start(t);s.stop(t+.25);
}
function snare(c,o,t){
  const s=c.createBufferSource();s.buffer=noise(c);
  const bp=c.createBiquadFilter();bp.type="bandpass";bp.frequency.value=1900;bp.Q.value=.8;
  const g=c.createGain();env(g,t,.002,.42,.13);s.connect(bp);bp.connect(g);g.connect(o);s.start(t);s.stop(t+.17);
  const b=c.createOscillator(),g2=c.createGain();b.type="triangle";
  b.frequency.setValueAtTime(230,t);b.frequency.exponentialRampToValueAtTime(150,t+.08);
  env(g2,t,.002,.25,.08);b.connect(g2);g2.connect(o);b.start(t);b.stop(t+.12);
}
function hat(c,o,t,v){
  const s=c.createBufferSource();s.buffer=noise(c);
  const hp=c.createBiquadFilter();hp.type="highpass";hp.frequency.value=7500;
  const g=c.createGain();env(g,t,.001,v,.035);s.connect(hp);hp.connect(g);g.connect(o);s.start(t);s.stop(t+.06);
}
function tone(c,o,t,f,type,dur,vol,cut){
  const s=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();
  s.type=type;s.frequency.value=f;lp.type="lowpass";lp.frequency.value=cut;
  env(g,t,.008,vol,dur);s.connect(lp);lp.connect(g);g.connect(o);s.start(t);s.stop(t+dur+.05);
}
/* ----- một nhịp móc kép (1/16) ----- */
function playStep(c,o,th,t,i,L){
  const b=i%16,bar=(i>>4)%4,ch=th.chords[bar],s16=60/(th.bpm*(1+(L-1)*.05))/4;
  /* trống: đều 4 phách, thêm trống lẫy cho dồn dập */
  if(b%4===0)kick(c,o,t);
  if(L>=3&&(b===14||b===7))kick(c,o,t);
  if(b===4||b===12)snare(c,o,t);
  if(L>=3&&i%64>=60)snare(c,o,t);               /* trống dồn cuối mỗi vòng */
  if(b%2===0)hat(c,o,t,b%4===2?.15:.07);else if(L>=2)hat(c,o,t,.05);
  /* bass nhún nhịp 8 */
  if(b%2===0){const r=hz(ch[0]);tone(c,o,t,b%8===4?r*2:r,"triangle",s16*1.7,.34,950);}
  /* giai điệu chính */
  if(b%2===0){const n=th.melody[(i%64)>>1];if(n)tone(c,o,t,hz(n),th.lead,s16*1.75,th.lead==="square"?.065:.11,2400);}
  /* rải hợp âm 1/16: tăng kịch tính từ mức 2 */
  if(L>=2){const a=hz(ch[1][b%4])*(L>=3?2:1);tone(c,o,t,a,"triangle",s16*.85,.055,3600);}
  return s16;
}
function tick(){
  if(!running)return;
  while(nextT<ctx.currentTime+.14){
    nextT+=playStep(ctx,out,theme,nextT,step,lvl);step++;
  }
}
function ensureOut(){
  if(out&&out.context===ctx)return;
  out=ctx.createGain();out.gain.value=VOL;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  out.connect(comp);comp.connect(ctx.destination);
}
function start(){
  if(running||!on||!active||!ctx||document.hidden)return;
  ensureOut();
  const t=ctx.currentTime;
  out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(.0001,t);
  out.gain.exponentialRampToValueAtTime(VOL,t+.4);
  running=true;step=0;nextT=t+.06;
  timer=setInterval(tick,25);tick();
}
function halt(){
  if(!running)return;
  running=false;clearInterval(timer);
  if(out&&ctx){const t=ctx.currentTime;out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value,t);out.gain.exponentialRampToValueAtTime(.0001,t+.35);}
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();else start();});

window.Nhac={
  play(ac,name){
    if(!ac)return;
    if(running&&(themeName!==name||ctx!==ac))halt();
    ctx=ac;theme=THEMES[name]||THEMES.kiem;themeName=name;active=true;lvl=1;
    start();
  },
  stop(){active=false;halt();},
  level(n){lvl=Math.max(1,Math.min(3,n|0));},
  isOn(){return on;},
  toggle(){
    on=!on;try{localStorage.setItem("nhac_on",on?"1":"0");}catch(e){}
    if(on)start();else halt();
    return on;
  },
  /* đoạn nhạc kết thúc: rộn ràng đi lên */
  jingle(){
    if(!on||!ctx)return;ensureOut();
    const t=ctx.currentTime+.05,o=out;
    o.gain.cancelScheduledValues(ctx.currentTime);o.gain.setValueAtTime(VOL,ctx.currentTime);
    ["C5","E5","G5","C6"].forEach((n,i)=>tone(ctx,o,t+i*.12,hz(n),"square",.22,.08,3000));
    tone(ctx,o,t+.5,hz("C6"),"triangle",.7,.12,4000);tone(ctx,o,t+.5,hz("G5"),"triangle",.7,.08,4000);
    kick(ctx,o,t+.5);
    setTimeout(()=>{if(!running&&out){const n=ctx.currentTime;out.gain.setValueAtTime(out.gain.value,n);out.gain.exponentialRampToValueAtTime(.0001,n+.3);}},1400);
  },
  /* dùng để xuất bản nghe thử: dựng sẵn N giây nhạc vào bộ đệm */
  async render(name,secs,levels){
    const sr=44100,c=new OfflineAudioContext(2,sr*secs,sr),th=THEMES[name];
    const o=c.createGain();o.gain.value=VOL;
    const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    o.connect(comp);comp.connect(c.destination);
    let t=.05,i=0;
    while(t<secs-.3){const L=levels(t/secs);t+=playStep(c,o,th,t,i,L);i++;}
    return c.startRendering();
  }
};
})();
