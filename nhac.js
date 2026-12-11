/* ============================================================
   NHẠC NỀN + TIẾNG HÒ REO — SÂN CHƠI VẬN ĐỘNG
   Nhạc tự sáng tác, máy tự chơi bằng Web Audio, không cần file nhạc.
   Mỗi trò một bài; càng chơi lâu / càng giỏi nhạc càng dồn dập (level 1→3).
   Dùng trong game:
     Nhac.play(actx,"kiem" | "nhen" | "vuot")   bắt đầu / đổi bài
     Nhac.level(1..3)                           độ kịch tính
     Nhac.key(n)                                lên tông n nửa cung (qua chặng mới)
     Nhac.stop()                                dừng (lúc thua / hết giờ)
     Nhac.jingle()                              đoạn nhạc kết thúc vui
     Nhac.toggle() -> true/false                bật / tắt nhạc (máy nhớ)
   Hiệu ứng (luôn kêu, kể cả khi tắt nhạc nền):
     Nhac.cheer(actx,1|2|3)   hò reo: 1 = "yeah!" nhỏ, 2 = cả sân vỗ tay, 3 = tung hô lớn
     Nhac.fanfare(actx)       kèn chiến thắng (nhận huy chương)
     Nhac.boing(actx)         tiếng lò xo khi bật nhảy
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
  /* Vượt Chướng Ngại: Đô trưởng, nhảy tưng bừng như hội thao —
     vỗ tay phách 2-4, bass "bùm-chát", chuông leng keng từ mức 2 */
  vuot:{bpm:150,lead:"triangle",clap:true,bounce:true,bell:true,chords:[
    ["C3",["C4","E4","G4","C5"]],["G2",["G3","B3","D4","G4"]],
    ["A2",["A3","C4","E4","A4"]],["F2",["F3","A3","C4","F4"]]],
    melody:["C5",0,"E5","G5","C6",0,"G5",0,  "B5",0,"G5","D5","G5",0,"B4","D5",
            "C6",0,"A5","E5","A5",0,"C6","B5",  "A5","G5","F5","E5","D5",0,"G5",0],
    bells:["G6","D6","E6","C6"]},
  /* Thám Tử Số: rón rén bí ẩn mà vui, nhẹ nhàng để bé tập trung làm toán */
  thamtu:{bpm:108,lead:"triangle",soft:true,chords:[
    ["A2",["A3","C4","E4","A4"]],["D3",["D4","F4","A4","D5"]],
    ["E2",["E3","G#3","B3","E4"]],["A2",["A3","C4","E4","A4"]]],
    melody:["E5",0,"C5",0,"A4",0,"B4","C5",  "D5",0,"F5",0,"A5",0,"G5","F5",
            "E5",0,"G#4",0,"B4",0,"D5","C5",  "B4",0,"A4",0,"E4",0,0,0]}
};
const VOL=.24;
let ctx=null,out=null,theme=null,themeName="",timer=null,step=0,nextT=0,lvl=1,shift=1,vol=VOL;
let on=true,active=false,running=false,noiseBuf=null,noiseLong=null;
try{on=localStorage.getItem("nhac_on")!=="0";}catch(e){}

function noise(c){
  if(noiseBuf&&noiseBuf.sampleRate===c.sampleRate)return noiseBuf;
  const n=(c.sampleRate*.4)|0;noiseBuf=c.createBuffer(1,n,c.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  return noiseBuf;
}
/* tiếng ồn dài, có "nhịp thở" như đám đông nhiều người */
function crowdNoise(c){
  if(noiseLong&&noiseLong.sampleRate===c.sampleRate)return noiseLong;
  const n=(c.sampleRate*2)|0;noiseLong=c.createBuffer(2,n,c.sampleRate);
  for(let ch=0;ch<2;ch++){
    const d=noiseLong.getChannelData(ch);let b=0;
    for(let i=0;i<n;i++){b=b*.6+(Math.random()*2-1)*.4;d[i]=b*(.75+.25*Math.sin(i/c.sampleRate*(9+ch*3.7)*6.283));}
  }
  return noiseLong;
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
/* vỗ tay: 3 tiếng tách sát nhau rồi tắt nhanh, nghe như nhiều bàn tay */
function clap(c,o,t,v){
  const s=c.createBufferSource();s.buffer=noise(c);
  const bp=c.createBiquadFilter();bp.type="bandpass";bp.frequency.value=1150+Math.random()*300;bp.Q.value=1.1;
  const g=c.createGain();
  g.gain.setValueAtTime(.0001,t);
  for(let k=0;k<3;k++){const tk=t+k*.011;g.gain.setValueAtTime(v,tk);g.gain.exponentialRampToValueAtTime(v*.2,tk+.009);}
  g.gain.setValueAtTime(v*.8,t+.034);g.gain.exponentialRampToValueAtTime(.0001,t+.13);
  s.connect(bp);bp.connect(g);g.connect(o);s.start(t,Math.random()*.2);s.stop(t+.15);
}
function tone(c,o,t,f,type,dur,vol,cut){
  const s=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();
  s.type=type;s.frequency.value=f;lp.type="lowpass";lp.frequency.value=cut;
  env(g,t,.008,vol,dur);s.connect(lp);lp.connect(g);g.connect(o);s.start(t);s.stop(t+dur+.05);
}
/* chuông leng keng: sóng sin + bồi âm, tắt dần */
function bell(c,o,t,f,vol){
  for(const [m,v] of [[1,1],[2.76,.35],[5.4,.12]]){
    const s=c.createOscillator(),g=c.createGain();s.type="sine";s.frequency.value=f*m;
    env(g,t,.003,vol*v,.5/m+.12);s.connect(g);g.connect(o);s.start(t);s.stop(t+.7);
  }
}
/* ----- một nhịp móc kép (1/16) ----- */
function playStep(c,o,th,t,i,L){
  const b=i%16,bar=(i>>4)%4,ch=th.chords[bar],s16=60/(th.bpm*(1+(L-1)*.05))/4,K=shift;
  if(th.soft){
    /* bài nhẹ: trống thưa, bass nhón chân, giai điệu ngắt quãng */
    if(b===0||b===10)kick(c,o,t);
    if(b%4===2)hat(c,o,t,.05);
    if(b%4===0)tone(c,o,t,hz(ch[0])*K,"triangle",s16*1.2,.3,700);
    if(b%2===0){const n=th.melody[(i%64)>>1];if(n)tone(c,o,t,hz(n)*K,"triangle",s16*1.1,.09,2200);}
    if(L>=2&&b%4===3)tone(c,o,t,hz(ch[1][(b>>2)%4])*K,"sine",s16*.8,.04,3000);
    return s16;
  }
  /* trống: đều 4 phách, thêm trống lẫy cho dồn dập */
  if(b%4===0)kick(c,o,t);
  if(L>=3&&(b===14||b===7))kick(c,o,t);
  if(b===4||b===12){snare(c,o,t);if(th.clap)clap(c,o,t+.004,.5);}
  if(th.clap&&L>=2&&b===15)clap(c,o,t,.32);                 /* vỗ tay đảo phách */
  if(L>=3&&i%64>=60)snare(c,o,t);                           /* trống dồn cuối mỗi vòng */
  if(b%2===0)hat(c,o,t,b%4===2?.15:.07);else if(L>=2)hat(c,o,t,.05);
  /* bass */
  const r=hz(ch[0])*K;
  if(th.bounce){
    if(b%4===0)tone(c,o,t,r,"triangle",s16*1.6,.38,900);           /* bùm */
    else if(b%4===2)tone(c,o,t,r*2,"square",s16*.9,.07,1400);       /* chát */
  }else if(b%2===0)tone(c,o,t,b%8===4?r*2:r,"triangle",s16*1.7,.34,950);
  /* giai điệu chính */
  if(b%2===0){const n=th.melody[(i%64)>>1];if(n)tone(c,o,t,hz(n)*K,th.lead,s16*(th.bounce?1.3:1.75),th.lead==="square"?.065:.12,2600);}
  /* rải hợp âm 1/16: tăng kịch tính từ mức 2 */
  if(L>=2){const a=hz(ch[1][b%4])*K*(L>=3?2:1);tone(c,o,t,a,"triangle",s16*.85,.05,3600);}
  /* chuông vui tai mỗi đầu ô nhịp từ mức 2 */
  if(th.bell&&L>=2&&(b===0||b===10))bell(c,o,t,hz(th.bells[bar])*K,.045);
  return s16;
}
let beats=[];
function tick(){
  if(!running)return;
  while(nextT<ctx.currentTime+.14){
    if(step%4===0){beats.push([nextT,step%16===0]);if(beats.length>8)beats.shift();}
    nextT+=playStep(ctx,out,theme,nextT,step,lvl);step++;
  }
}
function ensureOut(){
  if(out&&out.context===ctx)return;
  out=ctx.createGain();out.gain.value=vol;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  out.connect(comp);comp.connect(ctx.destination);
}
function start(){
  if(running||!on||!active||!ctx||document.hidden)return;
  ensureOut();
  const t=ctx.currentTime;
  out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(.0001,t);
  out.gain.exponentialRampToValueAtTime(vol,t+.4);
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

/* ============ HIỆU ỨNG HÒ REO ============ */
let fxOut=null;
function fxNode(c){
  if(fxOut&&fxOut.context===c)return fxOut;
  const g=c.createGain();g.gain.value=.55;
  const comp=c.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=5;
  g.connect(comp);comp.connect(c.destination);
  if(!(c instanceof (window.OfflineAudioContext||function(){})))fxOut=g;
  return g;
}
/* tiếng đám đông "ồ…ồ…" dâng lên rồi lắng xuống */
function crowd(c,o,t,dur,vol){
  const s=c.createBufferSource();s.buffer=crowdNoise(c);s.loop=true;
  const bp=c.createBiquadFilter();bp.type="bandpass";bp.Q.value=.8;
  bp.frequency.setValueAtTime(650,t);bp.frequency.linearRampToValueAtTime(1350,t+dur*.35);bp.frequency.linearRampToValueAtTime(900,t+dur);
  const pk=c.createBiquadFilter();pk.type="peaking";pk.frequency.value=2700;pk.gain.value=7;pk.Q.value=1;
  const g=c.createGain();
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.2,dur*.2));
  g.gain.setValueAtTime(vol,t+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(bp);bp.connect(pk);pk.connect(g);g.connect(o);s.start(t,Math.random());s.stop(t+dur+.05);
  /* vài giọng "wooo" lượn lên */
  const nv=dur>1?5:3;
  for(let k=0;k<nv;k++){
    const f0=230+Math.random()*230,tk=t+Math.random()*.15,d=dur*(.55+Math.random()*.35);
    const v=c.createOscillator(),vf=c.createBiquadFilter(),lp=c.createBiquadFilter(),vg=c.createGain();
    v.type="sawtooth";
    v.frequency.setValueAtTime(f0,tk);v.frequency.exponentialRampToValueAtTime(f0*1.5,tk+d*.35);v.frequency.exponentialRampToValueAtTime(f0*1.15,tk+d);
    const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=5+Math.random()*2;lg.gain.value=f0*.025;
    lfo.connect(lg);lg.connect(v.frequency);
    vf.type="bandpass";vf.frequency.value=850+Math.random()*300;vf.Q.value=1.6;lp.type="lowpass";lp.frequency.value=2200;
    vg.gain.setValueAtTime(.0001,tk);vg.gain.exponentialRampToValueAtTime(vol*.22,tk+.12);vg.gain.exponentialRampToValueAtTime(.0001,tk+d);
    v.connect(vf);vf.connect(lp);lp.connect(vg);vg.connect(o);
    v.start(tk);v.stop(tk+d+.05);lfo.start(tk);lfo.stop(tk+d+.05);
  }
}
function claps(c,o,t,n,span,vol){
  for(let k=0;k<n;k++){const tk=t+Math.random()*span;clap(c,o,tk,vol*(1-k/n*.5)*(.6+Math.random()*.4));}
}
/* tiếng huýt sáo cổ vũ */
function whistle(c,o,t,vol){
  const s=c.createOscillator(),g=c.createGain();s.type="sine";
  s.frequency.setValueAtTime(1800,t);s.frequency.exponentialRampToValueAtTime(2700,t+.14);
  s.frequency.exponentialRampToValueAtTime(2300,t+.3);s.frequency.exponentialRampToValueAtTime(2900,t+.42);
  const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=8;lg.gain.value=40;lfo.connect(lg);lg.connect(s.frequency);
  env(g,t,.02,vol,.45);s.connect(g);g.connect(o);s.start(t);s.stop(t+.5);lfo.start(t);lfo.stop(t+.5);
}
/* "yeah!": 2 tiếng chíp vút lên */
function yay(c,o,t,vol){
  [[620,1240],[830,1660]].forEach(([a,b],k)=>{
    const s=c.createOscillator(),g=c.createGain();s.type="triangle";
    s.frequency.setValueAtTime(a,t+k*.07);s.frequency.exponentialRampToValueAtTime(b,t+k*.07+.12);
    env(g,t+k*.07,.005,vol,.16);s.connect(g);g.connect(o);s.start(t+k*.07);s.stop(t+k*.07+.2);
  });
}
/* kèn đồng */
function brass(c,o,t,f,dur,vol){
  const g=c.createGain(),lp=c.createBiquadFilter();lp.type="lowpass";lp.Q.value=2;
  lp.frequency.setValueAtTime(700,t);lp.frequency.exponentialRampToValueAtTime(3200,t+.06);lp.frequency.exponentialRampToValueAtTime(1600,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.03);
  g.gain.setValueAtTime(vol*.8,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.08);
  for(const [type,det] of [["sawtooth",0],["sawtooth",6],["square",-4]]){
    const s=c.createOscillator();s.type=type;s.frequency.value=f;s.detune.value=det;
    s.connect(lp);s.start(t);s.stop(t+dur+.1);
  }
  lp.connect(g);g.connect(o);
}
function cymbal(c,o,t,vol){
  const s=c.createBufferSource();s.buffer=crowdNoise(c);
  const hp=c.createBiquadFilter();hp.type="highpass";hp.frequency.value=5000;
  const g=c.createGain();env(g,t,.003,vol,1.3);s.connect(hp);hp.connect(g);g.connect(o);s.start(t);s.stop(t+1.4);
}
function fxCheer(c,o,t,size){
  if(size<=1){
    yay(c,o,t,.22);claps(c,o,t+.05,6,.45,.35);crowd(c,o,t,.8,.1);
  }else if(size===2){
    yay(c,o,t,.2);crowd(c,o,t,1.5,.2);claps(c,o,t+.05,16,1.2,.38);whistle(c,o,t+.2,.09);
  }else{
    crowd(c,o,t,2.8,.28);claps(c,o,t+.1,34,2.3,.4);
    whistle(c,o,t+.25,.1);whistle(c,o,t+.9,.08);yay(c,o,t+.05,.2);
  }
}
function fxFanfare(c,o,t){
  for(let k=0;k<6;k++)snare(c,o,t+k*.045);
  const N=[["G4",.0,.12],["C5",.14,.12],["E5",.28,.12],["G5",.42,.42]];
  for(const [n,d,l] of N)brass(c,o,t+.3+d,hz(n),l,.09);
  for(const n of ["C5","E5","G5","C6"])brass(c,o,t+1.0,hz(n),.95,.07);
  kick(c,o,t+1.0);cymbal(c,o,t+1.0,.18);
}
function fxBoing(c,o,t){
  const s=c.createOscillator(),g=c.createGain();s.type="sine";
  s.frequency.setValueAtTime(170,t);s.frequency.exponentialRampToValueAtTime(760,t+.11);s.frequency.exponentialRampToValueAtTime(520,t+.24);
  const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=22;lg.gain.value=35;lfo.connect(lg);lg.connect(s.frequency);
  env(g,t,.005,.34,.26);s.connect(g);g.connect(o);s.start(t);s.stop(t+.3);lfo.start(t);lfo.stop(t+.3);
}
function fx(ac,fn){
  if(!ac)return;if(ac.state==="suspended")ac.resume();
  try{fn(ac,fxNode(ac),ac.currentTime+.02);}catch(e){}
}

window.Nhac={
  play(ac,name,v){
    if(!ac)return;
    if(running&&(themeName!==name||ctx!==ac))halt();
    ctx=ac;theme=THEMES[name]||THEMES.kiem;themeName=name;active=true;lvl=1;shift=1;vol=VOL*(v||1);
    start();
  },
  stop(){active=false;halt();},
  level(n){lvl=Math.max(1,Math.min(3,n|0));},
  key(n){shift=Math.pow(2,((n|0)%5)/12);},
  isOn(){return on;},
  toggle(){
    on=!on;try{localStorage.setItem("nhac_on",on?"1":"0");}catch(e){}
    if(on)start();else halt();
    return on;
  },
  cheer(ac,size){fx(ac,(c,o,t)=>fxCheer(c,o,t,size|0||1));},
  fanfare(ac){fx(ac,fxFanfare);},
  boing(ac){fx(ac,fxBoing);},
  /* nhịp đang phát: phase 0→1 từ phách gần nhất (để màn hình nhún theo nhạc) */
  beat(){
    if(!running||!ctx)return null;
    const now=ctx.currentTime;let b=null;
    for(const x of beats)if(x[0]<=now)b=x;
    if(!b)return null;
    const len=60/(theme.bpm*(1+(lvl-1)*.05));
    return {phase:Math.min(1,(now-b[0])/len),strong:b[1]};
  },
  /* đoạn nhạc kết thúc: rộn ràng đi lên */
  jingle(){
    if(!on||!ctx)return;ensureOut();
    const t=ctx.currentTime+.05,o=out;
    o.gain.cancelScheduledValues(ctx.currentTime);o.gain.setValueAtTime(vol,ctx.currentTime);
    ["C5","E5","G5","C6"].forEach((n,i)=>tone(ctx,o,t+i*.12,hz(n),"square",.22,.08,3000));
    tone(ctx,o,t+.5,hz("C6"),"triangle",.7,.12,4000);tone(ctx,o,t+.5,hz("G5"),"triangle",.7,.08,4000);
    kick(ctx,o,t+.5);
    setTimeout(()=>{if(!running&&out){const n=ctx.currentTime;out.gain.setValueAtTime(out.gain.value,n);out.gain.exponentialRampToValueAtTime(.0001,n+.3);}},1400);
  },
  /* dùng để xuất bản nghe thử: dựng sẵn N giây nhạc vào bộ đệm.
     extra(c,o,fx) cho phép chèn thêm hò reo / kèn vào bản nghe thử */
  async render(name,secs,levels,extra){
    const sr=44100,c=new OfflineAudioContext(2,sr*secs,sr),th=THEMES[name];
    const o=c.createGain();o.gain.value=VOL;
    const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
    o.connect(comp);comp.connect(c.destination);
    let t=.05,i=0;
    while(t<secs-.3){const L=levels(t/secs);t+=playStep(c,o,th,t,i,L);i++;}
    if(extra){const f=c.createGain();f.gain.value=.55;f.connect(c.destination);
      extra(c,f,{cheer:(tt,s)=>fxCheer(c,f,tt,s),fanfare:tt=>fxFanfare(c,f,tt),boing:tt=>fxBoing(c,f,tt)});}
    return c.startRendering();
  }
};
})();
