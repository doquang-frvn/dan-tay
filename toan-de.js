/* ============================================================
   NGÂN HÀNG ĐỀ TOÁN TIỂU HỌC (LỚP 1 → LỚP 5) CHO GAME THÁM TỬ SỐ
   Bám theo chương trình môn Toán tiểu học hiện hành (GDPT 2018).
   Mỗi dạng bài là một hàm tự sinh câu hỏi mới mỗi lần gọi.

   Một câu hỏi (puzzle) gồm:
     skill  mã dạng bài (để thống kê trong Sổ thám tử)
     sk     tên dạng bài (tiếng Việt)
     q      câu hỏi hiển thị        say  câu đọc to (mặc định = q)
     vis    hình minh hoạ           hint gợi ý (chữ) khi sai 2 lần
     mech   cách trả lời bằng vận động:
            bubble  chạm bong bóng đáp án         finger  giơ ngón tay (1–10)
            line    đi trên tia số                step    bước tại chỗ
            jump    nhảy để thêm nhóm             gather  kéo gom đồ vật
            share   chia đều đồ vật vào đĩa        angle   dang tay tạo góc
     ans    đáp án      ch  các lựa chọn (luôn có, để dùng bong bóng khi cần)
     ex     lời giải hiện ra sau khi đúng
   ============================================================ */
(function(){
"use strict";
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const r3=x=>Math.round(x*1000)/1000;

/* ---------- định dạng số kiểu Việt Nam ---------- */
function N(n){
  if(typeof n==="string")return n;
  let s=String(r3(n));const neg=s[0]==="-";if(neg)s=s.slice(1);
  let [i,d]=s.split(".");
  if(i.length>=5)i=i.replace(/\B(?=(\d{3})+(?!\d))/g," ");
  return (neg?"−":"")+i+(d?","+d:"");
}
function M(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g," ")+" đồng";}
const DS=["không","một","hai","ba","bốn","năm","sáu","bảy","tám","chín"];
function read3(n,full){
  const h=Math.floor(n/100),t=Math.floor(n/10)%10,u=n%10,s=[];
  if(h||full)s.push(DS[h]+" trăm");
  if(t===0){if(u)s.push((h||full)?"linh "+DS[u]:DS[u]);}
  else if(t===1){s.push("mười");if(u)s.push(u===5?"lăm":DS[u]);}
  else{s.push(DS[t]+" mươi");if(u===1)s.push("mốt");else if(u===4)s.push("tư");else if(u===5)s.push("lăm");else if(u)s.push(DS[u]);}
  return s.join(" ");
}
function readVi(n){
  if(n===0)return "không";
  const U=["","nghìn","triệu","tỉ"],g=[];
  while(n>0){g.push(n%1000);n=Math.floor(n/1000);}
  const out=[];
  for(let i=g.length-1;i>=0;i--){if(!g[i])continue;out.push(read3(g[i],i!==g.length-1)+(U[i]?" "+U[i]:""));}
  return out.join(" ");
}
function roman(n){
  const T=[[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];let s="";
  for(const [v,c] of T)while(n>=v){s+=c;n-=v;}return s;
}
function gcd(a,b){return b?gcd(b,a%b):a;}
const F=(a,b)=>a+"/"+b;

/* các lựa chọn: luôn có đáp án, không trùng, không âm */
function opts(ans,cands,n){
  n=n||4;const out=[ans],seen=new Set([String(ans)]);
  for(const c of shuffle(cands||[])){
    if(out.length>=n)break;
    if(c===undefined||c===null||c===""||(typeof c==="number"&&(!isFinite(c)||c<0)))continue;
    const k=String(typeof c==="number"?r3(c):c);if(seen.has(k))continue;
    seen.add(k);out.push(typeof c==="number"?r3(c):c);
  }
  let g=0;
  while(out.length<n&&typeof ans==="number"&&g++<60){
    const c=r3(ans+R(1,6)*(Math.random()<.5?-1:1)*(Math.abs(ans)>=100?10:1));
    if(c>=0&&!seen.has(String(c))){seen.add(String(c));out.push(c);}
  }
  return shuffle(out);
}
const near=a=>[a-1,a+1,a-2,a+2,a+10,a-10];

/* ---------- đồ vật minh hoạ ---------- */
const OBJ=[["🍎","quả táo"],["🐟","con cá"],["⭐","ngôi sao"],["🎈","quả bóng bay"],["🐞","con bọ rùa"],["🍓","quả dâu"],
  ["🐣","chú gà con"],["🚗","chiếc ô tô"],["🌸","bông hoa"],["🍪","cái bánh"],["⚽","quả bóng"],["🐸","con ếch"],["🍊","quả cam"],["🧁","cái bánh nướng"]];
const obj=()=>pick(OBJ);
const ANIM=[["🐰","Thỏ","🥕","cà rốt"],["🐸","Ếch","🪷","lá sen"],["🐿️","Sóc","🌰","hạt dẻ"],["🐻","Gấu","🍯","hũ mật"],["🐵","Khỉ","🍌","nải chuối"],["🐱","Mèo","🐟","con cá"]];

/* ============================================================
   1. PHỐ CON SỐ — đếm, đọc viết, so sánh, cấu tạo số, làm tròn
   ============================================================ */
const so={
  1:[
    ()=>{const [e,nm]=obj(),n=R(3,10);return {skill:"so1.dem",sk:"Đếm số lượng (đến 10)",q:`Có bao nhiêu ${nm}?`,vis:{t:"objs",e,n},mech:"finger",ans:n,ch:opts(n,near(n),3),ex:`Có ${n} ${nm}.`};},
    ()=>{const [e]=obj();let a=R(1,10),b=R(1,10);if(Math.random()<.2)b=a;const ans=a>b?">":a<b?"<":"=";
      return {skill:"so1.ss10",sk:"So sánh số trong phạm vi 10",q:`So sánh: ${a} ⬜ ${b}`,say:`So sánh ${a} và ${b}. Chọn dấu lớn hơn, bé hơn hay bằng?`,vis:{t:"cmp",e,a,b},mech:"bubble",ans,ch:[">","<","="],ex:`${a} ${ans} ${b}`};},
    ()=>{const n=R(1,9),after=Math.random()<.6,ans=after?n+1:n-1;
      return {skill:"so1.lien",sk:"Số liền trước, liền sau",q:`Số liền ${after?"sau":"trước"} của ${n} là số nào? Đi tới số đó trên tia số!`,say:`Số liền ${after?"sau":"trước"} của ${n} là số nào?`,mech:"line",line:{min:0,max:10,step:1},ans,ch:opts(ans,[n,n+2,n-2],3),ex:`Số liền ${after?"sau":"trước"} của ${n} là ${ans}.`};},
    ()=>{const c=R(1,9),u=R(1,9),ans=c*10+u;
      return {skill:"so1.chuc",sk:"Chục và đơn vị",q:`${c} chục và ${u} đơn vị là số nào?`,vis:{t:"blocks",h:0,c,u},mech:"bubble",ans,ch:opts(ans,[u*10+c,ans+10,ans-10,c+u],3),ex:`${c} chục ${u} đơn vị là ${ans}.`};},
    ()=>{let a=R(10,99),b=R(10,99);if(Math.random()<.35)b=Math.floor(a/10)*10+R(0,9);const ans=a>b?">":a<b?"<":"=";
      return {skill:"so1.ss100",sk:"So sánh số trong phạm vi 100",q:`${a} ⬜ ${b}`,say:`So sánh ${a} và ${b}`,mech:"bubble",ans,ch:[">","<","="],ex:`${a} ${ans} ${b}`};},
  ],
  2:[
    ()=>{const h=R(1,9),c=R(0,9),u=R(0,9),ans=h*100+c*10+u;
      return {skill:"so2.tram",sk:"Trăm, chục, đơn vị",q:`${h} trăm, ${c} chục và ${u} đơn vị là số nào?`,vis:{t:"blocks",h,c,u},mech:"bubble",ans,ch:opts(ans,[h*100+u*10+c,h*10+c*10+u,ans+100,ans-1],4),ex:`Số ${ans}.`};},
    ()=>{let a=R(100,999),b=R(100,999);if(Math.random()<.4)b=Math.floor(a/100)*100+R(0,99);const ans=a>b?">":a<b?"<":"=";
      return {skill:"so2.ss1000",sk:"So sánh số trong phạm vi 1000",q:`${a} ⬜ ${b}`,say:`So sánh ${a} và ${b}`,mech:"bubble",ans,ch:[">","<","="],ex:`${a} ${ans} ${b}`};},
    ()=>{const n=R(104,995),after=Math.random()<.5,ans=after?n+1:n-1;
      return {skill:"so2.lien",sk:"Số liền trước, liền sau (đến 1000)",q:`Đi tới số liền ${after?"sau":"trước"} của ${n}!`,mech:"line",line:{min:n-4,max:n+4,step:1},ans,ch:opts(ans,[n,n+2,n-2],3),ex:`Số liền ${after?"sau":"trước"} của ${n} là ${ans}.`};},
    ()=>{const st=new Set();while(st.size<4)st.add(R(100,999));const a=shuffle([...st]);const big=Math.random()<.5,ans=big?Math.max(...a):Math.min(...a);
      return {skill:"so2.lonnhat",sk:"Tìm số lớn nhất, bé nhất",q:`Số nào ${big?"lớn":"bé"} nhất?`,vis:{t:"big",s:a.join("   ")},mech:"bubble",ans,ch:a,ex:`${ans} là số ${big?"lớn":"bé"} nhất.`};},
    ()=>{const n=R(101,999),ans=n,w=readVi(n);
      return {skill:"so2.doc",sk:"Đọc, viết số có ba chữ số",q:`Số "${w}" viết là?`,say:`Số ${w} viết là số nào?`,mech:"bubble",ans,ch:opts(ans,[Number(String(n).split("").reverse().join("")),n+10,n-10,n+1],4),ex:`${w}: ${n}`};},
  ],
  3:[
    ()=>{const n=R(10000,99999),s=String(n),P=[["chục nghìn",0],["nghìn",1],["trăm",2],["chục",3],["đơn vị",4]],[nm,i]=pick(P),ans=+s[i];
      return {skill:"so3.hang",sk:"Hàng của chữ số (đến 100 000)",q:`Trong số ${N(n)}, chữ số hàng ${nm} là chữ số nào?`,mech:"bubble",ans,ch:opts(ans,s.split("").map(Number),4),ex:`Hàng ${nm} của ${N(n)} là ${ans}.`};},
    ()=>{let n=R(11,99);if(n%10===0)n++;const lo=Math.floor(n/10)*10,ans=n%10>=5?lo+10:lo;
      return {skill:"so3.lamtron",sk:"Làm tròn số đến hàng chục",q:`Làm tròn ${n} đến hàng chục. Đi tới số tròn chục gần ${n} nhất!`,say:`Làm tròn số ${n} đến hàng chục`,mech:"line",line:{min:lo,max:lo+10,step:1,mark:n},ans,ch:[lo,lo+10],ex:`${n} làm tròn đến hàng chục là ${ans}.`,hint:"Chữ số hàng đơn vị từ 5 trở lên thì làm tròn lên."};},
    ()=>{const n=R(1,20),rev=Math.random()<.5;
      if(rev)return {skill:"so3.lama",sk:"Số La Mã",q:`Số ${n} viết bằng số La Mã là?`,mech:"bubble",ans:roman(n),ch:opts(roman(n),[roman(Math.max(1,n-1)),roman(Math.min(20,n+1)),roman(n).split("").reverse().join(""),roman(Math.min(20,n+5))],4),ex:`${n} = ${roman(n)}`};
      return {skill:"so3.lama",sk:"Số La Mã",q:`Số La Mã ${roman(n)} là số mấy?`,mech:n<=10?"finger":"bubble",ans:n,ch:opts(n,near(n),4),ex:`${roman(n)} = ${n}`};},
    ()=>{let a=R(10000,99999),b=R(10000,99999);if(Math.random()<.5)b=Math.floor(a/1000)*1000+R(0,999);const ans=a>b?">":a<b?"<":"=";
      return {skill:"so3.ss",sk:"So sánh số (đến 100 000)",q:`${N(a)} ⬜ ${N(b)}`,say:`So sánh ${a} và ${b}`,mech:"bubble",ans,ch:[">","<","="],ex:`${N(a)} ${ans} ${N(b)}`};},
    ()=>{const n=R(1001,9999)+(Math.random()<.4?0:R(0,9)*10000),w=readVi(n);
      return {skill:"so3.doc",sk:"Đọc, viết số (đến 100 000)",q:`"${w}" viết là?`,say:`Số ${w} viết là số nào?`,mech:"bubble",ans:N(n),ch:opts(N(n),[N(n+1000),N(n-100),N(Number(String(n).replace(/0/,"")||1)),N(n*10)],4),ex:`${w}: ${N(n)}`};},
  ],
  4:[
    ()=>{const H=["đơn vị","chục","trăm","nghìn","chục nghìn","trăm nghìn","triệu"];let n,s,i,d;
      do{n=R(1000000,9999999);s=String(n);i=R(0,6);d=s[s.length-1-i];}while(s.split(d).length!==2);
      return {skill:"so4.hang",sk:"Hàng và lớp (lớp triệu)",q:`Chữ số ${d} trong số ${N(n)} thuộc hàng nào?`,mech:"bubble",ans:"Hàng "+H[i],ch:opts("Hàng "+H[i],H.filter((x,k)=>Math.abs(k-i)<=2).map(x=>"Hàng "+x),4),ex:`Chữ số ${d} ở hàng ${H[i]}.`};},
    ()=>{const n=R(1000,9999)*1000+R(0,9)*100,ans=Math.round(n/100000)*100000;
      return {skill:"so4.lamtron",sk:"Làm tròn đến hàng trăm nghìn",q:`Làm tròn ${N(n)} đến hàng trăm nghìn.`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(ans+100000),N(ans-100000),N(Math.round(n/10000)*10000)],4),ex:`${N(n)} ≈ ${N(ans)}`};},
    ()=>{const even=Math.random()<.5,st=new Set();while(st.size<3)st.add(R(100,999)*2+(even?1:0));const base=[...st],ans=even?R(100,999)*2:R(100,999)*2+1;
      return {skill:"so4.chanle",sk:"Số chẵn, số lẻ",q:`Số nào là số ${even?"chẵn":"lẻ"}?`,mech:"bubble",ans,ch:shuffle([ans,...base]),ex:`${ans} là số ${even?"chẵn":"lẻ"}.`,hint:"Số chẵn có chữ số tận cùng là 0, 2, 4, 6, 8."};},
    ()=>{const a=R(3,60),d=pick([3,4,6,7,9,11,12,15,25]),s=[a,a+d,a+2*d,a+3*d],ans=a+4*d;
      return {skill:"so4.dayso",sk:"Quy luật dãy số",q:`Số tiếp theo của dãy: ${s.join(", ")}, ... ?`,mech:"bubble",ans,ch:opts(ans,[ans+1,ans-1,ans+d,a+3*d+1],4),ex:`Mỗi số hơn số trước ${d} đơn vị.`};},
    ()=>{const n=R(1,9)*1000000+R(0,999)*1000+R(0,999),w=readVi(n);
      return {skill:"so4.doc",sk:"Đọc, viết số có nhiều chữ số",q:`"${w}" viết là?`,say:`Số ${w} viết là số nào?`,mech:"bubble",ans:N(n),ch:opts(N(n),[N(n+1000),N(n*10),N(Math.floor(n/10)),N(n+100000)],4),ex:`${N(n)}`};},
  ],
  5:[
    ()=>{const x=R(101,999)/100,s=N(x),dec=s.split(",")[1]||"0",want=Math.random()<.5,ans=want?+dec[0]:(+(dec[1]||0));
      return {skill:"so5.tp",sk:"Hàng của số thập phân",q:`Trong số ${s}, chữ số hàng ${want?"phần mười":"phần trăm"} là?`,mech:"bubble",ans,ch:opts(ans,[Math.floor(x),+dec[0],+(dec[1]||0),R(0,9)],4),ex:`${s}: hàng phần mười là ${dec[0]}, hàng phần trăm là ${dec[1]||0}.`};},
    ()=>{const a=R(10,99)/10;let b=pick([r3(a+R(1,9)/100),r3(a-R(1,9)/100),r3(Math.floor(a)+R(1,9)/10),a]);if(b<0)b=a;const ans=a>b?">":a<b?"<":"=";
      return {skill:"so5.ss",sk:"So sánh số thập phân",q:`${N(a)} ⬜ ${N(b)}`,say:`So sánh ${N(a)} và ${N(b)}`,mech:"bubble",ans,ch:[">","<","="],ex:`${N(a)} ${ans} ${N(b)}`,hint:"So sánh phần nguyên trước, rồi tới hàng phần mười, phần trăm."};},
    ()=>{const x=R(1,9)/10;
      return {skill:"so5.tiaso",sk:"Số thập phân trên tia số",q:`Đi tới số ${N(x)} trên tia số!`,mech:"line",line:{min:0,max:1,step:.1},ans:x,ch:opts(N(x),[N(r3(x+.1)),N(r3(Math.max(.1,x-.1))),N(x*10)],3),ex:`${N(x)} = ${Math.round(x*10)}/10`};},
    ()=>{const x=R(1001,9999)/100,ans=Math.round(x);
      return {skill:"so5.lamtron",sk:"Làm tròn số thập phân",q:`Làm tròn ${N(x)} đến số tự nhiên gần nhất.`,mech:"bubble",ans,ch:opts(ans,[Math.floor(x),Math.ceil(x),ans+1,ans-1],3),ex:`${N(x)} ≈ ${ans}`};},
    ()=>{const d=pick([10,100]),n=R(1,d===10?9:99),ans=N(n/d);
      return {skill:"so5.pstp",sk:"Phân số thập phân ↔ số thập phân",q:`${F(n,d)} viết thành số thập phân là?`,mech:"bubble",ans,ch:opts(ans,[N(n/(d*10)),N(n/(d/10)),N(n)+","+d],4),ex:`${F(n,d)} = ${ans}`};},
  ]
};

/* ============================================================
   2. PHỐ CỘNG TRỪ
   ============================================================ */
const congtru={
  1:[
    ()=>{const [e,nm]=obj(),a=R(1,8),b=R(1,10-a),ans=a+b;
      return {skill:"ct1.cong10",sk:"Phép cộng trong phạm vi 10",q:`${a} + ${b} = ?`,say:`${a} cộng ${b} bằng mấy?`,vis:{t:"groups",e,a,b,op:"+"},mech:"finger",ans,ch:opts(ans,near(ans),3),ex:`${a} + ${b} = ${ans}`};},
    ()=>{const [e]=obj(),a=R(3,10),b=R(1,a-1),ans=a-b;
      return {skill:"ct1.tru10",sk:"Phép trừ trong phạm vi 10",q:`${a} − ${b} = ?`,say:`${a} trừ ${b} bằng mấy?`,vis:{t:"objs",e,n:a,cross:b},mech:"finger",ans,ch:opts(ans,near(ans),3),ex:`${a} − ${b} = ${ans}`};},
    ()=>{const [e,nm]=pick(OBJ.slice(0,8)),have=R(2,8),ans=10-have;
      return {skill:"ct1.du10",sk:"Gộp cho đủ 10",q:`Giỏ có ${have} ${nm}. Gom thêm cho đủ 10!`,mech:"gather",gather:{have,target:10,e},ans,ch:opts(ans,near(ans),3),ex:`${have} + ${ans} = 10`};},
    ()=>{const [a1,who,g1,goal]=pick(ANIM),from=R(1,9),b=R(2,5),to=from+b;
      return {skill:"ct1.causo",sk:"Đếm thêm trên tia số",q:`${who} ở số ${from}, ${goal} ở số ${to}. Bước tại chỗ để đưa ${who} tới ${goal}!`,mech:"step",step:{from,to,who:a1,goal:g1,min:0,max:Math.max(12,to+2)},ans:b,ch:opts(b,near(b),3),ex:`${from} + ${b} = ${to}`};},
    ()=>{const t1=R(1,7),u1=R(0,8),t2=R(1,9-t1),u2=R(0,9-u1),a=t1*10+u1,bb=Math.random()<.4?u2||1:t2*10+u2,ans=a+bb;
      return {skill:"ct1.cong100",sk:"Cộng trong phạm vi 100 (không nhớ)",q:`${a} + ${bb} = ?`,mech:"bubble",ans,ch:opts(ans,[ans+10,ans-10,ans+1,ans-1],4),ex:`${a} + ${bb} = ${ans}`,hint:"Cộng đơn vị với đơn vị, chục với chục."};},
    ()=>{const t=R(3,9),u=R(3,9),a=t*10+u,b=R(1,t-1)*10+R(0,u),ans=a-b;
      return {skill:"ct1.tru100",sk:"Trừ trong phạm vi 100 (không nhớ)",q:`${a} − ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[ans+10,ans-10,ans+1,ans-1],4),ex:`${a} − ${b} = ${ans}`};},
  ],
  2:[
    ()=>{let a,b;do{a=R(15,79);b=R(12,99-a);}while((a%10)+(b%10)<10);const ans=a+b;
      return {skill:"ct2.congnho",sk:"Cộng có nhớ trong phạm vi 100",q:`${a} + ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[ans-10,ans+10,ans-1,ans+1],4),ex:`${a} + ${b} = ${ans}`,hint:"Đơn vị cộng lại quá 10 thì nhớ 1 sang hàng chục."};},
    ()=>{let a,b;do{a=R(31,99);b=R(12,a-10);}while((a%10)>=(b%10));const ans=a-b;
      return {skill:"ct2.trunho",sk:"Trừ có nhớ trong phạm vi 100",q:`${a} − ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[ans+10,ans-10,ans+1,ans-1],4),ex:`${a} − ${b} = ${ans}`,hint:"Đơn vị không trừ được thì mượn 1 chục."};},
    ()=>{const a=R(12,60),ans=R(8,39),c=a+ans;
      return {skill:"ct2.thieu",sk:"Tìm số còn thiếu",q:`${a} + ? = ${c}`,say:`${a} cộng mấy bằng ${c}?`,mech:"bubble",ans,ch:opts(ans,[c+a,ans+10,ans-1,ans+1],4),ex:`${c} − ${a} = ${ans}`,hint:`Lấy ${c} trừ đi ${a}.`};},
    ()=>{const a=R(120,650),b=R(110,999-a),ans=a+b,sub=Math.random()<.5;
      if(sub)return {skill:"ct2.tru1000",sk:"Trừ trong phạm vi 1000",q:`${ans} − ${b} = ?`,mech:"bubble",ans:a,ch:opts(a,[a+10,a-10,a+100,a+1],4),ex:`${ans} − ${b} = ${a}`};
      return {skill:"ct2.cong1000",sk:"Cộng trong phạm vi 1000",q:`${a} + ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[ans+10,ans-10,ans-100,ans+1],4),ex:`${a} + ${b} = ${ans}`};},
    ()=>{const [a1,who,g1,goal]=pick(ANIM),from=R(10,20),b=R(2,6),to=from-b;
      return {skill:"ct2.lui",sk:"Đếm lùi trên tia số",q:`${who} ở số ${from}, ${goal} ở số ${to}. Bước để ${who} đi LÙI về ${goal}!`,mech:"step",step:{from,to,who:a1,goal:g1,min:Math.max(0,to-3),max:from+3},ans:b,ch:opts(b,near(b),3),ex:`${from} − ${b} = ${to}`};},
  ],
  3:[
    ()=>{const a=R(10000,60000),b=R(1000,39999),ans=a+b;
      return {skill:"ct3.cong",sk:"Cộng các số (đến 100 000)",q:`${N(a)} + ${N(b)} = ?`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(ans-1000),N(ans+10),N(ans-100),N(ans+1000)],4),ex:`= ${N(ans)}`};},
    ()=>{const b=R(1000,39999),ans=R(10000,59999),a=ans+b;
      return {skill:"ct3.tru",sk:"Trừ các số (đến 100 000)",q:`${N(a)} − ${N(b)} = ?`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(ans+1000),N(ans-10),N(ans+100),N(ans-1000)],4),ex:`= ${N(ans)}`};},
    ()=>{const a=R(20,90),b=R(10,60),c=R(5,a+b-1),ans=a+b-c;
      return {skill:"ct3.bieuthuc",sk:"Tính giá trị biểu thức",q:`${a} + ${b} − ${c} = ?`,mech:"bubble",ans,ch:opts(ans,[a+b+c,ans+10,ans-10,a-b+c],4),ex:`${a} + ${b} = ${a+b}; ${a+b} − ${c} = ${ans}`,hint:"Chỉ có cộng trừ thì tính lần lượt từ trái sang phải."};},
    ()=>{const k=R(0,2),a=R(100,800),x=R(100,800);
      const P=[[`x + ${a} = ${x+a}`,`x = ${x+a} − ${a}`],[`x − ${a} = ${x}`,`x = ${x} + ${a}`],[`${x+a} − x = ${a}`,`x = ${x+a} − ${a}`]];
      const ans=k===1?x+a:x;
      return {skill:"ct3.timx",sk:"Tìm thành phần chưa biết",q:`Tìm x: ${P[k][0]}`,mech:"bubble",ans,ch:opts(ans,[ans+a,Math.abs(ans-a),ans+10,ans-100],4),ex:P[k][1]+` = ${ans}`};},
    ()=>{const t=R(1200,4800),s=R(300,t-200),ans=t-s;
      return {skill:"ct3.loivan",sk:"Bài toán có lời văn",q:`Kho có ${N(t)} kg gạo, đã bán ${N(s)} kg. Kho còn lại bao nhiêu ki-lô-gam gạo?`,mech:"bubble",ans:N(ans)+" kg",ch:opts(N(ans)+" kg",[N(t+s)+" kg",N(ans+100)+" kg",N(ans-10)+" kg"],4),ex:`${N(t)} − ${N(s)} = ${N(ans)} (kg)`};},
  ],
  4:[
    ()=>{const a=R(100000,4999999),b=R(100000,4999999),ans=a+b;
      return {skill:"ct4.cong",sk:"Cộng số có nhiều chữ số",q:`${N(a)} + ${N(b)} = ?`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(ans-10000),N(ans+1000),N(ans-100),N(ans+100000)],4),ex:`= ${N(ans)}`};},
    ()=>{const b=R(100000,999999),ans=R(100000,4999999),a=ans+b;
      return {skill:"ct4.tru",sk:"Trừ số có nhiều chữ số",q:`${N(a)} − ${N(b)} = ?`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(ans+10000),N(ans-1000),N(ans+100),N(ans-100000)],4),ex:`= ${N(ans)}`};},
    ()=>{const a=R(11,89),c=100-a,b=R(101,899),ans=a+b+c;
      return {skill:"ct4.tinhnhanh",sk:"Tính nhanh (giao hoán, kết hợp)",q:`Tính nhanh: ${a} + ${b} + ${c}`,mech:"bubble",ans,ch:opts(ans,[ans+10,ans-100,ans+1,ans+100],4),ex:`(${a} + ${c}) + ${b} = 100 + ${b} = ${ans}`,hint:`Ghép ${a} với ${c} được số tròn trăm.`};},
    ()=>{const big=R(30,90),small=R(10,big-5),S=big+small,D=big-small,wantBig=Math.random()<.5,ans=wantBig?big:small;
      return {skill:"ct4.tonghieu",sk:"Tìm hai số khi biết tổng và hiệu",q:`Tổng hai số là ${S}, hiệu là ${D}. Số ${wantBig?"lớn":"bé"} là?`,mech:"bubble",ans,ch:opts(ans,[wantBig?small:big,S-D,(S+D),Math.floor(S/2)],4),ex:wantBig?`(${S} + ${D}) : 2 = ${big}`:`(${S} − ${D}) : 2 = ${small}`,hint:"Số lớn = (Tổng + Hiệu) : 2; Số bé = (Tổng − Hiệu) : 2."};},
  ],
  5:[
    ()=>{const a=R(101,999)/100,b=R(11,99)/10,ans=N(r3(a+b));
      return {skill:"ct5.tpcong",sk:"Cộng số thập phân",q:`${N(a)} + ${N(b)} = ?`,mech:"bubble",ans,ch:opts(ans,[N(r3(a+b/10)),N(r3(a+b+1)),N(r3(a+b-.1)),N(r3(a*10+b))],4),ex:`${N(a)} + ${N(b)} = ${ans}`,hint:"Đặt tính thẳng hàng dấu phẩy."};},
    ()=>{const b=R(11,99)/10,x=R(101,999)/100,a=r3(x+b),ans=N(x);
      return {skill:"ct5.tptru",sk:"Trừ số thập phân",q:`${N(a)} − ${N(b)} = ?`,mech:"bubble",ans,ch:opts(ans,[N(r3(x+.1)),N(r3(x-1)),N(r3(a-b/10)),N(r3(x+1))],4),ex:`${N(a)} − ${N(b)} = ${ans}`};},
    ()=>{const a=R(21,99)/10,b=R(11,99)/10,c=R(1,Math.floor(a+b-1)),ans=N(r3(a+b-c));
      return {skill:"ct5.tpbt",sk:"Biểu thức số thập phân",q:`${N(a)} + ${N(b)} − ${c} = ?`,mech:"bubble",ans,ch:opts(ans,[N(r3(a+b+c)),N(r3(a+b-c+1)),N(r3(a+b-c-.1))],4),ex:`= ${ans}`};},
    ()=>{const a=R(205,595)/10,b=R(105,a*10-50)/10,ans=N(r3(a-b));
      return {skill:"ct5.loivan",sk:"Bài toán thập phân có lời văn",q:`Bao gạo nặng ${N(a)} kg. Đã lấy ra ${N(b)} kg. Bao còn lại bao nhiêu ki-lô-gam?`,mech:"bubble",ans:ans+" kg",ch:opts(ans+" kg",[N(r3(a+b))+" kg",N(r3(a-b+1))+" kg",N(r3(a-b-.1))+" kg"],4),ex:`${N(a)} − ${N(b)} = ${ans} (kg)`};},
  ]
};

/* ============================================================
   3. PHỐ NHÂN CHIA — nhóm bằng nhau, bảng nhân chia, chia có dư
   ============================================================ */
const nhanchia={
  1:[
    ()=>{const [e,nm]=pick([["🍎","quả táo"],["⭐","ngôi sao"],["🍓","quả dâu"]]),g=pick([2,2,5,10]),k=R(2,g===10?4:5);
      return {skill:"nc1.demnhom",sk:"Đếm theo nhóm (2, 5, 10)",q:`Mỗi lần nhảy hái được ${g} ${nm}. Nhảy cho đủ ${g*k} ${nm} nhé!`,mech:"jump",jump:{g,e,target:g*k},ans:k,ch:opts(k,near(k),3),ex:`${Array(k).fill(g).join(" + ")} = ${g*k}`};},
    ()=>{const m=R(2,5),[e,nm]=pick([["🍪","cái bánh"],["🍬","viên kẹo"],["🍓","quả dâu"]]);
      return {skill:"nc1.chiadeu",sk:"Chia đều đồ vật",q:`Chia đều ${2*m} ${nm} cho 2 bạn!`,mech:"share",share:{total:2*m,k:2,e},ans:m,ch:opts(m,near(m),3),ex:`Mỗi bạn được ${m} ${nm}.`};},
    ()=>{const g=pick([2,5,10]),s=R(1,3),seq=[s*g,(s+1)*g,(s+2)*g],ans=(s+3)*g;
      return {skill:"nc1.demthem",sk:"Đếm thêm 2, 5, 10",q:`Đếm thêm ${g}: ${seq.join(", ")}, ... ?`,mech:"bubble",ans,ch:opts(ans,[ans+1,ans-1,ans+g],3),ex:`${seq.join(", ")}, ${ans}`};},
  ],
  2:[
    ()=>{const a=pick([2,5]),b=R(1,10),ans=a*b,[e]=obj();
      return {skill:"nc2.nhan",sk:"Bảng nhân 2, bảng nhân 5",q:`${a} × ${b} = ?`,say:`${a} nhân ${b} bằng mấy?`,vis:b<=6?{t:"rows",g:a,k:b,e}:null,mech:"bubble",ans,ch:opts(ans,[ans+a,ans-a,a+b,ans+1],4),ex:`${a} × ${b} = ${ans}`};},
    ()=>{const a=pick([2,5]),b=R(1,10),n=a*b;
      return {skill:"nc2.chia",sk:"Bảng chia 2, bảng chia 5",q:`${n} : ${a} = ?`,say:`${n} chia ${a} bằng mấy?`,mech:b<=10?"finger":"bubble",ans:b,ch:opts(b,near(b),3),ex:`${n} : ${a} = ${b}`};},
    ()=>{const g=pick([2,5]),k=R(2,6);
      return {skill:"nc2.vuoncay",sk:"Phép nhân là cộng các số bằng nhau",q:`Mỗi lần nhảy trồng được ${g} cây. Cần trồng ${g*k} cây: nhảy mấy lần thì đủ?`,mech:"jump",jump:{g,e:"🌳",target:g*k},ans:k,ch:opts(k,near(k),3),ex:`${g} × ${k} = ${g*k}`};},
    ()=>{const k=pick([2,2,5]),m=k===5?R(1,3):R(2,6);
      return {skill:"nc2.chiabanh",sk:"Chia thành các phần bằng nhau",q:`Chia đều ${k*m} cái bánh vào ${k} đĩa!`,mech:"share",share:{total:k*m,k,e:"🍪"},ans:m,ch:opts(m,near(m),3),ex:`${k*m} : ${k} = ${m}`};},
  ],
  3:[
    ()=>{const a=R(2,9),b=R(2,9),ans=a*b;
      return {skill:"nc3.nhan",sk:"Bảng nhân 2 – 9",q:`${a} × ${b} = ?`,say:`${a} nhân ${b} bằng mấy?`,mech:"bubble",ans,ch:opts(ans,[ans+a,ans-b,ans+b,a+b],4),ex:`${a} × ${b} = ${ans}`};},
    ()=>{const a=R(2,9),b=R(2,9),n=a*b;
      return {skill:"nc3.chia",sk:"Bảng chia 2 – 9",q:`${n} : ${a} = ?`,mech:b<=10?"finger":"bubble",ans:b,ch:opts(b,near(b),3),ex:`${n} : ${a} = ${b}`};},
    ()=>{const k=R(3,4),m=R(2,3),r=R(1,k-1),total=k*m+r;
      return {skill:"nc3.chiadu",sk:"Phép chia có dư",q:`Chia đều ${total} cái bánh vào ${k} đĩa. Bánh thừa để lại!`,mech:"share",share:{total,k,e:"🍪"},ans:`${m} dư ${r}`,ch:opts(`${m} dư ${r}`,[`${m+1} dư ${r}`,`${m} dư ${r+1}`,`${m-1} dư ${r+k}`],4),ex:`${total} : ${k} = ${m} (dư ${r})`,hint:"Số dư luôn bé hơn số chia."};},
    ()=>{const a=R(102,329),b=R(2,3),ans=a*b;
      return {skill:"nc3.nhan1",sk:"Nhân với số có một chữ số",q:`${a} × ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[ans+10,ans-b,ans+100,a+b],4),ex:`${a} × ${b} = ${ans}`};},
    ()=>{const up=Math.random()<.5,a=R(3,9),k=R(2,6);
      if(up)return {skill:"nc3.gap",sk:"Gấp lên, giảm đi một số lần",q:`Gấp ${a} lên ${k} lần được bao nhiêu?`,mech:"bubble",ans:a*k,ch:opts(a*k,[a+k,a*k+a,a*k-k],4),ex:`${a} × ${k} = ${a*k}`};
      return {skill:"nc3.gap",sk:"Gấp lên, giảm đi một số lần",q:`Giảm ${a*k} đi ${k} lần được bao nhiêu?`,mech:a<=10?"finger":"bubble",ans:a,ch:opts(a,[a*k-k,a+1,k],4),ex:`${a*k} : ${k} = ${a}`};},
  ],
  4:[
    ()=>{const a=R(12,99),b=R(11,39),ans=a*b;
      return {skill:"nc4.nhan2",sk:"Nhân với số có hai chữ số",q:`${a} × ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[ans+a,ans-10*a,ans+10,a*(b%10)+a],4),ex:`${a} × ${b} = ${ans}`};},
    ()=>{const d=R(3,9),q=R(112,999),n=d*q;
      return {skill:"nc4.chia",sk:"Chia cho số có một chữ số",q:`${N(n)} : ${d} = ?`,mech:"bubble",ans:q,ch:opts(q,[q+10,q-1,q+100,q*10],4),ex:`${N(n)} : ${d} = ${q}`};},
    ()=>{const k=R(3,4),avg=R(12,48),xs=[];let s=0;for(let i=0;i<k-1;i++){const v=avg+R(-8,8);xs.push(v);s+=v;}xs.push(avg*k-s);
      return {skill:"nc4.tbc",sk:"Trung bình cộng",q:`Trung bình cộng của ${xs.join("; ")} là?`,mech:"bubble",ans:avg,ch:opts(avg,[avg*k,avg+1,avg-2,avg+k],4),ex:`(${xs.join(" + ")}) : ${k} = ${avg}`,hint:"Cộng tất cả lại rồi chia cho số các số hạng."};},
    ()=>{const b=R(3,9)*(Math.random()<.5?1:11),ans=100*b;
      return {skill:"nc4.tinhnhanh",sk:"Tính nhanh phép nhân",q:`Tính nhanh: 25 × ${b} × 4`,mech:"bubble",ans,ch:opts(ans,[ans/10,ans+100,25*b,ans*10],4),ex:`(25 × 4) × ${b} = 100 × ${b} = ${ans}`};},
  ],
  5:[
    ()=>{const x=R(101,999)/100,k=pick([10,100,1000]),mul=Math.random()<.6,ans=N(r3(mul?x*k:x/k));
      return {skill:"nc5.x10",sk:"Nhân, chia số thập phân với 10, 100, 1000",q:`${N(x)} ${mul?"×":":"} ${N(k)} = ?`,mech:"bubble",ans,ch:opts(ans,[N(r3(mul?x/k:x*k)),N(r3(mul?x*k*10:x/k/10)),N(r3(mul?x*k/10:x/k*10))],4),ex:`Dời dấu phẩy sang ${mul?"phải":"trái"} ${String(k).length-1} chữ số.`};},
    ()=>{const a=R(11,99)/10,b=R(2,9),ans=N(r3(a*b));
      return {skill:"nc5.nhan",sk:"Nhân số thập phân với số tự nhiên",q:`${N(a)} × ${b} = ?`,mech:"bubble",ans,ch:opts(ans,[N(r3(a*b*10)),N(r3(a*b/10)),N(r3(a*b+b/10))],4),ex:`${N(a)} × ${b} = ${ans}`};},
    ()=>{const b=R(2,9),q=R(11,99)/10,a=r3(q*b);
      return {skill:"nc5.chia",sk:"Chia số thập phân cho số tự nhiên",q:`${N(a)} : ${b} = ?`,mech:"bubble",ans:N(q),ch:opts(N(q),[N(r3(q*10)),N(r3(q/10)),N(r3(q+.1))],4),ex:`${N(a)} : ${b} = ${N(q)}`};},
    ()=>{const p=pick([10,20,25,50,75]),n=pick([20,40,60,80,120,200]),ans=n*p/100;
      return {skill:"nc5.pt",sk:"Tìm tỉ số phần trăm của một số",q:`${p}% của ${n} là bao nhiêu?`,mech:"bubble",ans,ch:opts(ans,[ans*2,n-ans,p,ans+5],4),ex:`${n} × ${p} : 100 = ${ans}`};},
    ()=>{const t=pick([20,25,40,50]),p=pick([10,20,25,40,50,60,75,80]),k=t*p/100;if(k%1)return nhanchia[5][3]();
      return {skill:"nc5.tiso",sk:"Tỉ số phần trăm của hai số",q:`Lớp có ${t} bạn, trong đó ${k} bạn đeo kính. Số bạn đeo kính chiếm bao nhiêu phần trăm?`,mech:"bubble",ans:p+"%",ch:opts(p+"%",[k+"%",(100-p)+"%",(p+5)+"%"],4),ex:`${k} : ${t} = ${N(p/100)} = ${p}%`};},
  ]
};

/* ============================================================
   4. PHỐ PHÂN SỐ — chia đều, một phần mấy, phân số, phần trăm
   ============================================================ */
const phanso={
  1:[
    ()=>{const m=R(2,5);
      return {skill:"ps1.chiadoi",sk:"Chia đôi công bằng",q:`Chia ${2*m} viên kẹo thành 2 phần bằng nhau!`,mech:"share",share:{total:2*m,k:2,e:"🍬"},ans:m,ch:opts(m,near(m),3),ex:`Mỗi phần ${m} viên.`};},
    ()=>{const ok=R(0,2);
      return {skill:"ps1.hinhdoi",sk:"Nhận biết hình chia đôi đều",q:`Hình nào được chia thành 2 phần BẰNG NHAU?`,vis:{t:"halves",ok},mech:"bubble",ans:"ABC"[ok],ch:["A","B","C"],ex:`Hình ${"ABC"[ok]} có hai phần bằng nhau.`};},
    ()=>{const m=R(2,5),[e,nm]=pick([["🍬","viên kẹo"],["🍎","quả táo"],["⭐","ngôi sao"]]);
      return {skill:"ps1.nua",sk:"Một nửa",q:`Một nửa của ${2*m} ${nm} là mấy ${nm}?`,vis:{t:"objs",e,n:2*m},mech:"finger",ans:m,ch:opts(m,near(m),3),ex:`${2*m} chia đôi được ${m}.`};},
  ],
  2:[
    ()=>{const d=R(2,5),sh=pick(["circle","bar","rect"]);
      return {skill:"ps2.nhanbiet",sk:"Nhận biết 1/2, 1/3, 1/4, 1/5",q:`Phần tô màu là một phần mấy của hình?`,vis:{t:"frac",n:1,d,sh},mech:"bubble",ans:F(1,d),ch:shuffle(["1/2","1/3","1/4","1/5"]),ex:`Hình chia ${d} phần bằng nhau, tô 1 phần: ${F(1,d)}`};},
    ()=>{const d=pick([2,3,4,5]),m=R(1,3),n=d*m;
      return {skill:"ps2.motphan",sk:"Tìm một phần mấy của một số",q:`${F(1,d)} của ${n} là bao nhiêu?`,vis:{t:"objs",e:"🍓",n},mech:"finger",ans:m,ch:opts(m,near(m),3),ex:`${n} : ${d} = ${m}`};},
    ()=>{const k=3,m=R(2,4);
      return {skill:"ps2.chiaphan",sk:"Chia thành các phần bằng nhau",q:`Chia ${k*m} viên bi thành ${k} phần bằng nhau!`,mech:"share",share:{total:k*m,k,e:"🔵"},ans:m,ch:opts(m,near(m),3),ex:`${F(1,k)} của ${k*m} là ${m}.`};},
  ],
  3:[
    ()=>{const d=R(2,9),m=R(2,9),n=d*m;
      return {skill:"ps3.motphan",sk:"Tìm một phần mấy của một số",q:`${F(1,d)} của ${n} là bao nhiêu?`,mech:m<=10?"finger":"bubble",ans:m,ch:opts(m,[n-d,d,m+1,m-1],4),ex:`${n} : ${d} = ${m}`};},
    ()=>{const d=R(2,8),sh=pick(["circle","bar"]);
      return {skill:"ps3.tomau",sk:"Một phần mấy qua hình vẽ",q:`Đã tô màu vào một phần mấy của hình?`,vis:{t:"frac",n:1,d,sh},mech:"bubble",ans:F(1,d),ch:opts(F(1,d),[F(1,d+1),F(1,Math.max(2,d-1)),F(d,1),F(1,d+2)],4),ex:`Chia ${d} phần, tô 1 phần.`};},
    ()=>{const k=R(3,4),m=R(2,3);
      return {skill:"ps3.chia",sk:"Chia thành các phần bằng nhau",q:`Chia đều ${k*m} cái bánh vào ${k} đĩa!`,mech:"share",share:{total:k*m,k,e:"🧁"},ans:m,ch:opts(m,near(m),3),ex:`${F(1,k)} của ${k*m} là ${m}.`};},
  ],
  4:[
    ()=>{const a=R(1,4),b=R(a+1,6),k=R(2,4);
      return {skill:"ps4.bangnhau",sk:"Phân số bằng nhau",q:`${F(a,b)} = ?/${b*k}`,say:`${a} phần ${b} bằng mấy phần ${b*k}?`,mech:"bubble",ans:a*k,ch:opts(a*k,[a+k,a*k+1,b*k-a,a],4),ex:`${F(a,b)} = ${F(a*k,b*k)}`};},
    ()=>{let a,b;do{a=R(1,7);b=R(a+1,9);}while(gcd(a,b)!==1);const k=R(2,5);
      return {skill:"ps4.rutgon",sk:"Rút gọn phân số",q:`Rút gọn phân số ${F(a*k,b*k)}`,mech:"bubble",ans:F(a,b),ch:opts(F(a,b),[F(b,a),F(a*k,b),F(a+1,b),F(a,b*k)],4),ex:`Chia cả tử và mẫu cho ${k}: ${F(a,b)}`};},
    ()=>{const d=R(4,12),a=R(1,d-1);let b=R(1,d-1);if(Math.random()<.2)b=a;const ans=a>b?">":a<b?"<":"=";
      return {skill:"ps4.sosanh",sk:"So sánh hai phân số cùng mẫu",q:`${F(a,d)} ⬜ ${F(b,d)}`,say:`So sánh ${a} phần ${d} và ${b} phần ${d}`,mech:"bubble",ans,ch:[">","<","="],ex:`${F(a,d)} ${ans} ${F(b,d)}`,hint:"Cùng mẫu số: tử số lớn hơn thì phân số lớn hơn."};},
    ()=>{const d=R(5,12),a=R(1,d-2),b=R(1,d-1-a),plus=Math.random()<.6;
      if(plus)return {skill:"ps4.cong",sk:"Cộng hai phân số cùng mẫu",q:`${F(a,d)} + ${F(b,d)} = ?`,mech:"bubble",ans:F(a+b,d),ch:opts(F(a+b,d),[F(a+b,2*d),F(a*b,d),F(a+b+1,d)],4),ex:`Giữ mẫu, cộng tử: ${F(a+b,d)}`};
      return {skill:"ps4.tru",sk:"Trừ hai phân số cùng mẫu",q:`${F(a+b,d)} − ${F(b,d)} = ?`,mech:"bubble",ans:F(a,d),ch:opts(F(a,d),[F(a,0+d*2),F(a+1,d),F(b,d)],4),ex:`Giữ mẫu, trừ tử: ${F(a,d)}`};},
    ()=>{const d=pick([4,5,6,8]),a=R(1,d-1);
      return {skill:"ps4.tiaso",sk:"Phân số trên tia số",q:`Đi tới phân số ${F(a,d)} trên tia số!`,mech:"line",line:{min:0,max:1,step:1/d,den:d},ans:a/d,ch:opts(F(a,d),[F(a+1,d),F(Math.max(1,a-1),d),F(d,a)],3),ex:`Chia đoạn 0–1 thành ${d} phần, lấy ${a} phần.`};},
  ],
  5:[
    ()=>{const a=pick([1,1,2,3]),b=pick([2,3,4,5]),c=pick([2,3,4,5,6].filter(x=>x!==b));const num=a*c+1*b,den=b*c,g=gcd(num,den);
      return {skill:"ps5.congkhac",sk:"Cộng hai phân số khác mẫu",q:`${F(a,b)} + ${F(1,c)} = ?`,mech:"bubble",ans:F(num/g,den/g),ch:opts(F(num/g,den/g),[F(a+1,b+c),F(a+1,den),F(num/g+1,den/g)],4),ex:`Quy đồng: ${F(a*c,den)} + ${F(b,den)} = ${F(num,den)}${g>1?" = "+F(num/g,den/g):""}`};},
    ()=>{const P=[[1,2,50],[1,4,25],[3,4,75],[1,5,20],[2,5,40],[3,10,30],[7,10,70],[1,10,10]],[a,b,p]=pick(P);
      return {skill:"ps5.phantram",sk:"Phân số ↔ tỉ số phần trăm",q:`${F(a,b)} = ?%`,mech:"bubble",ans:p+"%",ch:opts(p+"%",[(a*10)+"%",(b*10)+"%",(100-p)+"%",(a+b)+"%"],4),ex:`${F(a,b)} = ${F(p,100)} = ${p}%`};},
    ()=>{const a=R(1,9),b=R(2,9);
      return {skill:"ps5.tiso",sk:"Tỉ số của hai số",q:`Tỉ số của ${a} và ${b} là?`,mech:"bubble",ans:F(a,b),ch:opts(F(a,b),[F(b,a),F(a,a+b),F(a+b,b)],4),ex:`Tỉ số của ${a} và ${b} là ${a} : ${b} hay ${F(a,b)}`};},
    ()=>{const d=pick([10,100]),n=d===10?R(1,9):R(11,99);
      return {skill:"ps5.tp",sk:"Phân số thập phân",q:`${N(n/d)} viết thành phân số thập phân là?`,mech:"bubble",ans:F(n,d),ch:opts(F(n,d),[F(n,d*10),F(n,d/10||1),F(d,n)],4),ex:`${N(n/d)} = ${F(n,d)}`};},
  ]
};

/* ============================================================
   5. PHỐ HÌNH HỌC
   ============================================================ */
const SH={vuong:"Hình vuông",tron:"Hình tròn",tamgiac:"Hình tam giác",chunhat:"Hình chữ nhật"};
const hinh={
  1:[
    ()=>{const k=pick(Object.keys(SH));
      return {skill:"h1.ten",sk:"Nhận biết hình phẳng",q:`Đây là hình gì?`,vis:{t:"shape",k},mech:"bubble",ans:SH[k],ch:shuffle(Object.values(SH)),ex:`Đây là ${SH[k].toLowerCase()}.`};},
    ()=>{const want=pick(["tamgiac","tron","vuong"]),n=R(2,7),other=R(2,5),items=shuffle([...Array(n).fill(want),...Array(other).fill(pick(["tamgiac","tron","vuong"].filter(x=>x!==want)))]);
      return {skill:"h1.dem",sk:"Đếm hình",q:`Có bao nhiêu ${SH[want].toLowerCase()}?`,vis:{t:"shapes",items},mech:"finger",ans:n,ch:opts(n,near(n),3),ex:`Có ${n} ${SH[want].toLowerCase()}.`};},
    ()=>{const k=pick(["lapphuong","hop"]);
      return {skill:"h1.khoi",sk:"Khối lập phương, khối hộp chữ nhật",q:`Đây là khối gì?`,vis:{t:"solid",k},mech:"bubble",ans:k==="lapphuong"?"Khối lập phương":"Khối hộp chữ nhật",ch:["Khối lập phương","Khối hộp chữ nhật"],ex:""};},
  ],
  2:[
    ()=>{const segs=[R(2,6),R(2,6),R(2,6)].slice(0,R(2,3)),ans=segs.reduce((a,b)=>a+b,0);
      return {skill:"h2.gapkhuc",sk:"Độ dài đường gấp khúc",q:`Đường gấp khúc dài bao nhiêu xăng-ti-mét?`,vis:{t:"poly",segs},mech:"bubble",ans:ans+" cm",ch:opts(ans+" cm",[(ans+1)+" cm",(ans-2)+" cm",segs.length+" cm",(ans+3)+" cm"],4),ex:`${segs.join(" + ")} = ${ans} (cm)`};},
    ()=>{const n=R(2,6),segs=Array(n).fill(0).map(()=>R(2,4));
      return {skill:"h2.doan",sk:"Đếm đoạn thẳng",q:`Đường gấp khúc có mấy đoạn thẳng?`,vis:{t:"poly",segs,nolab:true},mech:"finger",ans:n,ch:opts(n,near(n),3),ex:`Có ${n} đoạn thẳng.`};},
    ()=>{const K={tru:"Khối trụ",cau:"Khối cầu",lapphuong:"Khối lập phương",hop:"Khối hộp chữ nhật"},k=pick(Object.keys(K));
      return {skill:"h2.khoi",sk:"Khối trụ, khối cầu",q:`Đây là khối gì?`,vis:{t:"solid",k},mech:"bubble",ans:K[k],ch:shuffle(Object.values(K)),ex:""};},
    ()=>{const ok=R(0,2);
      return {skill:"h2.tugiac",sk:"Nhận biết hình tứ giác",q:`Hình nào là hình tứ giác?`,vis:{t:"pick3",ok,kind:"tugiac"},mech:"bubble",ans:"ABC"[ok],ch:["A","B","C"],ex:`Hình tứ giác có 4 cạnh.`};},
  ],
  3:[
    ()=>{const deg=pick([90,90,50,130,70,110]);
      return {skill:"h3.gocvuong",sk:"Góc vuông, góc không vuông",q:`Đây là góc vuông hay góc không vuông?`,vis:{t:"angle",deg},mech:"bubble",ans:deg===90?"Góc vuông":"Góc không vuông",ch:["Góc vuông","Góc không vuông"],ex:""};},
    ()=>{const a=R(4,12),b=R(2,a-1),ans=(a+b)*2;
      return {skill:"h3.chuvi",sk:"Chu vi hình chữ nhật",q:`Hình chữ nhật dài ${a} cm, rộng ${b} cm. Chu vi là?`,vis:{t:"rect",a,b},mech:"bubble",ans:ans+" cm",ch:opts(ans+" cm",[(a*b)+" cm",(a+b)+" cm",(ans+2)+" cm"],4),ex:`(${a} + ${b}) × 2 = ${ans} (cm)`,hint:"Chu vi = (dài + rộng) × 2."};},
    ()=>{const a=R(3,9),sq=Math.random()<.5;
      if(sq)return {skill:"h3.chuvivuong",sk:"Chu vi hình vuông",q:`Hình vuông cạnh ${a} cm. Chu vi là?`,vis:{t:"rect",a,b:a},mech:"bubble",ans:(a*4)+" cm",ch:opts((a*4)+" cm",[(a*a)+" cm",(a*2)+" cm",(a+4)+" cm"],4),ex:`${a} × 4 = ${a*4} (cm)`};
      const b=R(2,a);return {skill:"h3.dientich",sk:"Diện tích hình chữ nhật, hình vuông",q:`Hình chữ nhật dài ${a} cm, rộng ${b} cm. Diện tích là?`,vis:{t:"rect",a,b,grid:true},mech:"bubble",ans:(a*b)+" cm²",ch:opts((a*b)+" cm²",[((a+b)*2)+" cm²",(a+b)+" cm²",(a*b+a)+" cm²"],4),ex:`${a} × ${b} = ${a*b} (cm²)`,hint:"Diện tích = dài × rộng."};},
    ()=>{const r=R(2,9),giveD=Math.random()<.5;
      return {skill:"h3.tron",sk:"Tâm, bán kính, đường kính",q:giveD?`Hình tròn có đường kính ${2*r} cm. Bán kính là?`:`Hình tròn có bán kính ${r} cm. Đường kính là?`,vis:{t:"circle",r,show:giveD?"d":"r"},mech:"bubble",ans:(giveD?r:2*r)+" cm",ch:opts((giveD?r:2*r)+" cm",[(giveD?4*r:r)+" cm",(r+2)+" cm",(2*r+1)+" cm"],3),ex:`Đường kính gấp đôi bán kính.`};},
  ],
  4:[
    ()=>{const k=pick(["nhon","vuong","tu","bet"]),T={nhon:"GÓC NHỌN",vuong:"GÓC VUÔNG",tu:"GÓC TÙ",bet:"GÓC BẸT"},L={nhon:"Góc nhọn",vuong:"Góc vuông",tu:"Góc tù",bet:"Góc bẹt"},D={nhon:50,vuong:90,tu:130,bet:180};
      return {skill:"h4.taogoc",sk:"Góc nhọn, vuông, tù, bẹt (bằng cơ thể)",q:`Dang hai cánh tay tạo thành ${T[k]}!`,mech:"angle",angle:{k},vis:{t:"angle",deg:D[k]},ans:L[k],ch:["Góc nhọn","Góc vuông","Góc tù","Góc bẹt"],ex:`${L[k]}: ${k==="nhon"?"bé hơn góc vuông":k==="vuong"?"bằng 90 độ":k==="tu"?"lớn hơn góc vuông, bé hơn góc bẹt":"bằng hai góc vuông"}.`};},
    ()=>{const deg=pick([35,60,90,120,150,180]),ans=deg<90?"Góc nhọn":deg===90?"Góc vuông":deg<180?"Góc tù":"Góc bẹt";
      return {skill:"h4.loaigoc",sk:"Nhận biết các loại góc",q:`Đây là góc gì?`,vis:{t:"angle",deg},mech:"bubble",ans,ch:["Góc nhọn","Góc vuông","Góc tù","Góc bẹt"],ex:""};},
    ()=>{const k=pick(["songsong","vuonggoc","cat"]),L={songsong:"Song song",vuonggoc:"Vuông góc",cat:"Cắt nhau, không vuông góc"};
      return {skill:"h4.duongthang",sk:"Hai đường thẳng song song, vuông góc",q:`Hai đường thẳng này như thế nào với nhau?`,vis:{t:"lines2",k},mech:"bubble",ans:L[k],ch:Object.values(L),ex:""};},
    ()=>{const k=pick(["binhhanh","thoi","chunhat","vuong"]),L={binhhanh:"Hình bình hành",thoi:"Hình thoi",chunhat:"Hình chữ nhật",vuong:"Hình vuông"};
      return {skill:"h4.hinh",sk:"Hình bình hành, hình thoi",q:`Đây là hình gì?`,vis:{t:"shape",k},mech:"bubble",ans:L[k],ch:shuffle(Object.values(L)),ex:""};},
  ],
  5:[
    ()=>{let a=R(4,14),h=R(3,10);if((a*h)%2)a++;const ans=a*h/2;
      return {skill:"h5.tamgiac",sk:"Diện tích hình tam giác",q:`Tam giác có đáy ${a} cm, chiều cao ${h} cm. Diện tích là?`,vis:{t:"tri",a,h},mech:"bubble",ans:ans+" cm²",ch:opts(ans+" cm²",[(a*h)+" cm²",(a+h)+" cm²",(ans+a)+" cm²"],4),ex:`${a} × ${h} : 2 = ${ans} (cm²)`,hint:"Diện tích tam giác = đáy × chiều cao : 2."};},
    ()=>{let a=R(6,14),b=R(2,a-2),h=R(2,8);if(((a+b)*h)%2)h++;const ans=(a+b)*h/2;
      return {skill:"h5.thang",sk:"Diện tích hình thang",q:`Hình thang có hai đáy ${a} cm và ${b} cm, cao ${h} cm. Diện tích là?`,vis:{t:"trap",a,b,h},mech:"bubble",ans:ans+" cm²",ch:opts(ans+" cm²",[((a+b)*h)+" cm²",(a*b)+" cm²",(ans+h)+" cm²"],4),ex:`(${a} + ${b}) × ${h} : 2 = ${ans} (cm²)`,hint:"Diện tích hình thang = (đáy lớn + đáy bé) × chiều cao : 2."};},
    ()=>{const r=R(1,6),cv=Math.random()<.5,ans=N(r3(cv?r*2*3.14:r*r*3.14));
      return {skill:"h5.tron",sk:"Chu vi, diện tích hình tròn",q:`Hình tròn bán kính ${r} cm. ${cv?"Chu vi":"Diện tích"} là?`,vis:{t:"circle",r,show:"r"},mech:"bubble",ans:ans+(cv?" cm":" cm²"),ch:opts(ans+(cv?" cm":" cm²"),[N(r3(cv?r*3.14:r*2*3.14))+(cv?" cm":" cm²"),N(r3(r*r*3.14*2))+(cv?" cm":" cm²"),N(r3(cv?r*r*3.14:r*2*3.14))+(cv?" cm":" cm²")],4),ex:cv?`${r} × 2 × 3,14 = ${ans} (cm)`:`${r} × ${r} × 3,14 = ${ans} (cm²)`,hint:"Chu vi = r × 2 × 3,14; Diện tích = r × r × 3,14."};},
    ()=>{const cube=Math.random()<.4,a=R(2,8),b=cube?a:R(2,7),c=cube?a:R(2,6),ans=a*b*c;
      return {skill:"h5.thetich",sk:"Thể tích hình hộp chữ nhật, lập phương",q:cube?`Hình lập phương cạnh ${a} cm. Thể tích là?`:`Hình hộp chữ nhật dài ${a} cm, rộng ${b} cm, cao ${c} cm. Thể tích là?`,vis:{t:"box",a,b,c},mech:"bubble",ans:ans+" cm³",ch:opts(ans+" cm³",[(a*b+c)+" cm³",((a+b)*2*c)+" cm³",(a*b)+" cm³",(ans+a)+" cm³"],4),ex:cube?`${a} × ${a} × ${a} = ${ans} (cm³)`:`${a} × ${b} × ${c} = ${ans} (cm³)`};},
  ]
};

/* ============================================================
   6. PHỐ ĐO LƯỜNG — độ dài, khối lượng, dung tích, thời gian, tiền
   ============================================================ */
const THU=["Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy","Chủ Nhật"];
const gioTxt=(h,m)=>m===0?`${h} giờ`:`${h} giờ ${m} phút`;
const domo={
  1:[
    ()=>{const h=R(1,12);
      return {skill:"d1.gio",sk:"Xem giờ đúng",q:`Đồng hồ chỉ mấy giờ?`,vis:{t:"clock",h,m:0},mech:h<=10?"finger":"bubble",ans:h,ch:opts(h,[h===12?1:h+1,h===1?12:h-1,(h+6)%12||12],3),ex:`${h} giờ đúng.`,hint:"Kim ngắn chỉ giờ, kim dài chỉ số 12 là giờ đúng."};},
    ()=>{let a=R(3,9),b=R(3,9);while(b===a)b=R(3,9);const longer=Math.random()<.5,ans=(longer?a>b:a<b)?"Bút đỏ":"Bút xanh";
      return {skill:"d1.daingan",sk:"Dài hơn, ngắn hơn",q:`Bút nào ${longer?"dài":"ngắn"} hơn?`,vis:{t:"pencils",a,b},mech:"bubble",ans,ch:["Bút đỏ","Bút xanh"],ex:""};},
    ()=>{const n=R(3,10);
      return {skill:"d1.cm",sk:"Đo độ dài bằng xăng-ti-mét",q:`Chiếc bút chì dài mấy xăng-ti-mét?`,vis:{t:"ruler",n},mech:"finger",ans:n,ch:opts(n,near(n),3),ex:`Bút dài ${n} cm.`};},
    ()=>{const i=R(0,6),k=pick([1,1,-1]),ans=THU[(i+k+7)%7];
      return {skill:"d1.thu",sk:"Các ngày trong tuần",q:`Hôm nay là ${THU[i]}. ${k>0?"Ngày mai":"Hôm qua"} là thứ mấy?`,mech:"bubble",ans,ch:opts(ans,[THU[i],THU[(i+2)%7],THU[(i+5)%7]],3),ex:`${k>0?"Ngày mai":"Hôm qua"} là ${ans}.`};},
  ],
  2:[
    ()=>{const P=[["1 m","dm",10],["1 dm","cm",10],["1 m","cm",100],["1 km","m",1000]],[f,u,v]=pick(P),k=R(1,9),ans=k*v;
      return {skill:"d2.doi",sk:"Đổi đơn vị đo độ dài",q:`${k}${f.slice(1)} = ? ${u}`,mech:"bubble",ans,ch:opts(ans,[k,k*v*10,k*v/10,k+v],4),ex:`${f} = ${v} ${u} nên ${k}${f.slice(1)} = ${ans} ${u}`};},
    ()=>{const kg=Math.random()<.5,a=R(2,30),b=R(2,30),ans=a+b,u=kg?"kg":"l";
      return {skill:"d2.kglit",sk:"Ki-lô-gam, lít",q:kg?`Túi gạo nặng ${a} kg, túi đường nặng ${b} kg. Cả hai túi nặng bao nhiêu?`:`Can thứ nhất có ${a} l nước, can thứ hai có ${b} l. Cả hai can có bao nhiêu lít?`,mech:"bubble",ans:ans+" "+u,ch:opts(ans+" "+u,[(ans+10)+" "+u,Math.abs(a-b)+" "+u,(ans-1)+" "+u],4),ex:`${a} + ${b} = ${ans} (${u})`};},
    ()=>{const h=R(1,12),m=pick([0,15,30,45]);
      return {skill:"d2.gio",sk:"Xem đồng hồ (giờ, rưỡi, 15 phút)",q:`Đồng hồ chỉ mấy giờ?`,vis:{t:"clock",h,m},mech:"bubble",ans:gioTxt(h,m),ch:opts(gioTxt(h,m),[gioTxt(h===12?1:h+1,m),gioTxt(h,(m+30)%60),gioTxt(m/5||12,h*5%60)],4),ex:"",hint:"Kim ngắn chỉ giờ, kim dài chỉ phút. Mỗi số trên kim dài là 5 phút."};},
    ()=>{const d=R(1,20),ans=d+7;
      return {skill:"d2.ngay",sk:"Ngày, tuần lễ",q:`Thứ Hai tuần này là ngày ${d}. Thứ Hai tuần sau là ngày bao nhiêu?`,mech:"bubble",ans,ch:opts(ans,[d+1,d+6,d+8,d+14],4),ex:`Một tuần có 7 ngày: ${d} + 7 = ${ans}`};},
  ],
  3:[
    ()=>{const a=R(2,9)*1000,b=R(1,9)*500,ans=a+b;
      return {skill:"d3.tien",sk:"Tiền Việt Nam",q:`Bút giá ${M(a)}, thước giá ${M(b)}. Mua cả hai hết bao nhiêu tiền?`,vis:{t:"money",v:[a,b]},mech:"bubble",ans:M(ans),ch:opts(M(ans),[M(ans+1000),M(Math.abs(a-b)),M(ans-500)],4),ex:`${M(a)} + ${M(b)} = ${M(ans)}`};},
    ()=>{const pay=pick([10000,20000,50000]),cost=R(1,pay/1000-1)*1000,ans=pay-cost;
      return {skill:"d3.tralai",sk:"Tính tiền trả lại",q:`Mẹ đưa ${M(pay)}, mua hết ${M(cost)}. Người bán trả lại bao nhiêu?`,vis:{t:"money",v:[pay]},mech:"bubble",ans:M(ans),ch:opts(M(ans),[M(ans+1000),M(cost),M(Math.max(1000,ans-1000))],4),ex:`${M(pay)} − ${M(cost)} = ${M(ans)}`};},
    ()=>{const P=[["kg","g",1000],["l","ml",1000]],[f,u,v]=pick(P),k=R(1,5),x=R(1,9)*100,ans=k*v+x;
      return {skill:"d3.doi",sk:"Gam, mi-li-lít",q:`${k} ${f} ${x} ${u} = ? ${u}`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(k*100+x),N(k+x),N(k*v),N(ans+1000)],4),ex:`1 ${f} = ${v} ${u}`};},
    ()=>{const h=R(1,12),m=R(1,11)*5;
      return {skill:"d3.gio",sk:"Xem đồng hồ đến phút",q:`Đồng hồ chỉ mấy giờ?`,vis:{t:"clock",h,m},mech:"bubble",ans:gioTxt(h,m),ch:opts(gioTxt(h,m),[gioTxt(h,(m+5)%60||5),gioTxt(h===12?1:h+1,m),gioTxt(m/5,h*5%60||5)],4),ex:"",hint:"Kim dài chỉ số mấy thì nhân 5 để ra số phút."};},
    ()=>{const t=R(15,38);
      return {skill:"d3.nhietdo",sk:"Nhiệt độ (°C)",q:`Nhiệt kế chỉ bao nhiêu độ?`,vis:{t:"thermo",v:t},mech:"bubble",ans:t+" °C",ch:opts(t+" °C",[(t+1)+" °C",(t-2)+" °C",(t+10)+" °C"],4),ex:`${t} °C`};},
  ],
  4:[
    ()=>{const P=[["yến",10],["tạ",100],["tấn",1000]],[u,v]=pick(P),k=R(2,9),ans=k*v;
      return {skill:"d4.yenta",sk:"Yến, tạ, tấn",q:`${k} ${u} = ? kg`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(k*v*10),N(k*v/10),N(k+v)],4),ex:`1 ${u} = ${v} kg`};},
    ()=>{const y=pick([1945,1975,2000,2026,1010,1802,1288,938]),c=Math.ceil(y/100);
      return {skill:"d4.theky",sk:"Thế kỷ",q:`Năm ${y} thuộc thế kỷ thứ mấy?`,mech:"bubble",ans:roman10(c),ch:opts(roman10(c),[roman10(c-1),roman10(c+1),roman10(Math.floor(y/100))].filter((x,i,a)=>x),4),ex:`Từ năm ${(c-1)*100+1} đến năm ${c*100} là thế kỷ ${roman10(c)}.`};},
    ()=>{const m=R(2,9),sec=Math.random()<.5,ans=m*60;
      return {skill:"d4.giay",sk:"Giây, phút, giờ",q:sec?`${m} phút = ? giây`:`${m} giờ = ? phút`,mech:"bubble",ans,ch:opts(ans,[m*100,m*10,ans+60,m*6],4),ex:sec?`1 phút = 60 giây`:`1 giờ = 60 phút`};},
    ()=>{const P=[["m²","dm²",100],["dm²","cm²",100]],[f,u,v]=pick(P),k=R(2,9),ans=k*v;
      return {skill:"d4.dientich",sk:"Đơn vị đo diện tích",q:`${k} ${f} = ? ${u}`,mech:"bubble",ans,ch:opts(ans,[k*10,k*1000,k+100],4),ex:`1 ${f} = ${v} ${u}`};},
  ],
  5:[
    ()=>{const v=pick([30,35,40,45,50,60]),t=R(2,5),k=R(0,2),s=v*t;
      if(k===0)return {skill:"d5.quangduong",sk:"Quãng đường = vận tốc × thời gian",q:`Ô tô đi với vận tốc ${v} km/giờ trong ${t} giờ. Quãng đường ô tô đi được là?`,mech:"bubble",ans:s+" km",ch:opts(s+" km",[(v+t)+" km",(s+v)+" km",(v*10)+" km"],4),ex:`${v} × ${t} = ${s} (km)`};
      if(k===1)return {skill:"d5.vantoc",sk:"Vận tốc = quãng đường : thời gian",q:`Xe máy đi ${s} km trong ${t} giờ. Vận tốc của xe máy là?`,mech:"bubble",ans:v+" km/giờ",ch:opts(v+" km/giờ",[(s*t)+" km/giờ",(v+5)+" km/giờ",(s-t)+" km/giờ"],4),ex:`${s} : ${t} = ${v} (km/giờ)`};
      return {skill:"d5.thoigian",sk:"Thời gian = quãng đường : vận tốc",q:`Tàu đi quãng đường ${s} km với vận tốc ${v} km/giờ. Tàu đi hết mấy giờ?`,mech:"bubble",ans:t+" giờ",ch:opts(t+" giờ",[(t+1)+" giờ",(t*2)+" giờ",Math.max(1,t-1)+" giờ"],4),ex:`${s} : ${v} = ${t} (giờ)`};},
    ()=>{const k=R(1,9),m=R(1,9)*50,ans=N(r3(k+m/1000));
      return {skill:"d5.doitp",sk:"Viết số đo dưới dạng số thập phân",q:`${k} km ${m} m = ? km`,mech:"bubble",ans,ch:opts(ans,[N(r3(k+m/100)),k+","+m,N(r3(k+m/10000))],4),ex:`${m} m = ${N(m/1000)} km`};},
    ()=>{const h=R(1,4),half=pick([.5,.25,.75]),ans=Math.round((h+half)*60);
      return {skill:"d5.gio",sk:"Đổi giờ thập phân ra phút",q:`${N(h+half)} giờ = ? phút`,mech:"bubble",ans,ch:opts(ans,[h*60+Math.round(half*100),(h+half)*100,ans+15],4),ex:`${N(h+half)} × 60 = ${ans} (phút)`};},
    ()=>{const k=R(2,9),P=[["m³","dm³",1000],["dm³","cm³",1000]],[f,u,v]=pick(P),ans=k*v;
      return {skill:"d5.thetich",sk:"Đơn vị đo thể tích",q:`${k} ${f} = ? ${u}`,mech:"bubble",ans:N(ans),ch:opts(N(ans),[N(k*100),N(k*10),N(k*10000)],4),ex:`1 ${f} = ${N(v)} ${u}`};},
  ]
};
function roman10(n){if(n<=0)return "";const T=[[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];let s="";for(const [v,c] of T)while(n>=v){s+=c;n-=v;}return s;}

/* ============================================================
   BẢN ĐỒ THÀNH PHỐ SỐ: 6 khu phố = 6 chủ đề, mỗi khu 5 vụ án = lớp 1 → 5
   ============================================================ */
const TOPICS=[
  {id:"so",name:"Phố Con Số",icon:"🔢",col:"#ffb547",desc:"Đếm, đọc viết số, so sánh, làm tròn",place:"Tháp Đồng Hồ",item:"những con số vàng trên mặt đồng hồ",g:so},
  {id:"congtru",name:"Chợ Cộng Trừ",icon:"🧺",col:"#4cc9f0",desc:"Cộng, trừ, tìm số còn thiếu",place:"Chợ Phiên",item:"giỏ trái cây của bác Voi",g:congtru},
  {id:"nhanchia",name:"Vườn Nhân Chia",icon:"🌱",col:"#5fd38d",desc:"Nhóm bằng nhau, bảng nhân chia",place:"Vườn Hạt Giống",item:"túi hạt giống thần kỳ",g:nhanchia},
  {id:"phanso",name:"Tiệm Bánh Phân Số",icon:"🎂",col:"#ff7eb6",desc:"Chia đều, phân số, phần trăm",place:"Tiệm Bánh",item:"chiếc bánh kem sinh nhật",g:phanso},
  {id:"hinh",name:"Bảo Tàng Hình Khối",icon:"💎",col:"#b388ff",desc:"Hình phẳng, góc, chu vi, diện tích",place:"Bảo Tàng",item:"viên kim cương lục giác",g:hinh},
  {id:"do",name:"Nhà Ga Đo Lường",icon:"🚂",col:"#ff9f43",desc:"Độ dài, cân nặng, giờ, tiền, vận tốc",place:"Nhà Ga",item:"chiếc đồng hồ của bác trưởng ga",g:domo}
];

/* câu đố cuối vụ án: số trên áo thủ phạm */
function riddle(grade){
  if(grade===1){const a=R(2,9),b=R(1,10-a<1?1:10-a);return {q:`${a} + ${b}`,ans:a+b,wrong:[a+b+1,Math.max(1,a+b-1),a+b+2]};}
  if(grade===2){const a=pick([2,5]),b=R(2,9);return {q:`${a} × ${b}`,ans:a*b,wrong:[a*b+a,a+b,a*b-1]};}
  if(grade===3){const a=R(3,9),b=R(3,9);return {q:`${a} × ${b}`,ans:a*b,wrong:[a*b+a,a*b-b,a*b+1]};}
  if(grade===4){const S=R(30,60),D=R(2,10)*2,big=(S+D)/2;if(big%1)return riddle(4);return {q:`số lớn khi tổng là ${S}, hiệu là ${D}`,ans:big,wrong:[S-big,big+D,S-D]};}
  const p=pick([20,25,50]),n=pick([40,60,80]);return {q:`${p}% của ${n}`,ans:n*p/100,wrong:[n*p/100+5,p,n-n*p/100]};
}
const SUSPECT=[["🦊","Cáo"],["🐻","Gấu"],["🐰","Thỏ"],["🐼","Gấu Trúc"],["🐸","Ếch"],["🐯","Hổ"],["🐵","Khỉ"],["🐷","Heo"],["🐱","Mèo"],["🐶","Cún"],["🦁","Sư Tử"],["🐨","Gấu Túi"],["🐔","Gà"],["🦉","Cú"]];
const HATS=[["#e23c4e","đỏ"],["#2b6bd6","xanh"],["#ffc247","vàng"]];
const FLAVOR=["Tìm thấy dấu chân 🐾 nhỏ xíu dẫn ra cửa sau.","Có vụn bánh 🍪 rơi trên sàn.","Cửa sổ 🪟 bị mở hé, gió thổi lạnh.","Một sợi lông 🧶 mắc trên hàng rào.",
  "Đồng hồ 🕰️ ngừng chạy lúc nửa đêm.","Có tiếng động lạ 🔔 lúc trời tối.","Chiếc đèn pin 🔦 bị bỏ quên ở góc phòng.","Ai đó đã giẫm lên luống hoa 🌷."];
function buildCase(topic,grade){
  const T=TOPICS.find(t=>t.id===topic),list=T.g[grade];
  /* 6 manh mối: xoay vòng các dạng bài, cố gắng không lặp liền nhau */
  const order=shuffle(list.map((f,i)=>i)),clues=[];
  for(let i=0;i<6;i++)clues.push(order[i%order.length]);
  /* nghi phạm: thủ phạm + 3 người, mỗi người bị loại bởi một chứng cứ khác nhau */
  const sp=shuffle(SUSPECT).slice(0,4),hat=shuffle(HATS),cg=Math.random()<.5;
  const rd=riddle(grade),used=new Set([rd.ans]),nums=[];
  for(const w of shuffle(rd.wrong).concat([rd.ans+3,rd.ans+4,rd.ans+6,rd.ans+7]))if(w>0&&!used.has(w)&&nums.length<3){used.add(w);nums.push(w);}
  const sus=[
    {e:sp[0][0],n:sp[0][1],hat:hat[0],gl:cg,num:rd.ans,culprit:true},
    {e:sp[1][0],n:sp[1][1],hat:hat[1],gl:cg,num:nums[0]},              /* bị loại vì màu mũ */
    {e:sp[2][0],n:sp[2][1],hat:hat[0],gl:!cg,num:nums[1]},             /* bị loại vì kính */
    {e:sp[3][0],n:sp[3][1],hat:hat[0],gl:cg,num:nums[2]}               /* chỉ câu đố cuối mới phân biệt */
  ];
  const fl=shuffle(FLAVOR);
  const facts=[
    {t:fl[0]},
    {t:`Nhân chứng thấy thủ phạm đội mũ màu ${hat[0][1]} 🎩.`,elim:1},
    {t:fl[1]},
    {t:cg?"Camera 📷 cho thấy thủ phạm đeo kính 👓.":"Camera 📷 cho thấy thủ phạm KHÔNG đeo kính.",elim:2},
    {t:fl[2]},
    {t:`Áo thủ phạm có in một con số. Số đó bằng ${rd.q}!`}
  ];
  return {topic:T,grade,gens:clues.map(i=>list[i]),sus:shuffle(sus),facts,riddle:rd,
    title:`Ai đã lấy ${T.item} ở ${T.place}?`};
}

/* bộ trò "Chơi nhanh" (các ý tưởng vận động riêng lẻ) */
const QUICK=[
  {id:"causo",name:"Cầu Số Cứu Thú",icon:"🐰",desc:"Bước tại chỗ đưa thú tới đích",gens:{1:[congtru[1][3]],2:[congtru[2][4]],3:[congtru[2][4]],4:[congtru[2][4]],5:[congtru[2][4]]}},
  {id:"du10",name:"Ghép Đủ 10",icon:"🍎",desc:"Kéo gom đồ vật cho đủ số",gens:{1:[congtru[1][2]],2:[congtru[1][2]],3:[congtru[1][2]],4:[congtru[1][2]],5:[congtru[1][2]]}},
  {id:"chiabanh",name:"Đầu Bếp Chia Bánh",icon:"🍪",desc:"Chia đều bánh vào các đĩa",gens:{1:[nhanchia[1][1]],2:[nhanchia[2][3]],3:[nhanchia[3][2],phanso[3][2]],4:[nhanchia[3][2]],5:[nhanchia[3][2]]}},
  {id:"vuoncay",name:"Vườn Cây Phép Nhân",icon:"🌳",desc:"Nhảy mỗi cái trồng một nhóm cây",gens:{1:[nhanchia[1][0]],2:[nhanchia[2][2]],3:[nhanchia[2][2]],4:[nhanchia[2][2]],5:[nhanchia[2][2]]}},
  {id:"tiaso",name:"Đi Trên Tia Số",icon:"📏",desc:"Bước sang trái phải tìm đúng số",gens:{1:[so[1][2]],2:[so[2][2]],3:[so[3][1]],4:[phanso[4][4]],5:[so[5][2]]}},
  {id:"ngontay",name:"Ngón Tay Thần Kỳ",icon:"✋",desc:"Giơ ngón tay trả lời phép tính",gens:{1:[congtru[1][0],congtru[1][1],so[1][0]],2:[nhanchia[2][1]],3:[nhanchia[3][1]],4:[nhanchia[3][1]],5:[nhanchia[3][1]]}},
  {id:"goc",name:"Cánh Tay Tạo Góc",icon:"📐",desc:"Dang tay thành góc nhọn, vuông, tù, bẹt",gens:{1:[hinh[4][0]],2:[hinh[4][0]],3:[hinh[4][0]],4:[hinh[4][0]],5:[hinh[4][0]]}},
  {id:"bongbong",name:"Bóng Bay Phép Tính",icon:"🎈",desc:"Chạm bóng bay có đáp án đúng",gens:{1:[congtru[1][4],congtru[1][5]],2:[congtru[2][0],congtru[2][1],nhanchia[2][0]],3:[nhanchia[3][0],congtru[3][2]],4:[nhanchia[4][0],congtru[4][2]],5:[congtru[5][0],nhanchia[5][1]]}}
];

window.TOAN={TOPICS,QUICK,buildCase,N,M,readVi,roman,F,R,pick,shuffle};
})();
