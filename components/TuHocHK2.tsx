"use client";
import { useEffect, useState } from "react";
const LESSONS=[[9,"Nguyên hàm"],[10,"Tích phân"],[11,"Ứng dụng hình học của tích phân"],[12,"Phương trình mặt phẳng"],[13,"Phương trình đường thẳng"],[14,"Phương trình mặt cầu"],[15,"Xác suất có điều kiện"],[16,"Xác suất toàn phần và Bayes"]] as const;
const QUIZ=[
 {q:"Nguyên hàm của 2x là",o:["x²+C","2+C","x²/2+C","2x²+C"],a:0},
 {q:"∫₀¹ 3x² dx bằng",o:["3","1","1/3","0"],a:1},
 {q:"Diện tích hình phẳng giới hạn y=x, y=0, x=0, x=2 bằng",o:["4","1","2","8"],a:2},
 {q:"Mặt phẳng x+2y−z+3=0 có vectơ pháp tuyến",o:["(1;2;3)","(1;2;−1)","(3;2;−1)","(1;−2;−1)"],a:1},
 {q:"Đường thẳng qua A(1;0;2) vectơ chỉ phương (2;1;−1) có điểm nào sau đây thuộc?",o:["(3;1;1)","(2;1;1)","(3;0;1)","(1;1;2)"],a:0},
 {q:"Mặt cầu (x−1)²+(y+2)²+z²=9 có bán kính",o:["9","81","3","√3"],a:2},
 {q:"P(A)=0,5, P(B|A)=0,4 thì P(A∩B) bằng",o:["0,9","0,2","0,1","1,25"],a:1},
 {q:"Hai hộp chọn ngẫu nhiên, xác suất toàn phần dùng công thức",o:["P(A)=ΣP(Bi)P(A|Bi)","P(A)=P(B)","P(A)=1−P(B)","P(A)=P(A|B)"],a:0},
];
export default function TuHocHK2(){
 const [done,setDone]=useState<number[]>([]); const [ans,setAns]=useState<Record<number,number>>({});
 useEffect(()=>{try{setDone(JSON.parse(localStorage.getItem("tuhoc-hk2-done")||"[]"))}catch{}},[]);
 function mark(n:number){const d=[...new Set([...done,n])];setDone(d);localStorage.setItem("tuhoc-hk2-done",JSON.stringify(d));
  const pin=sessionStorage.getItem("pts-feedback-pin")||"";const sid=Number(sessionStorage.getItem("pts-feedback-student")||0);
  if(pin&&sid)fetch("/api/video-progress",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin,studentId:sid,lessonNum:n,answered:0,correct:0,watchedSeconds:60})}).catch(()=>{});}
 const correct=QUIZ.filter((x,i)=>ans[i]===x.a).length;
 return <div>
  <h2>🎓 Tự học có hướng dẫn — Toán 12 học kì 2</h2>
  <p className="muted">Em tải tài liệu, mở đúng bài, xem video thầy giải bài tập trong tài liệu, rồi luyện nhanh kiểm tra. Đã xem {done.length}/8 bài.</p>
  <p style={{display:"flex",gap:".5rem",flexWrap:"wrap"}}>
   <a className="btn btn-primary" href="/tai-lieu-day-toan-hk2-lop-12.pdf" download>⬇ Tải tài liệu HK2 lớp 12 (PDF)</a>
   <a className="btn" href="https://www.youtube.com/@nguyenvantam2292" target="_blank" rel="noreferrer">▶ Kênh YouTube của thầy</a>
  </p>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:".6rem"}}>
   {LESSONS.map(([n,t])=><div key={n} className="card" style={{padding:"1rem"}}>
    <strong>Bài {n}. {t}</strong>
    <p className="muted" style={{fontSize:".85rem"}}>{done.includes(n)?"✅ Đã xem":"Chưa xem"} · Mở tài liệu đúng bài rồi xem video giải.</p>
    <a className="btn btn-sm btn-primary" target="_blank" rel="noreferrer" onClick={()=>mark(n)}
      href={`https://www.youtube.com/@nguyenvantam2292/search?query=${encodeURIComponent(t)}`}>▶ Xem video Bài {n}</a>
   </div>)}
  </div>
  <h3 style={{marginTop:"1.5rem"}}>⚡ Luyện nhanh HK2 — {Object.keys(ans).length}/{QUIZ.length} câu, đúng {correct}</h3>
  {QUIZ.map((x,i)=><div key={i} className="card" style={{padding:"1rem",marginBottom:".6rem"}}>
   <strong>Câu {i+1}.</strong> {x.q}
   <div style={{display:"flex",gap:".4rem",flexWrap:"wrap",marginTop:".5rem"}}>
    {x.o.map((o,j)=><button key={j} className="btn btn-sm" disabled={ans[i]!==undefined}
      style={ans[i]!==undefined?{background:j===x.a?"#dcfce7":ans[i]===j?"#fee2e2":undefined}:undefined}
      onClick={()=>setAns({...ans,[i]:j})}>{"ABCD"[j]}. {o}</button>)}
   </div>
   {ans[i]!==undefined&&<p className="muted">{ans[i]===x.a?"✅ Đúng!":`Chưa đúng, đáp án ${"ABCD"[x.a]}.`}</p>}
  </div>)}
 </div>;
}
