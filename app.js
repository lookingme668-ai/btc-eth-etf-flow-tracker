let store=null,asset="BTC",days=10;
const $=id=>document.getElementById(id);
const fmt=n=>n===null||n===undefined?"待更新":(n>0?"+":"")+Number(n).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1});
const cls=n=>n===null||n===undefined?"neutral":n>0?"positive":n<0?"negative":"neutral";
const signed=n=>'<span class="'+cls(n)+'">'+fmt(n)+'</span>';
const fullUsd=n=>n===null||n===undefined?"待更新":(n>0?"+":n<0?"−":"")+"$"+Math.round(Math.abs(n)*1000000).toLocaleString("en-US");
function rowsFor(a){return (store?.assets?.[a]?.rows||[]).filter(x=>x.total!==null&&x.total!==undefined).slice().sort((a,b)=>a.date.localeCompare(b.date))}
function reconcile(row){if(!row||row.fund_total===null||row.fund_total===undefined)return {ok:null,delta:null};const delta=Number((row.fund_total-row.total).toFixed(1));return {ok:Math.abs(delta)<=0.11,delta}}
function streak(rows){if(!rows.length)return {direction:"暂无",count:0};const sign=Math.sign(rows[rows.length-1].total);if(!sign)return {direction:"持平",count:0};let count=0;for(let i=rows.length-1;i>=0&&Math.sign(rows[i].total)===sign;i--)count++;return {direction:sign>0?"连续净流入":"连续净流出",count}}
function trend(rows){const recent=rows.slice(-5),prior=rows.slice(-10,-5);if(recent.length<5||prior.length<5)return {label:"样本不足",delta:null,now:null,prior:null};const now=recent.reduce((s,x)=>s+x.total,0),before=prior.reduce((s,x)=>s+x.total,0),delta=now-before;return {label:delta>0.05?"较前5日改善":delta< -0.05?"较前5日恶化":"与前5日接近",delta,now,prior:before}}
function render(){
 const btc=rowsFor("BTC"),eth=rowsFor("ETH");
 [["BTC",btc],["ETH",eth]].forEach(([a,rs])=>{const latest=rs[rs.length-1],last5=rs.slice(-5);$(a.toLowerCase()+"Latest").innerHTML=latest?signed(latest.total):"—";$(a.toLowerCase()+"Date").textContent=latest?latest.date+" · "+fullUsd(latest.total):"暂无完整记录";const sum5=last5.length===5?last5.reduce((s,x)=>s+x.total,0):null;$(a.toLowerCase()+"5").innerHTML=sum5===null?"—":signed(sum5);$(a.toLowerCase()+"5Note").textContent=sum5===null?"US$M · 最近5个完整交易日":fullUsd(sum5)+" · 最近5个完整交易日"});
 const all=rowsFor(asset),latest=all[all.length-1],funds=latest?.funds||{};
 $("tableTitle").textContent=asset+" ETF 每日资金流";$("fundTitle").textContent=asset+" 各 ETF 最新交易日明细";
 const view=days==="all"?all:all.slice(-Number(days));
 $("flowRows").innerHTML=view.length?view.slice().reverse().map(r=>{const c=reconcile(r),label=c.ok===null?"待核对":c.ok?"一致":"差额 "+fmt(c.delta),cc=c.ok===null?"neutral":c.ok?"positive":"negative";return "<tr><td>"+r.date+"</td><td>"+(r.fund_total===null?"待更新":fmt(r.fund_total))+"</td><td>"+signed(r.total)+"</td><td class='"+cls(r.total)+"'>"+(r.total>0?"净流入":r.total<0?"净流出":"持平")+"</td><td class='"+cc+"'>"+label+"</td></tr>"}).join(""):'<tr><td colspan="5" class="empty">暂无可用记录</td></tr>';
 const entries=Object.entries(funds).filter(([,v])=>v!==null&&v!==undefined);
 $("fundGrid").innerHTML=entries.length?entries.map(([k,v])=>'<div class="fund"><span>'+k+'</span><strong class="'+cls(v)+'">'+fmt(v)+'</strong></div>').join(""):'<div class="empty">最新交易日基金明细尚未发布</div>';
 $("rolling").innerHTML=[5,10,30,90].map(n=>{const slice=all.slice(-n),sum=slice.length===n?slice.reduce((s,x)=>s+x.total,0):null;return '<div class="summary"><span>近 '+n+' 个交易日</span><strong class="'+cls(sum)+'">'+fmt(sum)+'</strong><small>US$M</small></div>'}).join("");
 renderAnalysis(all,latest);
}
function renderAnalysis(rows,latest){
 const s=streak(rows),t=trend(rows);
 $("streak").innerHTML='<span>连续方向</span><strong>'+(s.count?s.count+" 个交易日":"—")+'</strong><span>'+s.direction+'</span>';
 $("trendCompare").innerHTML='<span>近5日对比前5日</span><strong class="'+cls(t.delta)+'">'+t.label+'</strong><span>'+(t.delta===null?"需要至少10个完整交易日":"近5日 "+fmt(t.now)+"M · 前5日 "+fmt(t.prior)+"M · 变化 "+fmt(t.delta)+"M")+'</span>';
 const c=reconcile(latest);
 $("reconcile").innerHTML='<span>最新交易日数据校验</span><strong class="'+(c.ok===false?"negative":c.ok===true?"positive":"neutral")+'">'+(!latest||c.ok===null?"待核对":c.ok?"总额与明细一致":"发现数据差异")+'</strong><span>'+(!latest||c.ok===null?"暂无完整基金明细":c.ok?"差额 "+fmt(c.delta)+"M":"基金明细合计 "+fmt(latest.fund_total)+"M，日总额 "+fmt(latest.total)+"M，差额 "+fmt(c.delta)+"M")+'</span>';
 const sorted=Object.entries(latest?.funds||{}).filter(([,v])=>v!==null&&v!==undefined);
 const inflows=sorted.filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,5),outflows=sorted.filter(([,v])=>v<0).sort((a,b)=>a[1]-b[1]).slice(0,5);
 const list=(items,empty)=>items.length?items.map(([n,v])=>'<div class="rank-row"><span>'+n+'</span><strong class="'+cls(v)+'">'+fmt(v)+'M</strong></div>').join(""):'<div class="empty">'+empty+'</div>';
 $("inflowRank").innerHTML=list(inflows,"暂无净流入基金");$("outflowRank").innerHTML=list(outflows,"暂无净流出基金");
 const cr=rows.slice(-30),max=Math.max(1,...cr.map(r=>Math.abs(r.total))),w=900,base=82,bw=w/Math.max(cr.length,1)-5;
 const bars=cr.map((r,i)=>{const h=Math.max(1,Math.abs(r.total)/max*65),x=i*(w/cr.length)+2,y=r.total>=0?base-h:base,color=r.total>0?"#39d6a1":r.total<0?"#ff7185":"#8ea0b8";return '<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+Math.max(2,bw).toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="'+color+'"><title>'+r.date+": "+fmt(r.total)+'M</title></rect>'}).join("");
 $("trendChart").innerHTML=cr.length?'<svg viewBox="0 0 '+w+' 170" role="img" aria-label="'+asset+'最近30个交易日ETF净流量柱状图"><line x1="0" y1="'+base+'" x2="'+w+'" y2="'+base+'" stroke="#53657d" stroke-width="1"/>'+bars+'</svg><div class="chart-labels"><span>'+cr[0].date+'</span><span>'+cr[cr.length-1].date+'</span></div>':'<div class="empty">暂无趋势数据</div>';
}
async function load(){
 $("status").textContent="正在检查最新数据…";
 try{const r=await fetch("data/flows.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error("数据文件暂不可用");store=await r.json();if(!rowsFor("BTC").length||!rowsFor("ETH").length)throw new Error("BTC 或 ETH 数据尚未完整，暂不显示为零");render();$("status").textContent="数据已载入 · BTC/ETH 均有有效记录";$("updated").textContent="抓取时间："+(store.updated_at||"—")+" · 数据源："+(store.source||"—");$("sourceNote").textContent=store.source_note||""}
 catch(e){$("status").textContent="数据源暂不可用";$("updated").textContent="本次未能确认最新数据";$("flowRows").innerHTML='<tr><td colspan="5" class="empty">'+e.message+'。保留上次有效数据，不将缺失值计为0。</td></tr>'}
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{asset=b.dataset.asset;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));render()}));
document.querySelectorAll(".period").forEach(b=>b.addEventListener("click",()=>{days=b.dataset.days;document.querySelectorAll(".period").forEach(x=>x.classList.toggle("active",x===b));render()}));
$("refresh").addEventListener("click",load);load();