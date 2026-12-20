"use strict";
function calculate(e){
 const fail=k=>{throw Error(k)}, n=e.people.length, all=e.people.map((_,i)=>i), fill=()=>all.map(()=>0n);
 if(n<1||n>500)fail("count");
 const ix=id=>{let i=e.people.findIndex(p=>p.id===id);return i<0?fail("missingPayer"):i};
 function parse(v,d=e.currency==="JPY"?0:2,signed=false){
  let s=String(v).trim().replace(/．/g,'.').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
  if(!/^-?\d{1,12}(\.\d{1,2})?$/.test(s)||(!signed&&s.startsWith("-")))fail("number");
  let [a,b=""]=s.split(".");if(b.length>d)fail("number");return BigInt(a+b.padEnd(d,"0"))
 }
 const paid=fill(),fixed=fill(),variable=fill(),detail=[],pools=[];
 let total=0n,common=0n;
 const collect=e.quick&&!e.payer;
 if(!e.quick&&!e.items.length)fail("empty");
 for(let x of e.quick?[{amount:e.amount,payer:e.payer,all:true}]:e.items){
  let a=parse(x.amount);if(a<=0n)fail("number");total+=a;
  if(total>99999999999999n)fail("limit");
  if(!collect)paid[ix(x.payer)]+=a;
  if(x.all)common+=a;else pools.push([a,x.targets.map(ix),x.rules,x.discount,x.id]);
 }
 if(common)pools.unshift([common,all,e.rules,e.discount,"common"]);
 // Sums of fractions over different expenses are represented with a common denominator.
 let denom=1n;function gcd(a,b){while(b){let r=a%b;a=b;b=r}return a}
 for(let [value,members,rules,discount,key] of pools){
  if(!members.length||new Set(members).size!==members.length)fail("targets");
  let rest=value,adj=0n,W=0n,rows=[],part=fill(),locked=new Set();
  for(let i of members){
   let r=rules[e.people[i].id]||{};
   if(r.locked){let f=parse(r.fixed);fixed[i]+=f;rest-=f;part[i]=f;locked.add(i);continue}
   let w=parse(r.weight??"1",2),a=parse(r.extra??"0",undefined,true)-(r.less?parse(discount):0n);
   if(w<=0n)fail("weight");adj+=a;W+=w;rows.push([i,w,a])
  }
  if(rest<0n||(!W&&rest))fail("fixedError");
  if(W){
   let factor=W/gcd(W,denom);denom*=factor;
   for(let i of all)variable[i]*=factor;
   for(let [i,w,a] of rows){
    let top=(rest-adj)*w+a*W;if(top<0n)fail("negative");
    variable[i]+=top*(denom/W);part[i]=top/W
   }
   let left=value-part.reduce((a,b)=>a+b);
   rows.sort((a,b)=>Number(((rest-adj)*b[1]%W+W)%W-((rest-adj)*a[1]%W+W)%W)||a[0]-b[0]);
   for(let [i] of rows)if(left>0n){part[i]++;left--}
  }
  detail.push({key,part:part.map(Number),members})
 }
 let unit=e.round==="exact"?1n:parse(e.unit);if(!unit)fail("unit");
 let D=denom*unit;
 if(unit>9000000000000n)fail("limit");
 let gross=all.map(i=>fixed[i]+unit*((variable[i]+(e.round==="up"?D-1n:e.round==="near"?D/2n:0n))/D));
 const sum=v=>v.reduce((a,b)=>a+b,0n);
 if(e.round==="exact"){
  let left=total-sum(gross);
  for(let i of [...all].sort((i,j)=>variable[j]%D===variable[i]%D?i-j:variable[j]%D>variable[i]%D?1:-1))if(left>0n){gross[i]++;left--}
 }
 let diff=sum(gross)-total,net=[...gross],pending=false,keeper=-1;
 if(diff){
  if(!e.action)pending=true;
  else if(e.action==="spread"){
   let free=all.filter(i=>variable[i]>0n),remaining=diff<0n?-diff:diff;
   while(remaining){
    if(!free.length)fail("negative");
    let q=(remaining+BigInt(free.length)-1n)/BigInt(free.length);
    for(let i of free){let a=q<remaining?q:remaining;if(diff>0n&&a>net[i]-fixed[i])a=net[i]-fixed[i];net[i]+=diff>0n?-a:a;remaining-=a}
    if(diff>0n)free=free.filter(i=>net[i]>fixed[i])
   }
  }else if(e.action==="carry"&&diff<0n)pending=true;
  else if(!e.recipient)pending=true;
  else{keeper=ix(e.recipient);net[keeper]-=diff;if(net[keeper]<0n&&e.action!=="carry")fail("negative")}
 }
 let balances=all.map(i=>paid[i]-net[i]),lines=[];
 function add(from,to,a){if(a>0n)lines.push({id:e.people[from].id+"|"+(to<0?"":e.people[to].id),from,to,amount:Number(a)})}
 if(!pending){
  if(sum(net)!==total)fail("balance");
  if(collect){
   if(e.action==="carry"&&diff>0n)fail("needPayer");
   all.forEach(i=>add(i,-1,net[i]))
  }else{
   let b=[...balances];
   while(b.some(x=>x<0n)){
    let i=all.reduce((p,j)=>b[j]<b[p]?j:p),j=all.reduce((p,j)=>b[j]>b[p]?j:p);
    if(b[j]<=0n)fail("balance");let a=b[j]<-b[i]?b[j]:-b[i];add(i,j,a);b[i]+=a;b[j]-=a
   }
   if(b.some(x=>x))fail("balance")
  }
 }
 function summarize(entries){
  const values={cash:0,paypay:0,emoney:0,other:0,unknown:0,unpaid:0,done:0};
  for(const l of entries){
   const method=(e.marks||{})[l.id]||"unpaid";
   if(!["cash","paypay","emoney","other","unknown","unpaid"].includes(method))fail("balance");
   values[method]+=l.amount;if(method!=="unpaid")values.done+=l.amount
  }
  return values
 }
 const totals={"-2":summarize(lines)};
 for(const who of new Set(lines.map(l=>l.to)))totals[who]=summarize(lines.filter(l=>l.to===who));
 // Sort payment rows only after all allocations and transfers are final.
 if(e.displayOrder){
  const rank=new Map(e.displayOrder.map((id,i)=>[id,i]));
  const pos=i=>rank.get(e.people[i].id)??(e.displayOrder.length+i);
  lines.sort((a,b)=>pos(a.from)-pos(b.from))
 }
 const counts=new Map();
 for(const amount of net)counts.set(amount,(counts.get(amount)||0)+1);
 const groups=Array.from(counts,([amount,count])=>({amount:Number(amount),count}))
  .sort((a,b)=>b.count-a.count||b.amount-a.amount);
 const order=new Map((e.displayOrder||[]).map((id,i)=>[id,i]));
 const rankOf=i=>i<0 ? -1 : (order.get(e.people[i].id)??(order.size+i));
 function groupPayments(key){
  const buckets=new Map();
  for(const line of lines){
   const person=line[key];
   if(!buckets.has(person))buckets.set(person,[]);
   buckets.get(person).push(line)
  }
  return Array.from(buckets,([person,entries])=>({person,entries,stats:summarize(entries)}))
   .sort((a,b)=>rankOf(a.person)-rankOf(b.person));
 }
 const payers=groupPayments("from"),recipients=groupPayments("to");
 return {payers,recipients,groups,totals,total:Number(total),diff:Number(diff),gross:gross.map(Number),net:net.map(Number),paid:paid.map(Number),balances:balances.map(Number),detail,lines,pending,collect}
}
function evaluateJSON(s){try{return JSON.stringify(calculate(JSON.parse(s)))}catch(e){return JSON.stringify({error:e.message})}}
if(typeof module!=="undefined")module.exports=calculate;
