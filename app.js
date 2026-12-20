let store=null,days=10;const $=id=>document.getElementById(id);
const fmt=n=>{if(n==null)return"待更新";const v=Math.abs(Number(n))*1e6;let amount,unit;if(v>=1e8){amount=v/1e8;unit="亿美元"}else{amount=v/1e4;unit="万美元"}return(n>0?"+":n<0?"−":"")+amount.toLocaleString("zh-CN",{maximumFractionDigits:3})+unit};
const money=fmt;

const cls=n=>n==null?"neutral":n>0?"positive":n<0?"negative":"neutral",signed=n=>'<span class="'+cls(n)+'">'+fmt(n)+'</span>';
function rows(a){return(store?.assets?.[a]?.rows||[]).filter(x=>x.total!=null).slice().sort((x,y)=>x.date.localeCompare(y.date))}
function check(r){if(!r||r.fund_total==null)return null;return Number((r.fund_total-r.total).toFixed(1))}
function render(){const data={BTC:rows("BTC"),ETH:rows("ETH")};
for(const a of ["BTC","ETH"]){let rs=data[a],k=a.toLowerCase(),last=rs.at(-1),five=rs.slice(-5),sum=five.length===5?five.reduce((s,x)=>s+x.total,0):null;$(k+"Latest").innerHTML=signed(last?.total??null);$(k+"Date").textContent=(last?last.date+" · ":"")+"约 "+money(last?.total??null);$(k+"5").innerHTML=signed(sum);$(k+"5Note").textContent=money(sum)+" · 最近5个完整交易日"}
let maps={BTC:new Map(data.BTC.map(r=>[r.date,r])),ETH:new Map(data.ETH.map(r=>[r.date,r]))},dates=[...new Set([...maps.BTC.keys(),...maps.ETH.keys()])].sort();if(days!=="all")dates=dates.slice(-Number(days));let html="";
for(let d of dates.reverse()){
 html+='<tr><td class="date-cell">'+d+'</td>';
 for(let a of ["BTC","ETH"]){
  let r=maps[a].get(d);
  if(!r){html+='<td>—</td><td>—</td><td>—</td><td>—</td>';continue}
  let delta=check(r),ok=delta==null?"待核对":Math.abs(delta)<=.11?"一致":"差额 "+fmt(delta);
  html+='<td>'+(r.fund_total==null?"待更新":fmt(r.fund_total))+'</td><td>'+signed(r.total)+'</td><td class="'+cls(r.total)+'">'+(r.total>0?"净流入":r.total<0?"净流出":"持平")+'</td><td class="'+(delta==null?"neutral":Math.abs(delta)<=.11?"positive":"negative")+'">'+ok+'</td>';
 }
 html+='</tr>';
}
$("flowRows").innerHTML=html||'<tr><td colspan="9" class="empty">暂无记录</td></tr>';
for(let a of ["BTC","ETH"]){let k=a.toLowerCase(),rs=data[a],last=rs.at(-1),sgn=rs.length?Math.sign(last.total):0,n=0;for(let i=rs.length-1;i>=0&&Math.sign(rs[i].total)===sgn&&sgn!==0;i--)n++;let recent=rs.slice(-5),prior=rs.slice(-10,-5),rSum=recent.length===5?recent.reduce((s,x)=>s+x.total,0):null,pSum=prior.length===5?prior.reduce((s,x)=>s+x.total,0):null,delta=rSum==null||pSum==null?null:rSum-pSum,c=check(last);
$(k+"Streak").innerHTML='<span>'+a+' 连续方向</span><strong>'+(n?n+" 个交易日":"—")+'</strong><span>'+(sgn>0?"连续净流入":sgn<0?"连续净流出":"暂无")+'</span>';
$(k+"Trend").innerHTML='<span>'+a+' 近5日对比前5日</span><strong class="'+cls(delta)+'">'+(delta==null?"样本不足":delta>.05?"较前5日改善":delta<-.05?"较前5日恶化":"与前5日接近")+'</strong><span>'+(delta==null?"需要至少10个交易日":"近5日 "+fmt(rSum)+" · 前5日 "+fmt(pSum))+'</span>';
$(k+"Check").innerHTML='<span>'+a+' 最新日校验</span><strong class="'+(c==null?"neutral":Math.abs(c)<=.11?"positive":"negative")+'">'+(c==null?"待核对":Math.abs(c)<=.11?"总额与明细一致":"发现数据差异")+'</strong><span>'+(c==null?"暂无基金明细":"差额 "+fmt(c))+'</span>';
let funds=Object.entries(last?.funds||{}).filter(([,v])=>v!=null).sort((x,y)=>y[1]-x[1]);$(k+"Funds").innerHTML=funds.map(([name,v])=>'<div class="rank-row"><span>'+name+'</span><strong class="'+cls(v)+'">'+fmt(v)+'</strong></div>').join("")||'<div class="empty">暂无基金明细</div>';
}
$("rolling").innerHTML=["BTC","ETH"].map(a=>'<div class="rolling-asset"><b>'+a+'</b>'+[5,10,30,90].map(n=>{let rs=data[a].slice(-n),v=rs.length===n?rs.reduce((s,x)=>s+x.total,0):null;return'<div><span>近'+n+'日</span><strong class="'+cls(v)+'">'+money(v)+'</strong></div>'}).join("")+'</div>').join("");
let bars="";for(let [a,color] of [["BTC","#39d6a1"],["ETH","#7caeff"]]){let rs=data[a].slice(-(days==="all"?90:Number(days))),max=Math.max(1,...rs.map(r=>Math.abs(r.total))),base=a==="BTC"?72:155,w=900,bw=w/Math.max(rs.length,1)-5;bars+=rs.map((r,i)=>{let h=Math.max(1,Math.abs(r.total)/max*52),x=i*w/rs.length+2,y=r.total>=0?base-h:base;return'<rect x="'+x+'" y="'+y+'" width="'+Math.max(2,bw)+'" height="'+h+'" rx="2" fill="'+(r.total>=0?"#39d6a1":"#ff7185")+'"><title>'+a+" "+r.date+" "+fmt(r.total)+'</title></rect>'}).join("")}
$("trendChart").innerHTML='<div class="chart-legend"><span class="positive">■ 净流入</span><span class="negative">■ 净流出</span><span class="neutral">BTC / ETH 分轨展示 · 各自独立刻度</span></div><svg viewBox="0 0 900 210" style="width:100%;height:auto"><line x1="0" y1="72" x2="900" y2="72" stroke="#53657d"/><line x1="0" y1="155" x2="900" y2="155" stroke="#53657d"/>'+bars+'</svg><div class="chart-labels">最近30个交易日 · 两种资产各自刻度</div>'}
async function load(){
 $("status").textContent="正在检查数据…";
 try{
  const urls=["./data/flows.json?_="+Date.now(),"https://raw.githubusercontent.com/lookingme668-ai/btc-eth-etf-flow-tracker/main/data/flows.json?_="+Date.now()];
  let payload=null,lastError=null;
  for(const url of urls){
   try{
    const response=await fetch(url,{cache:"no-store"});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const candidate=await response.json();
    if(!candidate?.assets?.BTC?.rows?.length||!candidate?.assets?.ETH?.rows?.length)throw new Error("BTC或ETH数据不完整");
    payload=candidate;break;
   }catch(error){lastError=error;}
  }
  if(!payload)throw lastError||new Error("数据文件无法读取");
  store=payload;render();
  $("status").textContent="数据已载入 · BTC与ETH同屏";
  $("updated").textContent="数据更新时间："+(store.updated_at||"—")+" · 来源："+(store.source||"—");
  $("sourceNote").textContent=store.source_note||"";
 }catch(error){
  $("status").textContent="数据读取失败";
  $("updated").textContent="读取错误："+(error?.message||"未知错误");
  $("flowRows").textContent="数据暂时无法载入，请稍后刷新。";
 }
}
document.querySelectorAll(".period").forEach(b=>b.addEventListener("click",()=>{days=b.dataset.days;document.querySelectorAll(".period").forEach(x=>x.classList.toggle("active",x===b));if(store)render()}));$("refresh").addEventListener("click",load);load();