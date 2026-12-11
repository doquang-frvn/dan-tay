/* ============================================================
   CẢNH 3D CHO CÁC TRÒ CÓ CAMERA
   Mỗi cảnh có 2 lớp:
     lớp SAU  (canh_<tên>_sau.png)   toàn cảnh, phủ mờ ~45% lên camera
     lớp TRƯỚC(canh_<tên>_truoc.png) đồ vật ở gần, chỉ ở mép màn hình, nhòe mạnh
   Bé di chuyển đầu → lớp trước trượt nhiều, lớp sau trượt ít → có chiều sâu.
   Chưa có ảnh thì dùng hình vẽ sẵn bên dưới. Ảnh vẽ nét RÕ: game tự làm nhòe.
   Dùng:
     Canh.back(ctx,W,H,"tt_so",{alpha:.45,view:{x,y},sharp:false})
     Canh.front(ctx,W,H,"tt_so",{alpha:1,sharp:false})
     view: vị trí đầu bé, -1 (trái/trên) → 1 (phải/dưới)
   ============================================================ */
(function(){
"use strict";
const IMG={},LOW={};let lowN=0;
function load(k){
  for(const t in TINT)if(k.indexOf(t+"_")===0)k=TINT[t][0]+k.slice(t.length);
  if(k in IMG)return;IMG[k]=null;
  const im=new Image();im.onload=()=>{IMG[k]=im;for(const c in LOW)if(c.indexOf(k+"|")===0)delete LOW[c];if(typeof CORN!=="undefined")for(const c in CORN)delete CORN[c];};im.src="canh_"+k+".png";
}
/* ---------- tiện ích vẽ ---------- */
function rnd(seed){let a=seed>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function lin(x,y0,y1,cols){const g=x.createLinearGradient(0,y0,0,y1);cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g;}
function fill(x,col,w,h){x.fillStyle=col;x.fillRect(0,0,w,h);}
function glow(x,cx,cy,r,col){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,col);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);}
function poly(x,col,pts){x.fillStyle=col;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();}
function rr(x,col,a,b,c,d,r){x.fillStyle=col;x.beginPath();if(x.roundRect)x.roundRect(a,b,c,d,r);else x.rect(a,b,c,d);x.fill();}
function circ(x,col,cx,cy,r){x.fillStyle=col;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();}
/* đốm sáng xóa phông ở mép khung (lớp trước) */
function bokeh(x,w,h,cols,n,seed){
  const R=rnd(seed);
  for(let i=0;i<n;i++){
    let px,py;const e=R();
    if(e<.35){px=R()*w*.2;py=R()*h;}else if(e<.7){px=w-R()*w*.2;py=R()*h;}else if(e<.85){px=R()*w;py=R()*h*.16;}else{px=R()*w;py=h-R()*h*.14;}
    const r=(.02+R()*.05)*Math.min(w,h)*2.2,c=cols[i%cols.length];
    const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,c);g.addColorStop(.7,c.replace(/[\d.]+\)$/,"0.25)"));g.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill();
  }
}
function stars(x,w,h,n,seed,maxY){const R=rnd(seed);x.fillStyle="#fff";for(let i=0;i<n;i++){x.globalAlpha=.3+R()*.7;x.fillRect(R()*w,R()*h*(maxY||.5),1+R()*1.2,1+R()*1.2);}x.globalAlpha=1;}
function houses(x,w,h,yb,col,win,seed){
  const R=rnd(seed);let px=-10;
  while(px<w){const bw=w*(.06+R()*.08),bh=h*(.12+R()*.2);poly(x,col,[[px,yb],[px,yb-bh],[px+bw/2,yb-bh-bw*.35],[px+bw,yb-bh],[px+bw,yb]]);
    if(win){x.fillStyle=win;for(let k=0;k<4;k++)if(R()<.6)x.fillRect(px+bw*(.18+(k%2)*.42),yb-bh*(.75-Math.floor(k/2)*.35),bw*.18,bh*.12);}
    px+=bw*.92;}
}
function leaves(x,cx,cy,s,col,n,seed){const R=rnd(seed);for(let i=0;i<n;i++){x.save();x.translate(cx+(R()-.5)*s*1.6,cy+(R()-.5)*s);x.rotate(R()*6.28);x.fillStyle=col[i%col.length];x.beginPath();x.ellipse(0,0,s*.32,s*.12,0,0,7);x.fill();x.restore();}}
function crowd(x,w,h,col,seed,arms){
  const R=rnd(seed);x.fillStyle=col;
  for(let px=-10;px<w+20;px+=w*.045){const hh=h*(.1+R()*.05),cy=h-hh;x.beginPath();x.arc(px,cy,w*.02,0,7);x.fill();rr(x,col,px-w*.03,cy+w*.015,w*.06,hh,w*.02);
    if(arms&&R()<.5){x.strokeStyle=col;x.lineWidth=w*.008;x.lineCap="round";x.beginPath();x.moveTo(px+w*.02,cy+w*.03);x.lineTo(px+w*.04,cy-h*.07);x.stroke();}}
}
function beams(x,w,h,cols,seed){
  const R=rnd(seed);x.save();x.globalCompositeOperation="lighter";
  cols.forEach((c,i)=>{const sx=w*(.1+.8*i/(cols.length-1||1)),ex=w*(.2+R()*.6);const g=x.createLinearGradient(sx,0,ex,h);g.addColorStop(0,c);g.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=g;x.beginPath();x.moveTo(sx-w*.01,0);x.lineTo(sx+w*.01,0);x.lineTo(ex+w*.09,h);x.lineTo(ex-w*.09,h);x.closePath();x.fill();});
  x.restore();
}
function curtain(x,w,h,side,col,dark){
  const x0=side<0?0:w,dir=side<0?1:-1,cw=w*.16;
  for(let i=0;i<6;i++){const a=x0+dir*cw*i/6;x.fillStyle=i%2?dark:col;x.beginPath();x.moveTo(a,0);x.quadraticCurveTo(a+dir*cw*.1,h*.5,a+dir*cw*(i<3?.02:.2),h);x.lineTo(a+dir*cw/6+dir*cw*(i<3?.02:.2),h);x.quadraticCurveTo(a+dir*cw/6+dir*cw*.1,h*.5,a+dir*cw/6,0);x.closePath();x.fill();}
}

/* ---------- các cảnh: [lớp sau, lớp trước] ---------- */
const SC={
  /* Thám Tử Số — Tháp Đồng Hồ (phố đêm) */
  tt_so:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#0b1640","#2a2560","#5a3f6e"]),w,h);stars(x,w,h,120,3,.45);
    glow(x,w*.18,h*.16,h*.16,"rgba(255,244,200,.5)");circ(x,"#fff6d8",w*.18,h*.16,h*.045);
    houses(x,w,h,h*.74,"#1d1a3c","rgba(255,214,120,.8)",7);
    rr(x,"#2c2552",w*.62,h*.08,w*.14,h*.7,4);poly(x,"#352c63",[[w*.6,h*.09],[w*.69,-h*.04],[w*.78,h*.09]]);
    glow(x,w*.69,h*.25,w*.08,"rgba(255,226,150,.55)");circ(x,"#fff0c2",w*.69,h*.25,w*.05);
    x.strokeStyle="#3a2a10";x.lineWidth=Math.max(1,w*.005);x.beginPath();x.moveTo(w*.69,h*.25);x.lineTo(w*.69,h*.2);x.moveTo(w*.69,h*.25);x.lineTo(w*.72,h*.26);x.stroke();
    fill(x,"rgba(0,0,0,0)",w,h);rr(x,"#1b1730",0,h*.76,w,h*.24,0);
    for(const lx of [.08,.4,.9]){rr(x,"#121022",w*lx,h*.5,w*.006,h*.27,1);glow(x,w*lx,h*.5,h*.08,"rgba(255,210,120,.6)");}
  },(x,w,h)=>{
    rr(x,"#0e0c1c",w*.035,h*.1,w*.025,h*.92,3);glow(x,w*.05,h*.12,h*.22,"rgba(255,206,110,.85)");rr(x,"#ffe3a0",w*.03,h*.08,w*.045,h*.07,4);
    leaves(x,w*.9,h*.05,w*.14,["#123322","#1b4a2e","#0e2a1b"],26,11);
    fill(x,"rgba(0,0,0,0)",w,h);x.fillStyle=lin(x,h*.82,h,["rgba(210,200,255,0)","rgba(210,200,255,.35)"]);x.fillRect(0,h*.82,w,h*.18);
    bokeh(x,w,h,["rgba(255,210,120,.6)","rgba(255,170,90,.5)","rgba(180,170,255,.45)"],14,21);
  }],
  /* Chợ Cộng Trừ — chợ phiên */
  tt_congtru:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#3b2a6b","#c4607a","#f3a65a"]),w,h);
    houses(x,w,h,h*.55,"#5a3a6a",null,5);
    const cols=[["#e23c4e","#fff"],["#2b6bd6","#fff"],["#2fae73","#fff"],["#ffb547","#fff"]];
    for(let i=0;i<4;i++){const sx=w*(.04+i*.25),sw=w*.2,ay=h*.42;rr(x,"#6b4a2b",sx,ay,sw*.06,h*.36,2);rr(x,"#6b4a2b",sx+sw*.94,ay,sw*.06,h*.36,2);
      for(let k=0;k<6;k++){x.fillStyle=cols[i][k%2];x.fillRect(sx+sw*k/6,ay,sw/6,h*.08);}
      rr(x,"#8a5a2b",sx,h*.64,sw,h*.1,3);const R=rnd(i+3);for(let k=0;k<7;k++)circ(x,["#e23c4e","#ffb547","#7dd35b","#ffdd55"][Math.floor(R()*4)],sx+sw*(.1+k*.13),h*.63,w*.011);}
    rr(x,"#4a2f3a",0,h*.76,w,h*.24,0);
    x.strokeStyle="rgba(60,30,40,.8)";x.lineWidth=1;x.beginPath();x.moveTo(0,h*.14);x.quadraticCurveTo(w*.5,h*.26,w,h*.14);x.stroke();
    for(let i=0;i<14;i++){const t=i/13,px=w*t,py=h*(.14+.12*4*t*(1-t));glow(x,px,py,h*.03,"rgba(255,220,140,.9)");}
  },(x,w,h)=>{
    for(let k=0;k<12;k++){x.fillStyle=k%2?"#fff3e6":"#e23c4e";x.beginPath();x.moveTo(w*k/12,0);x.lineTo(w*(k+1)/12,0);x.lineTo(w*(k+1)/12,h*.1);x.quadraticCurveTo(w*(k+.5)/12,h*.15,w*k/12,h*.1);x.closePath();x.fill();}
    rr(x,"#7a4a24",-w*.02,h*.78,w*.22,h*.3,6);for(let k=0;k<6;k++)circ(x,"#e23c4e",w*(.02+k*.03),h*.79,w*.018);
    rr(x,"#9a6a34",w*.82,h*.8,w*.22,h*.3,10);for(let k=0;k<6;k++)circ(x,"#ff9f2e",w*(.84+k*.028),h*.8,w*.017);
    glow(x,w*.06,h*.2,h*.12,"rgba(255,200,120,.7)");glow(x,w*.94,h*.22,h*.12,"rgba(255,200,120,.7)");
    bokeh(x,w,h,["rgba(255,190,110,.55)","rgba(255,140,120,.45)","rgba(255,230,160,.5)"],14,33);
  }],
  /* Vườn Nhân Chia */
  tt_nhanchia:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#7ec8e3","#bfe6c8","#f6e7b5"]),w,h);glow(x,w*.78,h*.18,h*.25,"rgba(255,240,180,.8)");
    poly(x,"#8fcf7a",[[0,h*.6],[w*.3,h*.46],[w*.6,h*.56],[w,h*.44],[w,h],[0,h]]);
    poly(x,"#6bb35d",[[0,h*.7],[w*.4,h*.6],[w*.8,h*.68],[w,h*.62],[w,h],[0,h]]);
    for(const [tx,s] of [[.1,1],[.3,.7],[.85,1.1],[.65,.6]]){rr(x,"#6b4a2b",w*tx-w*.006*s,h*(.6-.2*s),w*.012*s,h*.22*s,2);circ(x,"#3f8f4a",w*tx,h*(.52-.2*s),w*.05*s);circ(x,"#58a85a",w*tx-w*.02*s,h*(.5-.2*s),w*.035*s);}
    x.fillStyle="#f3e2c0";for(let k=0;k<30;k++)x.fillRect(w*k/30,h*.66,w*.008,h*.07);x.fillRect(0,h*.68,w,h*.01);
    for(let r=0;r<3;r++)for(let k=0;k<14;k++)circ(x,["#e25a7a","#ffd24a","#ff8c42"][(k+r)%3],w*(.04+k*.07),h*(.8+r*.06),w*.01);
  },(x,w,h)=>{
    leaves(x,w*.04,h*.04,w*.2,["#1f5a2a","#2d7a37","#174a22"],34,5);leaves(x,w*.97,h*.06,w*.22,["#1f5a2a","#2d7a37","#174a22"],36,9);
    leaves(x,w*.04,h*.98,w*.2,["#2f7f3a","#3f9a45"],26,13);leaves(x,w*.95,h*.98,w*.22,["#2f7f3a","#3f9a45"],28,17);
    for(let k=0;k<6;k++){circ(x,"#ff7aa8",w*(.02+k*.025),h*(.9-k%2*.03),w*.014);circ(x,"#ffd84a",w*(.86+k*.025),h*(.9-k%2*.03),w*.014);}
    bokeh(x,w,h,["rgba(255,250,200,.55)","rgba(190,255,170,.45)"],12,41);
  }],
  /* Tiệm Bánh Phân Số */
  tt_phanso:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#ffd9e4","#ffc2d4","#f2a9be"]),w,h);
    for(let k=0;k<20;k++){x.fillStyle=k%2?"rgba(255,255,255,.25)":"rgba(255,255,255,0)";x.fillRect(w*k/20,0,w/20,h*.7);}
    for(const sy of [.28,.5]){rr(x,"#a86a3c",w*.05,h*sy,w*.9,h*.025,2);
      for(let k=0;k<8;k++){const cx=w*(.1+k*.11),cw=w*.06,ch=h*.07;rr(x,["#fff3e0","#ffb0c8","#c98a5a","#ffe08a"][k%4],cx-cw/2,h*sy-ch,cw,ch,3);rr(x,"#fff",cx-cw/2,h*sy-ch,cw,ch*.25,3);circ(x,"#e23c4e",cx,h*sy-ch-w*.006,w*.007);}}
    rr(x,"#8a4f2b",0,h*.7,w,h*.3,0);rr(x,"#f6d6b8",0,h*.7,w,h*.03,0);
  },(x,w,h)=>{
    for(const lx of [.12,.5,.88]){x.fillStyle="#3a2418";x.fillRect(w*lx-1,0,2,h*.12);poly(x,"#d96a8a",[[w*lx-w*.04,h*.16],[w*lx,h*.1],[w*lx+w*.04,h*.16]]);glow(x,w*lx,h*.18,h*.12,"rgba(255,220,170,.75)");}
    rr(x,"rgba(255,255,255,.35)",-w*.02,h*.84,w*1.04,h*.2,8);rr(x,"#9a5a34",-w*.02,h*.9,w*1.04,h*.12,0);
    for(let k=0;k<5;k++){const cx=w*(k<2?.04+k*.07:.8+(k-2)*.07);rr(x,"#c98a5a",cx-w*.025,h*.82,w*.05,h*.06,3);circ(x,"#ffb0c8",cx,h*.81,w*.03);circ(x,"#e23c4e",cx,h*.78,w*.008);}
    bokeh(x,w,h,["rgba(255,210,230,.55)","rgba(255,240,200,.5)"],14,51);
  }],
  /* Bảo Tàng Hình Khối */
  tt_hinh:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#2a2f4a","#4a5277","#6b6f90"]),w,h);
    for(let k=0;k<5;k++){const cx=w*(.08+k*.21);rr(x,"#d9d6e8",cx-w*.025,h*.12,w*.05,h*.62,2);rr(x,"#bdb8d4",cx-w*.035,h*.1,w*.07,h*.03,2);}
    const fr=[["#ffcf4a","tri"],["#5ab8ff","sq"],["#ff7eb6","ci"]];
    fr.forEach(([c,t],i)=>{const fx=w*(.19+i*.21),fy=h*.28;rr(x,"#c9a24a",fx-w*.06,fy-h*.09,w*.12,h*.18,3);rr(x,"#1c1f33",fx-w*.05,fy-h*.075,w*.1,h*.15,2);
      if(t==="tri")poly(x,c,[[fx,fy-h*.05],[fx+w*.03,fy+h*.04],[fx-w*.03,fy+h*.04]]);else if(t==="sq")rr(x,c,fx-w*.025,fy-h*.045,w*.05,h*.09,1);else circ(x,c,fx,fy,w*.028);});
    rr(x,"#3a3f5c",0,h*.74,w,h*.26,0);x.strokeStyle="rgba(255,255,255,.12)";for(let k=0;k<12;k++){x.beginPath();x.moveTo(w*k/11,h*.74);x.lineTo(w*(k/11-.5)*1.8+w*.5,h);x.stroke();}
    glow(x,w*.82,h*.55,h*.25,"rgba(200,230,255,.5)");rr(x,"#e6e2f2",w*.79,h*.58,w*.06,h*.17,2);poly(x,"#7fd8ff",[[w*.82,h*.48],[w*.845,h*.52],[w*.82,h*.57],[w*.795,h*.52]]);
  },(x,w,h)=>{
    for(const s of [-1,1]){const cx=s<0?w*.03:w*.97;rr(x,"#ece8f6",cx-w*.06,0,w*.12,h,4);for(let k=0;k<4;k++)rr(x,"rgba(150,140,190,.35)",cx-w*.05+k*w*.028,0,w*.008,h,2);rr(x,"#cfc8e6",cx-w*.075,h*.02,w*.15,h*.05,3);}
    for(const sx of [.16,.84]){rr(x,"#c9a24a",w*sx-w*.008,h*.8,w*.016,h*.22,3);circ(x,"#e3c26a",w*sx,h*.8,w*.014);}
    x.strokeStyle="#9a1f2e";x.lineWidth=h*.025;x.lineCap="round";x.beginPath();x.moveTo(w*.16,h*.82);x.quadraticCurveTo(w*.06,h*.94,-w*.02,h*.84);x.moveTo(w*.84,h*.82);x.quadraticCurveTo(w*.94,h*.94,w*1.02,h*.84);x.stroke();
    bokeh(x,w,h,["rgba(220,235,255,.5)","rgba(255,240,210,.45)"],12,61);
  }],
  /* Nhà Ga Đo Lường */
  tt_do:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#26324f","#4a5a7a","#8d93a8"]),w,h);
    x.strokeStyle="rgba(20,26,44,.9)";x.lineWidth=Math.max(1,w*.006);for(let k=0;k<7;k++){x.beginPath();x.arc(w*.5,h*.9,w*(.25+k*.09),Math.PI*1.05,Math.PI*1.95);x.stroke();}
    rr(x,"#b8322e",-w*.02,h*.42,w*.36,h*.24,10);rr(x,"#f0e2c4",-w*.02,h*.48,w*.36,h*.04,0);for(let k=0;k<5;k++)rr(x,"#ffe9a8",w*(.01+k*.065),h*.53,w*.045,h*.06,3);
    circ(x,"#1a1a1a",w*.06,h*.67,w*.022);circ(x,"#1a1a1a",w*.24,h*.67,w*.022);
    rr(x,"#232a40",0,h*.69,w,h*.06,0);rr(x,"#5a5f70",0,h*.75,w,h*.25,0);x.fillStyle="#ffd34a";x.fillRect(0,h*.75,w,h*.012);
    rr(x,"#1c2a4a",w*.6,h*.2,w*.22,h*.07,4);x.fillStyle="#ffcf4a";x.fillRect(w*.62,h*.225,w*.18,h*.02);
    glow(x,w*.5,h*.15,h*.2,"rgba(255,240,200,.35)");
  },(x,w,h)=>{
    rr(x,"#2a3048",w*.9,0,w*.08,h,2);rr(x,"#3a4262",w*.91,0,w*.015,h,0);
    x.fillStyle="#2a3048";x.fillRect(w*.5-1,0,2,h*.08);circ(x,"#2a3048",w*.5,h*.13,h*.07);circ(x,"#fff6e0",w*.5,h*.13,h*.055);
    rr(x,"#6b4a2b",-w*.02,h*.84,w*.24,h*.04,3);rr(x,"#6b4a2b",-w*.02,h*.76,w*.24,h*.03,3);rr(x,"#2a2a2a",w*.02,h*.86,w*.012,h*.14,0);rr(x,"#2a2a2a",w*.18,h*.86,w*.012,h*.14,0);
    x.fillStyle=lin(x,h*.8,h,["rgba(230,230,240,0)","rgba(230,230,240,.4)"]);x.fillRect(0,h*.8,w,h*.2);
    bokeh(x,w,h,["rgba(255,220,160,.5)","rgba(200,220,255,.45)"],12,71);
  }],
  /* Đàn Tay — sân khấu hòa nhạc */
  dantay:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#120a2a","#2a1250","#3a1a5a"]),w,h);
    for(let k=0;k<16;k++)for(let r=0;r<6;r++){const R=rnd(k*7+r);rr(x,`rgba(${150+R()*100},${80+R()*120},255,${.2+R()*.4})`,w*(.1+k*.05),h*(.1+r*.07),w*.04,h*.055,2);}
    beams(x,w,h,["rgba(255,120,220,.35)","rgba(120,200,255,.35)","rgba(255,230,140,.3)","rgba(160,120,255,.35)"],5);
    rr(x,"#1a0e2e",0,h*.68,w,h*.32,0);x.fillStyle=lin(x,h*.68,h*.72,["rgba(255,200,255,.4)","rgba(255,200,255,0)"]);x.fillRect(0,h*.68,w,h*.04);
  },(x,w,h)=>{
    curtain(x,w,h,-1,"#9a1630","#6e0e22");curtain(x,w,h,1,"#9a1630","#6e0e22");
    for(let k=0;k<12;k++){x.fillStyle=k%2?"#9a1630":"#6e0e22";x.beginPath();x.moveTo(w*k/12,0);x.lineTo(w*(k+1)/12,0);x.quadraticCurveTo(w*(k+.5)/12,h*.13,w*k/12,0);x.fill();}
    circ(x,"#e8b84a",w*.15,h*.48,w*.012);circ(x,"#e8b84a",w*.85,h*.48,w*.012);
    crowd(x,w,h,"#0a0614",3,true);
    bokeh(x,w,h,["rgba(255,120,220,.55)","rgba(120,200,255,.5)","rgba(255,230,140,.5)"],16,81);
  }],
  /* Người Nhện bắt muỗi — phòng ngủ ban đêm */
  nhen:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#101a3a","#1c2a52","#24345e"]),w,h);
    rr(x,"#0c1430",w*.62,h*.12,w*.24,h*.36,6);stars(x,w,h,40,9,.4);circ(x,"#fff4cc",w*.78,h*.22,h*.05);glow(x,w*.78,h*.22,h*.15,"rgba(255,240,190,.35)");
    x.strokeStyle="#3a4a7a";x.lineWidth=Math.max(1,w*.006);x.strokeRect(w*.62,h*.12,w*.24,h*.36);x.beginPath();x.moveTo(w*.74,h*.12);x.lineTo(w*.74,h*.48);x.moveTo(w*.62,h*.3);x.lineTo(w*.86,h*.3);x.stroke();
    rr(x,"#2c3a6a",w*.05,h*.55,w*.42,h*.2,8);rr(x,"#e6ecff",w*.07,h*.5,w*.12,h*.08,10);rr(x,"#5a6fb5",w*.18,h*.56,w*.29,h*.16,8);
    rr(x,"#1a2246",0,h*.76,w,h*.24,0);glow(x,w*.5,h*.82,h*.12,"rgba(255,200,120,.3)");
  },(x,w,h)=>{
    for(const s of [-1,1]){const x0=s<0?0:w,d=s<0?1:-1;x.fillStyle="rgba(235,240,255,.55)";x.beginPath();x.moveTo(x0,0);x.lineTo(x0+d*w*.3,0);x.quadraticCurveTo(x0+d*w*.1,h*.35,x0+d*w*.13,h);x.lineTo(x0,h);x.closePath();x.fill();
      x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=1;for(let k=1;k<6;k++){x.beginPath();x.moveTo(x0+d*w*.06*k,0);x.quadraticCurveTo(x0+d*w*.02*k,h*.4,x0+d*w*.025*k,h);x.stroke();}}
    rr(x,"#e6c08a",w*.03,h*.72,w*.07,h*.1,6);glow(x,w*.065,h*.72,h*.18,"rgba(255,210,140,.8)");rr(x,"#5a3a24",w*.055,h*.82,w*.02,h*.2,0);
    circ(x,"#8a5a34",w*.92,h*.88,w*.04);circ(x,"#8a5a34",w*.9,h*.81,w*.025);circ(x,"#8a5a34",w*.94,h*.81,w*.025);
    bokeh(x,w,h,["rgba(255,220,150,.5)","rgba(180,200,255,.4)"],12,91);
  }],
  /* Kiếm Ánh Sáng — lâu đài đêm phép thuật */
  kiem:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#070b24","#1a1450","#3a1f5a"]),w,h);stars(x,w,h,140,13,.55);
    x.save();x.globalCompositeOperation="lighter";for(let k=0;k<3;k++){x.fillStyle=lin(x,h*.05,h*.4,["rgba(80,255,200,0)",k%2?"rgba(120,160,255,.25)":"rgba(80,255,200,.25)","rgba(80,255,200,0)"]);x.beginPath();x.moveTo(0,h*(.15+k*.05));x.bezierCurveTo(w*.3,h*.05,w*.6,h*.35,w,h*(.12+k*.06));x.lineTo(w,h*(.25+k*.06));x.bezierCurveTo(w*.6,h*.45,w*.3,h*.15,0,h*(.28+k*.05));x.fill();}x.restore();
    poly(x,"#141033",[[w*.3,h*.7],[w*.34,h*.42],[w*.38,h*.42],[w*.38,h*.35],[w*.42,h*.3],[w*.46,h*.35],[w*.46,h*.45],[w*.54,h*.45],[w*.54,h*.33],[w*.58,h*.27],[w*.62,h*.33],[w*.62,h*.45],[w*.66,h*.45],[w*.7,h*.7]]);
    for(const [wx,wy] of [[.42,.4],[.58,.38],[.5,.55]])glow(x,w*wx,h*wy,h*.03,"rgba(255,210,120,.8)");
    poly(x,"#0f0b26",[[0,h*.75],[w*.15,h*.55],[w*.3,h*.72],[w*.7,h*.72],[w*.85,h*.5],[w,h*.7],[w,h],[0,h]]);
  },(x,w,h)=>{
    for(const [cx,s,c] of [[.05,1,"#7a5aff"],[.12,.6,"#4ad6ff"],[.94,1.1,"#4ad6ff"],[.86,.6,"#b06aff"]]){glow(x,w*cx,h*(1-.12*s),h*.25*s,c+"99");poly(x,c,[[w*(cx-.04*s),h],[w*(cx-.015*s),h*(1-.28*s)],[w*cx,h*(1-.36*s)],[w*(cx+.02*s),h*(1-.25*s)],[w*(cx+.045*s),h]]);}
    x.fillStyle=lin(x,h*.78,h,["rgba(150,130,255,0)","rgba(150,130,255,.35)"]);x.fillRect(0,h*.78,w,h*.22);
    bokeh(x,w,h,["rgba(120,220,255,.6)","rgba(180,140,255,.55)","rgba(255,255,255,.4)"],18,101);
  }],

  /* ---- Bắn Muỗi: vườn đêm đom đóm ---- */
  nhen_vuon:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#061a2a","#0d3340","#1a4a3a"]),w,h);stars(x,w,h,80,31,.45);circ(x,"#fff4cc",w*.8,h*.16,h*.05);glow(x,w*.8,h*.16,h*.16,"rgba(255,240,190,.3)");
    for(const [tx,sc] of [[.08,1.1],[.3,.7],[.72,.8],[.92,1.2]]){rr(x,"#0b1e18",w*tx-w*.008*sc,h*(.52-.2*sc),w*.016*sc,h*.3*sc,2);circ(x,"#10302a",w*tx,h*(.46-.2*sc),w*.07*sc);}
    x.fillStyle="#0e2620";for(let k=0;k<30;k++)x.fillRect(w*k/30,h*.66,w*.008,h*.08);x.fillRect(0,h*.68,w,h*.01);
    rr(x,"#123128",0,h*.74,w,h*.26,0);
    const R=rnd(37);for(let k=0;k<40;k++){const fx=R()*w,fy=h*(.3+R()*.55);glow(x,fx,fy,h*.025,"rgba(220,255,120,.8)");circ(x,"#f4ffb0",fx,fy,Math.max(1,h*.004));}
  },(x,w,h)=>{
    leaves(x,w*.03,h*.05,w*.2,["#0a2416","#123a22","#071a10"],34,41);leaves(x,w*.97,h*.04,w*.2,["#0a2416","#123a22","#071a10"],34,43);
    leaves(x,w*.04,h*.98,w*.22,["#0e2e1a","#164426"],28,47);leaves(x,w*.95,h*.98,w*.22,["#0e2e1a","#164426"],28,49);
    bokeh(x,w,h,["rgba(220,255,120,.6)","rgba(180,255,160,.45)"],18,51);
  }],
  /* ---- Bắn Muỗi: nhà bếp ban đêm ---- */
  nhen_bep:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#1c3a44","#24505a","#2c5a60"]),w,h);
    rr(x,"#0e1e34",w*.4,h*.1,w*.2,h*.28,6);stars(x,w,h,20,57,.35);circ(x,"#fff4cc",w*.55,h*.18,h*.035);x.strokeStyle="#e8e2d0";x.lineWidth=Math.max(1,w*.006);x.strokeRect(w*.4,h*.1,w*.2,h*.28);
    for(let k=0;k<5;k++)rr(x,"#e8d8b8",w*(.04+k*.07),h*.08,w*.06,h*.22,3);for(let k=0;k<4;k++)rr(x,"#e8d8b8",w*(.66+k*.08),h*.08,w*.07,h*.22,3);
    rr(x,"#d8d0c0",0,h*.5,w,h*.04,0);rr(x,"#c9a27a",0,h*.54,w,h*.2,0);for(let k=0;k<9;k++)rr(x,"rgba(0,0,0,.15)",w*k/9+2,h*.56,w/9-6,h*.16,3);
    rr(x,"#e6ecf0",w*.84,h*.2,w*.12,h*.54,6);glow(x,w*.3,h*.5,h*.15,"rgba(255,210,140,.45)");rr(x,"#2a3a40",0,h*.74,w,h*.26,0);
  },(x,w,h)=>{
    for(const [px,s] of [[.08,1],[.18,.75]]){x.strokeStyle="#2a2a30";x.lineWidth=2;x.beginPath();x.moveTo(w*px,0);x.lineTo(w*px,h*.1*s);x.stroke();circ(x,"#7a5a3a",w*px,h*.16*s,w*.04*s);circ(x,"#3a2a1a",w*px,h*.16*s,w*.028*s);}
    rr(x,"#b0805a",-w*.02,h*.86,w*1.04,h*.16,6);
    circ(x,"#e8e0d0",w*.12,h*.86,w*.07);for(const [fx,c] of [[.08,"#e23c4e"],[.12,"#ffb547"],[.16,"#7dd35b"]])circ(x,c,w*fx,h*.82,w*.025);
    rr(x,"#7a4a2a",w*.84,h*.72,w*.08,h*.16,8);glow(x,w*.88,h*.7,h*.1,"rgba(255,220,160,.5)");
    bokeh(x,w,h,["rgba(255,220,160,.5)","rgba(200,240,255,.4)"],12,59);
  }],
  /* ---- Bắn Muỗi: lều cắm trại trong rừng ---- */
  nhen_rung:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#070d24","#141c40","#1e2a46"]),w,h);stars(x,w,h,160,61,.55);
    const R=rnd(63);for(let k=0;k<16;k++){const tx=R()*w,th=h*(.25+R()*.25),tw=w*(.04+R()*.04);poly(x,"#0b1424",[[tx,h*.72-th],[tx-tw,h*.72],[tx+tw,h*.72]]);}
    rr(x,"#121a24",0,h*.72,w,h*.28,0);
    poly(x,"#e8823a",[[w*.22,h*.44],[w*.1,h*.76],[w*.34,h*.76]]);poly(x,"#ffb36a",[[w*.22,h*.5],[w*.19,h*.76],[w*.25,h*.76]]);glow(x,w*.22,h*.66,h*.18,"rgba(255,170,80,.5)");
    glow(x,w*.66,h*.78,h*.22,"rgba(255,140,40,.6)");poly(x,"#ffcf4a",[[w*.66,h*.68],[w*.64,h*.79],[w*.68,h*.79]]);poly(x,"#ff7a2a",[[w*.655,h*.72],[w*.635,h*.79],[w*.685,h*.79]]);
  },(x,w,h)=>{
    for(const [cx,dir] of [[0,1],[w,-1]]){for(let k=0;k<5;k++){const y=h*(.02+k*.05);poly(x,"#06140c",[[cx,y],[cx+dir*w*(.26-k*.03),y+h*.08],[cx,y+h*.12]]);}}
    leaves(x,w*.05,h*.98,w*.2,["#0a2014","#10301c"],26,67);leaves(x,w*.95,h*.98,w*.2,["#0a2014","#10301c"],26,69);
    bokeh(x,w,h,["rgba(255,160,60,.6)","rgba(255,210,120,.5)"],16,71);
  }],
  /* ---- Kiếm: núi lửa ---- */
  kiem_nuilua:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#2a0606","#6a1a0a","#b8401a"]),w,h);
    poly(x,"#2a0e08",[[w*.35,h*.72],[w*.5,h*.18],[w*.56,h*.18],[w*.72,h*.72]]);glow(x,w*.53,h*.18,h*.2,"rgba(255,140,40,.8)");
    x.strokeStyle="#ff7a1a";x.lineWidth=Math.max(2,w*.008);x.beginPath();x.moveTo(w*.52,h*.2);x.quadraticCurveTo(w*.48,h*.45,w*.42,h*.72);x.moveTo(w*.54,h*.2);x.quadraticCurveTo(w*.6,h*.5,w*.66,h*.72);x.stroke();
    poly(x,"#1a0804",[[0,h*.72],[w*.2,h*.6],[w*.35,h*.72],[w*.75,h*.72],[w*.9,h*.58],[w,h*.7],[w,h],[0,h]]);
    x.fillStyle="rgba(255,110,30,.5)";x.beginPath();x.moveTo(w*.3,h);x.quadraticCurveTo(w*.45,h*.82,w*.55,h*.76);x.quadraticCurveTo(w*.6,h*.85,w*.7,h);x.fill();
  },(x,w,h)=>{
    for(const [cx,s] of [[.04,1],[.96,1.1]]){poly(x,"#120604",[[w*(cx-.08*s),h],[w*(cx-.03*s),h*(1-.3*s)],[w*(cx+.02*s),h*(1-.22*s)],[w*(cx+.07*s),h]]);glow(x,w*cx,h*.95,h*.15,"rgba(255,90,20,.6)");}
    bokeh(x,w,h,["rgba(255,140,40,.6)","rgba(255,90,30,.55)","rgba(255,220,120,.45)"],20,73);
  }],
  /* ---- Kiếm: hang băng ---- */
  kiem_bang:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#0a1a3a","#1a4a7a","#4a8ab8"]),w,h);
    for(let k=0;k<9;k++){const cx=w*(.05+k*.11);poly(x,k%2?"rgba(200,240,255,.5)":"rgba(140,210,255,.55)",[[cx-w*.04,h*.75],[cx,h*(.3+(k%3)*.08)],[cx+w*.04,h*.75]]);}
    glow(x,w*.5,h*.45,h*.35,"rgba(200,240,255,.35)");rr(x,"#bfe2f4",0,h*.74,w,h*.26,0);x.fillStyle="rgba(255,255,255,.4)";for(let k=0;k<8;k++)x.fillRect(w*k/8,h*.76,w*.06,h*.005);
  },(x,w,h)=>{
    for(let k=0;k<14;k++){const cx=w*k/13,len=h*(.08+((k*7)%5)*.035);poly(x,"rgba(220,245,255,.9)",[[cx-w*.022,0],[cx+w*.022,0],[cx,len]]);}
    for(const [cx,s] of [[.05,1],[.94,1.1]])poly(x,"#9ad8ff",[[w*(cx-.05*s),h],[w*(cx-.01*s),h*(1-.3*s)],[w*(cx+.04*s),h]]);
    bokeh(x,w,h,["rgba(255,255,255,.55)","rgba(180,230,255,.5)"],20,79);
  }],
  /* ---- Kiếm: vũ trụ ---- */
  kiem_vutru:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#030414","#0a0a2a","#140a30"]),w,h);stars(x,w,h,260,83,1);
    glow(x,w*.3,h*.35,h*.4,"rgba(180,80,255,.35)");glow(x,w*.65,h*.3,h*.35,"rgba(255,80,160,.3)");glow(x,w*.5,h*.55,h*.3,"rgba(60,160,255,.25)");
    circ(x,"#e8a64a",w*.82,h*.24,h*.09);x.strokeStyle="rgba(255,220,160,.7)";x.lineWidth=Math.max(2,h*.012);x.beginPath();x.ellipse(w*.82,h*.24,h*.16,h*.04,-.3,0,7);x.stroke();
    circ(x,"#4a8ae8",w*.14,h*.7,h*.06);rr(x,"#1a1430",0,h*.8,w,h*.2,0);
  },(x,w,h)=>{
    for(const [cx,cy,r] of [[.04,.92,.1],[.95,.9,.12],[.92,.08,.06]]){circ(x,"#2a2438",w*cx,h*cy,w*r);circ(x,"#3a3248",w*cx-w*r*.3,h*cy-w*r*.3,w*r*.4);}
    bokeh(x,w,h,["rgba(255,255,255,.5)","rgba(200,140,255,.5)","rgba(120,200,255,.45)"],20,89);
  }],
  /* ---- Đàn Tay: sân khấu bãi biển hoàng hôn ---- */
  dantay_bien:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#3a2a6a","#e86a6a","#ffc070"]),w,h);circ(x,"#ffe0a0",w*.5,h*.5,h*.12);glow(x,w*.5,h*.5,h*.3,"rgba(255,220,150,.5)");
    rr(x,"#2a5a8a",0,h*.55,w,h*.2,0);x.fillStyle="rgba(255,220,160,.5)";for(let k=0;k<10;k++)x.fillRect(w*(.42+((k*13)%7)*.025),h*(.57+k*.015),w*.06,h*.004);
    rr(x,"#e8c88a",0,h*.74,w,h*.26,0);
    for(const [px,dir] of [[.1,1],[.9,-1]]){x.strokeStyle="#3a2414";x.lineWidth=Math.max(3,w*.012);x.beginPath();x.moveTo(w*px,h*.76);x.quadraticCurveTo(w*(px+dir*.03),h*.5,w*(px+dir*.01),h*.3);x.stroke();leaves(x,w*(px+dir*.01),h*.3,w*.12,["#1a3a20","#24502a"],12,91+px*10);}
    x.strokeStyle="rgba(255,255,255,.6)";x.lineWidth=1;x.beginPath();x.moveTo(w*.12,h*.32);x.quadraticCurveTo(w*.5,h*.42,w*.88,h*.32);x.stroke();for(let k=0;k<12;k++){const t=k/11;glow(x,w*(.12+.76*t),h*(.32+.4*t*(1-t)*.25),h*.025,"rgba(255,230,150,.9)");}
  },(x,w,h)=>{
    leaves(x,w*.02,h*.04,w*.24,["#14301a","#1e4424","#0e2412"],30,97);leaves(x,w*.98,h*.05,w*.24,["#14301a","#1e4424","#0e2412"],30,99);
    crowd(x,w,h,"#1a0e1a",101,true);
    bokeh(x,w,h,["rgba(255,220,150,.55)","rgba(255,160,140,.5)"],16,103);
  }],
  /* ---- Đàn Tay: rừng cổ tích ---- */
  dantay_rung:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#0a1a2a","#123a3a","#1a4a3a"]),w,h);
    for(let k=0;k<4;k++){x.save();x.globalCompositeOperation="lighter";x.fillStyle=lin(x,0,h,["rgba(180,255,220,.18)","rgba(180,255,220,0)"]);x.beginPath();const sx=w*(.2+k*.2);x.moveTo(sx-w*.02,0);x.lineTo(sx+w*.02,0);x.lineTo(sx+w*.1,h);x.lineTo(sx-w*.06,h);x.fill();x.restore();}
    for(const [tx,s] of [[.05,1.2],[.25,.8],[.75,.9],[.95,1.3]])rr(x,"#1a2a20",w*tx-w*.025*s,0,w*.05*s,h*.75,4);
    rr(x,"#123020",0,h*.72,w,h*.28,0);
    const R=rnd(107);for(let k=0;k<9;k++){const mx=w*(.1+R()*.8),my=h*(.74+R()*.08),ms=w*(.012+R()*.012);rr(x,"#e8e0d0",mx-ms*.3,my,ms*.6,ms*1.2,2);x.fillStyle=["#ff6a9a","#6ae8ff","#ffd86a"][k%3];x.beginPath();x.ellipse(mx,my,ms,ms*.6,0,Math.PI,0);x.fill();glow(x,mx,my,ms*3,"rgba(160,255,220,.4)");}
    for(let k=0;k<30;k++)glow(x,R()*w,h*(.2+R()*.6),h*.02,"rgba(200,255,160,.7)");
  },(x,w,h)=>{
    for(let k=0;k<10;k++){const vx=w*(k<5?k*.03:1-(k-5)*.03);x.strokeStyle="#0e2a18";x.lineWidth=Math.max(2,w*.006);x.beginPath();x.moveTo(vx,0);x.quadraticCurveTo(vx+w*.02,h*.15,vx,h*(.15+(k%3)*.06));x.stroke();}
    leaves(x,w*.04,h*.98,w*.22,["#123a22","#1a4a2a"],28,109);leaves(x,w*.96,h*.98,w*.22,["#123a22","#1a4a2a"],28,111);
    for(const [mx,c] of [[.08,"#ff6a9a"],[.92,"#6ae8ff"]]){rr(x,"#f0e8d8",w*mx-w*.01,h*.86,w*.02,h*.1,3);x.fillStyle=c;x.beginPath();x.ellipse(w*mx,h*.86,w*.04,w*.025,0,Math.PI,0);x.fill();glow(x,w*mx,h*.86,h*.12,"rgba(180,255,230,.5)");}
    bokeh(x,w,h,["rgba(200,255,170,.55)","rgba(160,230,255,.5)"],18,113);
  }],
  /* Nhảy Theo Video — sân khấu nhảy neon */
  nhay:[(x,w,h)=>{
    fill(x,lin(x,0,h,["#0a0420","#1a0838","#2a0a40"]),w,h);
    for(let k=0;k<18;k++)for(let r=0;r<7;r++){const R=rnd(k*11+r*3);const c=["255,79,163","59,227,176","90,184,255","255,212,94"][Math.floor(R()*4)];rr(x,`rgba(${c},${.15+R()*.45})`,w*(.05+k*.05),h*(.06+r*.075),w*.042,h*.06,2);}
    beams(x,w,h,["rgba(255,79,163,.4)","rgba(59,227,176,.35)","rgba(90,184,255,.4)","rgba(255,212,94,.35)","rgba(255,79,163,.35)"],7);
    rr(x,"#120620",0,h*.7,w,h*.3,0);for(let k=0;k<10;k++){x.fillStyle=k%2?"rgba(255,79,163,.18)":"rgba(59,227,176,.18)";x.beginPath();x.moveTo(w*k/10,h*.7);x.lineTo(w*(k+1)/10,h*.7);x.lineTo(w*((k+1)/10-.5)*1.6+w*.5,h);x.lineTo(w*(k/10-.5)*1.6+w*.5,h);x.fill();}
  },(x,w,h)=>{
    for(const s of [-1,1]){const x0=s<0?-w*.02:w*.86;rr(x,"#121018",x0,h*.5,w*.16,h*.52,6);for(const [cy,r] of [[.62,.045],[.82,.06]]){circ(x,"#2a2838",x0+w*.08,h*cy,w*r);circ(x,"#0a0810",x0+w*.08,h*cy,w*r*.55);}}
    beams(x,w,h,["rgba(255,79,163,.5)","rgba(90,184,255,.5)"],17);
    crowd(x,w,h,"#07030f",19,true);
    bokeh(x,w,h,["rgba(255,79,163,.6)","rgba(59,227,176,.55)","rgba(255,212,94,.5)","rgba(90,184,255,.55)"],18,111);
  }]
};

/* sân khấu nhảy đổi màu (dùng lại ảnh/cảnh "nhay", phủ màu khác) */
const TINT={nhay_xanh:["nhay","#1ab0ff"],nhay_vang:["nhay","#ffb000"]};
for(const k in TINT)SC[k]=SC[TINT[k][0]];
function lowCanvas(name,layer,W,H,scale){
  const k=name+"_"+layer,key=k+"|"+W+"x"+H+"|"+scale;
  if(LOW[key])return LOW[key];
  if(++lowN>40){for(const c in LOW)delete LOW[c];lowN=0;}
  const w=Math.max(48,Math.round(W*scale)),h=Math.max(28,Math.round(H*scale));
  const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");
  const tn=TINT[name],im=IMG[tn?tn[0]+"_"+layer:k];
  if(im){const s=Math.max(w/im.width,h/im.height);x.imageSmoothingQuality="high";x.drawImage(im,(w-im.width*s)/2,(h-im.height*s)/2,im.width*s,im.height*s);}
  else{const f=SC[name]&&SC[name][layer==="sau"?0:1];if(f)f(x,w,h);}
  if(tn){x.save();x.globalCompositeOperation=layer==="sau"?"hue":"source-atop";x.globalAlpha=layer==="sau"?.85:.3;x.fillStyle=tn[1];x.fillRect(0,0,w,h);x.restore();}
  LOW[key]=c;return c;
}
let vx=0,vy=0,work=null;const TR={},CORN={};let cornN=0;
/* ----- vùng người bé: khoét khỏi lớp cảnh để bé luôn rõ nét -----
   Cách 1: các mảng theo khung xương (trò có nhận dáng người) → o.holes
   Cách 2: mặt nạ tách người (selfie segmenter) → Canh.initSegmenter + Canh.updateMask */
const MASK={seg:null,cv:null,src:null,img:null,ok:false,last:0,t:0};
function drawHoles(x,holes,f){
  x.fillStyle="#000";x.strokeStyle="#000";x.lineCap="round";x.lineJoin="round";
  for(const pass of [[1.35,.45],[1,1]]){
    x.globalAlpha=pass[1];const g=pass[0];
    for(const h of holes){
      if(h.c){x.beginPath();x.arc(h.c[0]*f,h.c[1]*f,h.c[2]*f*g,0,7);x.fill();}
      else if(h.l){x.lineWidth=h.l[4]*f*g;x.beginPath();x.moveTo(h.l[0]*f,h.l[1]*f);x.lineTo(h.l[2]*f,h.l[3]*f);x.stroke();}
      else if(h.p){x.lineWidth=(h.w||0)*f*g;x.beginPath();h.p.forEach((q,i)=>i?x.lineTo(q[0]*f,q[1]*f):x.moveTo(q[0]*f,q[1]*f));x.closePath();x.fill();if(h.w)x.stroke();}
    }
  }
  x.globalAlpha=1;
}
/* các mảng cơ thể từ 33 điểm dáng người (đã đổi sang toạ độ màn hình, có .v) */
function bodyHoles(P,T){
  const ok=i=>P[i]&&P[i].v>.35,H=[];
  if(ok(0)){const hw=ok(7)&&ok(8)?Math.hypot(P[7].x-P[8].x,P[7].y-P[8].y):T*.45;H.push({c:[P[0].x,P[0].y-hw*.15,Math.max(hw*.85,T*.3)]});}
  if(ok(11)&&ok(12)&&ok(23)&&ok(24))H.push({p:[[P[11].x,P[11].y],[P[12].x,P[12].y],[P[24].x,P[24].y],[P[23].x,P[23].y]],w:T*.42});
  if(ok(11)&&ok(12)&&ok(0))H.push({l:[(P[11].x+P[12].x)/2,(P[11].y+P[12].y)/2,P[0].x,P[0].y,T*.42]});
  for(const [a,b,w] of [[11,13,.3],[13,15,.26],[12,14,.3],[14,16,.26],[15,19,.24],[16,20,.24],[23,25,.36],[25,27,.3],[24,26,.36],[26,28,.3]])
    if(ok(a)&&ok(b))H.push({l:[P[a].x,P[a].y,P[b].x,P[b].y,T*w]});
  return H;
}
function blit(ctx,c,W,H,k,dx,dy,alpha){
  ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(c,(W-W*k)/2+dx,(H-H*k)/2+dy,W*k,H*k);ctx.restore();
}
window.Canh={
  names:Object.keys(SC),
  /* o: alpha, view, sharp, dim (làm tối cảnh), holes (mảng người), useMask (dùng mặt nạ tách người) */
  back(ctx,W,H,name,o){
    o=o||{};load(name+"_sau");load(name+"_truoc");
    const useM=o.useMask&&MASK.ok&&performance.now()-MASK.t<600,view=o.view||(useM?MASK.view:null);
    if(view){vx+=(clampV(view.x)-vx)*.06;vy+=(clampV(view.y)-vy)*.06;}
    const c=lowCanvas(name,"sau",W,H,o.sharp?.5:.22),alpha=o.alpha===undefined?.45:o.alpha;
    if(!o.holes&&!useM&&!o.dim){blit(ctx,c,W,H,1.06,vx*W*.018,vy*H*.012,alpha);return;}
    const ww=c.width,hh=c.height,f=ww/W,k=1.06;
    if(!work||work.width!==ww||work.height!==hh){work=document.createElement("canvas");work.width=ww;work.height=hh;}
    const x=work.getContext("2d");x.globalCompositeOperation="source-over";x.clearRect(0,0,ww,hh);
    x.drawImage(c,(ww-ww*k)/2+vx*W*.018*f,(hh-hh*k)/2+vy*H*.012*f,ww*k,hh*k);
    if(o.dim){x.fillStyle="rgba(10,8,26,"+o.dim+")";x.fillRect(0,0,ww,hh);}
    x.globalCompositeOperation="destination-out";
    if(o.holes&&o.holes.length)drawHoles(x,o.holes,f);
    if(useM){x.drawImage(MASK.cv,0,0,ww,hh);x.globalAlpha=.45;for(const [ox,oy] of [[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]])x.drawImage(MASK.cv,ox,oy,ww,hh);x.globalAlpha=1;}
    x.globalCompositeOperation="source-over";
    ctx.save();ctx.globalAlpha=alpha;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(work,0,0,W,H);ctx.restore();
  },
  bodyHoles,
  /* khoét vùng người bé khỏi một lớp vẽ bất kỳ (dùng cho bản đồ mê cung) */
  punch(x,holes,f){if(!holes||!holes.length)return;x.save();x.globalCompositeOperation="destination-out";drawHoles(x,holes,f||1);x.restore();x.globalAlpha=1;},
  /* TRANG TRÍ 4 GÓC (khi chơi bằng camera): chỉ lấy đồ vật ở lớp trước, giữ lại phần sát 4 góc,
     giữa màn hình để nguyên phòng thật của bé. size = bán kính góc so với cạnh ngắn màn hình. */
  corners(ctx,W,H,name,o){
    o=o||{};load(name+"_truoc");
    const size=o.size||.36,key=name+"|"+W+"x"+H+"|"+size,sc=.45;
    let c=CORN[key];
    if(!c){
      if(++cornN>16){for(const k in CORN)delete CORN[k];cornN=0;}
      const src=lowCanvas(name,"truoc",W,H,sc),w=src.width,h=src.height;
      c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");
      x.drawImage(src,0,0);
      /* mặt nạ: 4 vầng tròn mờ dần ở 4 góc */
      const m=document.createElement("canvas");m.width=w;m.height=h;const mx=m.getContext("2d"),R=Math.min(w,h)*size*1.15;
      for(const [cx,cy] of [[0,0],[w,0],[0,h],[w,h]]){const g=mx.createRadialGradient(cx,cy,0,cx,cy,R);
        g.addColorStop(0,"rgba(0,0,0,1)");g.addColorStop(.45,"rgba(0,0,0,.9)");g.addColorStop(1,"rgba(0,0,0,0)");mx.fillStyle=g;mx.fillRect(0,0,w,h);}
      x.globalCompositeOperation="destination-in";x.drawImage(m,0,0);
      CORN[key]=c;
    }
    const t=performance.now()/1000;
    ctx.save();ctx.globalAlpha=o.alpha===undefined?1:o.alpha;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    ctx.drawImage(c,Math.sin(t*.5)*W*.003,Math.cos(t*.4)*H*.003,W,H);ctx.restore();
  },
  cornersT(ctx,W,H,id,o){this._fade("corners",ctx,W,H,id,o||{},1);},
  /* chọn cảnh cho một trò; đổi tên cảnh thì tự chuyển mờ dần 1,5 giây */
  use(id,name){const t=TR[id]||(TR[id]={cur:name,prev:null,t:0});if(t.cur!==name){t.prev=t.cur;t.cur=name;t.t=performance.now();}return t.cur;},
  backT(ctx,W,H,id,o){this._fade("back",ctx,W,H,id,o||{},.45);},
  frontT(ctx,W,H,id,o){this._fade("front",ctx,W,H,id,o||{},1);},
  _fade(fn,ctx,W,H,id,o,def){const t=TR[id];if(!t)return;const a=o.alpha===undefined?def:o.alpha;
    const f=t.prev?Math.min(1,(performance.now()-t.t)/1500):1;
    if(!t.prev||f>=1){if(fn==="back")t.prev=null;this[fn](ctx,W,H,t.cur,Object.assign({},o,{alpha:a}));return;}
    const p=a*(1-f),c=Math.max(0,(a-p)/(1-p+1e-6));
    this[fn](ctx,W,H,t.prev,Object.assign({},o,{alpha:p}));this[fn](ctx,W,H,t.cur,Object.assign({},o,{alpha:c}));},
  cur(id){return TR[id]?TR[id].cur:null;},
  /* tách người bằng selfie segmenter của MediaPipe (dùng cho trò chỉ nhận bàn tay) */
  async initSegmenter(files,ImageSegmenter){
    if(MASK.seg||!ImageSegmenter)return;
    const opt=d=>({baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",delegate:d},
      runningMode:"VIDEO",outputCategoryMask:false,outputConfidenceMasks:true});
    try{MASK.seg=await ImageSegmenter.createFromOptions(files,opt("GPU"));}
    catch(_){try{MASK.seg=await ImageSegmenter.createFromOptions(files,opt("CPU"));}catch(e){MASK.seg=null;}}
  },
  updateMask(video,now,mirror,W,H){
    if(!MASK.seg||!video.videoWidth||now-MASK.last<70||document.hidden)return;
    MASK.last=now;
    try{
      MASK.seg.segmentForVideo(video,now,res=>{
        const m=res&&res.confidenceMasks&&res.confidenceMasks[0];if(!m)return;
        const mw=m.width,mh=m.height,data=m.getAsFloat32Array();
        if(!MASK.src||MASK.src.width!==mw||MASK.src.height!==mh){MASK.src=document.createElement("canvas");MASK.src.width=mw;MASK.src.height=mh;MASK.img=MASK.src.getContext("2d").createImageData(mw,mh);}
        const d=MASK.img.data;let sx=0,sy=0,sw=0;
        for(let i=0;i<data.length;i++){const a=data[i];d[i*4+3]=a>.6?255:a>.2?(a-.2)*637:0;if(a>.5){sx+=i%mw;sy+=(i/mw)|0;sw++;}}
        MASK.src.getContext("2d").putImageData(MASK.img,0,0);
        const lw=Math.max(48,Math.round(W*.22)),lh=Math.max(28,Math.round(H*.22));
        if(!MASK.cv||MASK.cv.width!==lw||MASK.cv.height!==lh){MASK.cv=document.createElement("canvas");MASK.cv.width=lw;MASK.cv.height=lh;}
        const x=MASK.cv.getContext("2d"),vw=video.videoWidth,vh=video.videoHeight,s=Math.max(W/vw,H/vh),f=lw/W;
        x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,lw,lh);
        if(mirror){x.translate(lw,0);x.scale(-1,1);}
        x.imageSmoothingEnabled=true;x.drawImage(MASK.src,(W-vw*s)/2*f,(H-vh*s)/2*f,vw*s*f,vh*s*f);
        x.setTransform(1,0,0,1,0,0);
        MASK.ok=true;MASK.t=performance.now();
        /* tâm người bé → dùng cho hiệu ứng chiều sâu */
        if(sw>mw*mh*.01){const nx=sx/sw/mw,ny=sy/sw/mh,px=(W-vw*s)/2+(mirror?1-nx:nx)*vw*s,py=(H-vh*s)/2+ny*vh*s;MASK.view={x:(px-W/2)/(W/2),y:(py-H*.45)/(H/2)};}
      });
    }catch(e){}
  },
  hasMask(){return MASK.ok&&performance.now()-MASK.t<600;},
  front(ctx,W,H,name,o){
    o=o||{};load(name+"_truoc");
    const t=performance.now()/1000,c=lowCanvas(name,"truoc",W,H,o.sharp?.3:.12);
    blit(ctx,c,W,H,1.14,-vx*W*.05+Math.sin(t*.5)*W*.004,-vy*H*.035+Math.cos(t*.4)*H*.003,o.alpha===undefined?1:o.alpha);
  },
  /* hiệu ứng nhún theo nhạc: phóng to nhẹ cả lớp cảnh */
  pulse:0
};
function clampV(v){return Math.max(-1,Math.min(1,v||0));}
})();
