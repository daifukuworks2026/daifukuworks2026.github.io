const requested=new URLSearchParams(location.search).get("lang");
let saved;
try{saved=localStorage.getItem("daifuku-site-language")}catch{}
const lang=([requested,saved].find(l=>l==="ja"||l==="en")||navigator.language||"en").startsWith("ja")?"ja":"en";
if(requested===lang){try{localStorage.setItem("daifuku-site-language",lang)}catch{}}
document.documentElement.lang=lang;
if(lang==="en")document.title="Warimo · "+(document.querySelector('[lang="en"] h1')?.innerText||"Bill splitting");
for(const demo of document.querySelectorAll(".demo")){
 const ja=demo.closest("[lang]").lang==="ja";
 for(const button of demo.querySelectorAll("button"))button.onclick=()=>{
  const result=calculate({currency:"JPY",quick:true,amount:"12480",people:Array.from({length:6},(_,id)=>({id:String(id)})),rules:{0:{locked:true,fixed:"3000"},5:{locked:true,fixed:"0"}},unit:"100",round:button.dataset.mode});
  const money=n=>"¥"+n.toLocaleString("en-US");
  const d=result.diff;
  demo.querySelector("output b").textContent=money(result.net[1]);
  demo.querySelector(".difference").textContent=(ja?(d>0?"余り":d<0?"不足":"差額"):(d>0?"Surplus":d<0?"Shortfall":"Difference"))+" "+money(Math.abs(d));
  for(const option of demo.querySelectorAll("button"))option.setAttribute("aria-pressed",String(option===button));
 };
}
