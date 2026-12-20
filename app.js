let store=null,asset="BTC",days=10;
const $=id=>document.getElementById(id);
const fmt=n=>n===null||n===undefined?"待更新":(n>0?"+":"")+Number(n).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1});
const cls=n=>n===null||n===undefined?"neutral":n>0?"positive":n<0?"negative":"neutral";
const signed=n=>`<span class="${cls(n)}">${fmt(n)}</span>`;
function rowsFor(a){return (store?.assets?.[a]?.rows||[]).filter(x=>x.total!==null&&x.total!==undefined)}
async function load(){
  $("status").textContent="正在检查最新数据…";
  try{
    const r=await fetch(`data/flows.json?t=${Date.now()}`,{cache:"no-store"});
    if(!r.ok)throw new Error("数据文件暂不可用");
    store=await r.json();
    const btc=rowsFor("BTC"),eth=rowsFor("ETH");
    if(!btc.length||!eth.length)throw new Error("BTC 或 ETH 数据尚未完整，暂不显示为零");
    render();
    $("status").textContent="数据已载入 · BTC/ETH 均有有效记录";
    $("updated").textContent="数据抓取时间："+(store.updated_at||"—")+" · 数据源："+(store.source||"—");
    $("sourceNote").textContent=store.source_note||"";
  }catch(e){
    $("status").textContent="数据源暂不可用";
    $("updated").textContent="本次未能确认最新数据";
    $("flowRows").innerHTML=`<tr><td colspan="4" class="empty">${e.message}。保留上次有效数据，不将缺失值计为 0。</td></tr>`;
  }
}
function render(){
  for(const a of ["BTC","ETH"]){
    const rs=rowsFor(a),latest=rs[rs.length-1],last5=rs.slice(-5);
    $(`${a.toLowerCase()}Latest`).innerHTML=latest?signed(latest.total):"—";
    $(`${a.toLowerCase()}Date`).textContent=latest?latest.date:"暂无完整记录";
    $(`${a.toLowerCase()}5`).innerHTML=last5.length===5?signed(last5.reduce((s,x)=>s+x.total,0)):"—";
  }
  $("tableTitle").textContent=`${asset} ETF 每日资金流`;
  $("fundTitle").textContent=`${asset} 各 ETF 最新交易日明细`;
  const all=rowsFor(asset),view=days==="all"?all:all.slice(-Number(days));
  $("flowRows").innerHTML=view.length?view.slice().reverse().map(r=>`<tr><td>${r.date}</td><td>${r.fund_total===null? "待更新":fmt(r.fund_total)}</td><td>${signed(r.total)}</td><td class="${cls(r.total)}">${r.total>0?"净流入":r.total<0?"净流出":"持平"}</td></tr>`).join(""):`<tr><td colspan="4" class="empty">暂无可用记录</td></tr>`;
  const latest=all[all.length-1],funds=latest?.funds||{};
  const entries=Object.entries(funds).filter(([,v])=>v!==null&&v!==undefined);
  $("fundGrid").innerHTML=entries.length?entries.map(([k,v])=>`<div class="fund"><span>${k}</span><strong class="${cls(v)}">${fmt(v)}</strong></div>`).join(""):`<div class="empty">最新交易日基金明细尚未发布</div>`;
  const periods=[5,10,30,90];
  $("rolling").innerHTML=periods.map(n=>{const slice=all.slice(-n);const sum=slice.length===n?slice.reduce((s,x)=>s+x.total,0):null;return `<div class="summary"><span>近 ${n} 个交易日</span><strong class="${cls(sum)}">${fmt(sum)}</strong></div>`}).join("");
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{asset=b.dataset.asset;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));render()}));
document.querySelectorAll(".period").forEach(b=>b.addEventListener("click",()=>{days=b.dataset.days;document.querySelectorAll(".period").forEach(x=>x.classList.toggle("active",x===b));render()}));
$("refresh").addEventListener("click",load);
load();
