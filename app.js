let store=null,days=10;const $=id=>document.getElementById(id);
const fmt=n=>{if(n==null)return"待更新";const v=Math.abs(Number(n))*1e6;let amount,unit;if(v>=1e8){amount=v/1e8;unit="亿美元"}else{amount=v/1e4;unit="万美元"}return(n>0?"+":n<0?"−":"")+amount.toLocaleString("zh-CN",{maximumFractionDigits:3})+unit};
const money=fmt;

// ETF ticker display names. Keep the original ticker visible for unambiguous identification.
const fundNames={
 BTC:{
  IBIT:"贝莱德 iShares 比特币信托 ETF",FBTC:"富达 Wise Origin 比特币基金",BRRR:"CoinShares 比特币 ETF（原 Valkyrie）",HODL:"VanEck 比特币 ETF",BITB:"Bitwise 比特币 ETF",BTC:"灰度比特币迷你信托 ETF",BTCO:"景顺 Galaxy 比特币 ETF",EZBC:"富兰克林比特币 ETF",GBTC:"灰度比特币信托 ETF",MSBT:"摩根士丹利比特币信托",TBIT:"21Shares 比特币 ETF（原 ARKB）",BTCW:"WisdomTree 比特币基金"
 },
 ETH:{
  ETH:"灰度以太坊迷你信托 ETF",ETHA:"贝莱德 iShares 以太坊信托 ETF",ETHB:"21Shares Core 以太坊 ETF",ETHE:"灰度以太坊信托 ETF",ETHV:"VanEck 以太坊 ETF",ETHW:"Bitwise 以太坊 ETF",EZET:"富兰克林以太坊 ETF",FETH:"富达以太坊基金",MSSE:"摩根士丹利以太坊信托",QETH:"景顺 Galaxy 以太坊 ETF",TETH:"21Shares 以太坊 ETF"
 }
};
const fundLabel=(asset,ticker)=>fundNames[asset]?.[ticker] ? ticker+" · "+fundNames[asset][ticker] : ticker;

const cls=n=>n==null?"neutral":n>0?"positive":n<0?"negative":"neutral",signed=n=>'<span class="'+cls(n)+'">'+fmt(n)+'</span>';
function rows(a){return(store?.assets?.[a]?.rows||[]).filter(x=>x.total!=null).slice().sort((x,y)=>x.date.localeCompare(y.date))}
function check(r){if(!r||r.fund_total==null)return null;return Number((r.fund_total-r.total).toFixed(1))}
function render(){const data={BTC:rows("BTC"),ETH:rows("ETH")};
for(const a of ["BTC","ETH"]){let rs=data[a],k=a.toLowerCase(),last=rs.at(-1),five=rs.slice(-5),sum=five.length===5?five.reduce((s,x)=>s+x.total,0):null;$(k+"Latest").innerHTML='<span class="latest-value '+cls(last?.total??null)+'" style="color:'+(a==="BTC"?"#39d6a1":"#7caeff")+'!important;font-size:28px!important;font-weight:800;line-height:1.2;display:inline">'+fmt(last?.total??null)+'</span>';$(k+"Date").textContent=(last?last.date+" · ":"")+"约 "+money(last?.total??null);$(k+"5").innerHTML=signed(sum);$(k+"5Note").textContent=money(sum)+" · 最近5个完整交易日"}
const flow5={};for(const a of ["BTC","ETH"]){const rr=data[a].slice(-5),total=rr.length===5?rr.reduce((s,x)=>s+x.total,0):null;flow5[a]=total;const k=a.toLowerCase(),el=$(k+"FlowDirection");if(el){el.textContent=total==null?"样本不足":total>0?"净流入":total<0?"净流出":"接近持平";el.className=total==null?"neutral":total>0?"positive":total<0?"negative":"neutral";$(k+"FlowAmount").textContent=money(total)+" · 最近5个完整交易日";}}const relation=$("flowDivergence");if(relation){const b=flow5.BTC,e=flow5.ETH;let label="样本不足",note="需要 BTC 与 ETH 各自至少5个完整交易日";if(b!=null&&e!=null){label=b*e<0?"资金方向分化":b>0&&e>0?"同步净流入":b<0&&e<0?"同步净流出":"资金方向接近中性";note="BTC "+money(b)+" · ETH "+money(e);}relation.textContent=label;relation.className=b==null||e==null?"neutral":b*e<0?"warning":b>0&&e>0?"positive":b<0&&e<0?"negative":"neutral";$("flowDivergenceNote").textContent=note;}
let maps={BTC:new Map(data.BTC.map(r=>[r.date,r])),ETH:new Map(data.ETH.map(r=>[r.date,r]))},dates=[...new Set([...maps.BTC.keys(),...maps.ETH.keys()])].sort();if(days!=="all")dates=dates.slice(-Number(days));const latestDate=dates.at(-1);let html="";
for(let d of dates.reverse()){
 const isLatest=d===latestDate;
 html+='<tr class="'+(isLatest?"latest-row":"")+'"><td class="date-cell">'+d+'</td>';
 for(let a of ["BTC","ETH"]){
  let r=maps[a].get(d);
  if(!r){html+='<td class="missing">—</td><td class="missing">—</td><td class="missing">—</td>';continue}
  let delta=check(r),state=delta==null?"待核对":Math.abs(delta)<=.11?"✓ 一致":"! 差额 "+fmt(delta);
  html+='<td class="net-cell '+cls(r.total)+(isLatest?" latest-net":"")+'"><strong>'+fmt(r.total)+'</strong><small>'+(r.total>0?"净流入":r.total<0?"净流出":"持平")+'</small></td><td class="detail-cell">'+(r.fund_total==null?"待更新":fmt(r.fund_total))+'</td><td class="check-cell '+(delta==null?"neutral":Math.abs(delta)<=.11?"positive":"negative")+'">'+state+'</td>';
 }
 html+='</tr>';
}
$("flowRows").innerHTML=html||'<tr><td colspan="7" class="empty">暂无记录</td></tr>';
for(let a of ["BTC","ETH"]){let k=a.toLowerCase(),rs=data[a],last=rs.at(-1),sgn=rs.length?Math.sign(last.total):0,n=0;for(let i=rs.length-1;i>=0&&Math.sign(rs[i].total)===sgn&&sgn!==0;i--)n++;let recent=rs.slice(-5),prior=rs.slice(-10,-5),rSum=recent.length===5?recent.reduce((s,x)=>s+x.total,0):null,pSum=prior.length===5?prior.reduce((s,x)=>s+x.total,0):null,delta=rSum==null||pSum==null?null:rSum-pSum,c=check(last);
$(k+"Streak").innerHTML='<span>'+a+' 连续方向</span><strong>'+(n?n+" 个交易日":"—")+'</strong><span>'+(sgn>0?"连续净流入":sgn<0?"连续净流出":"暂无")+'</span>';
$(k+"Trend").innerHTML='<span>'+a+' 近5日对比前5日</span><strong class="'+cls(delta)+'">'+(delta==null?"样本不足":delta>.05?"较前5日改善":delta<-.05?"较前5日恶化":"与前5日接近")+'</strong><span>'+(delta==null?"需要至少10个交易日":"近5日 "+fmt(rSum)+" · 前5日 "+fmt(pSum))+'</span>';
$(k+"Check").innerHTML='<span>'+a+' 最新日校验</span><strong class="'+(c==null?"neutral":Math.abs(c)<=.11?"positive":"negative")+'">'+(c==null?"待核对":Math.abs(c)<=.11?"总额与明细一致":"发现数据差异")+'</strong><span>'+(c==null?"暂无基金明细":"差额 "+fmt(c))+'</span>';
let funds=Object.entries(last?.funds||{}).filter(([,v])=>v!=null).sort((x,y)=>y[1]-x[1]);$(k+"Funds").innerHTML=funds.map(([name,v])=>'<div class="rank-row"><span>'+esc(fundLabel(a,name))+'</span><strong class="'+cls(v)+'">'+fmt(v)+'</strong></div>').join("")||'<div class="empty">暂无基金明细</div>';
}
$("rolling").innerHTML=["BTC","ETH"].map(a=>'<div class="rolling-asset"><b>'+a+'</b>'+[5,10,30,90].map(n=>{let rs=data[a].slice(-n),v=rs.length===n?rs.reduce((s,x)=>s+x.total,0):null;return'<div><span>近'+n+'日</span><strong class="'+cls(v)+'">'+money(v)+'</strong></div>'}).join("")+'</div>').join("");
drawFlowChart(data);
}
let chartAsset="BOTH",chartDays="30";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function gross(r){const vals=Object.values(r.funds||{}).filter(v=>v!=null).map(Number);return vals.length?{high:vals.filter(v=>v>0).reduce((s,v)=>s+v,0),low:vals.filter(v=>v<0).reduce((s,v)=>s+v,0)}:{high:Math.max(0,r.total||0),low:Math.min(0,r.total||0)}}
function drawFlowChart(data){
 const selected=chartAsset==="BOTH"?["BTC","ETH"]:[chartAsset],limit=chartDays==="all"?9999:Number(chartDays),colors={BTC:"#39d6a1",ETH:"#7caeff"};
 let out='<div class="chart-legend"><span class="positive">● 净流入</span><span class="negative">● 净流出</span><span class="neutral">实体：0 至当日净流量 · 影线：基金总流入 / 总流出</span></div>';
 selected.forEach(asset=>{
  const rs=data[asset].slice(-limit),W=1100,H=310,L=64,R=22,T=24,B=42,zero=155,PW=W-L-R,PH=zero-T,max=Math.max(1,...rs.map(r=>{const g=gross(r);return Math.max(Math.abs(r.total),Math.abs(g.high),Math.abs(g.low))})),slot=PW/Math.max(1,rs.length),bw=Math.max(5,Math.min(18,slot*.58)),scale=PH/max;
  out+='<div class="chart-asset-title"><b style="color:'+colors[asset]+'">'+asset+' SPOT ETF</b><span>'+rs.length+' 个交易日 · 单位：百万美元</span></div><div class="candle-stage"><svg class="flow-svg candle-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+asset+' ETF每日资金流蜡烛图">';
  for(let i=0;i<=4;i++){let y=T+i*(H-T-B)/4;out+='<line class="chart-grid" x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'"/>'}
  out+='<line class="chart-zero" x1="'+L+'" y1="'+zero+'" x2="'+(W-R)+'" y2="'+zero+'"/><line class="candle-crosshair" x1="0" y1="'+T+'" x2="0" y2="'+(H-B)+'" style="display:none"/>';
  rs.forEach((r,i)=>{
   const g=gross(r),high=Math.max(g.high,r.total,0),low=Math.min(g.low,r.total,0),x=L+i*slot+slot/2,top=zero-high*scale,bottom=zero-low*scale,closeY=zero-r.total*scale,bodyY=Math.min(zero,closeY),bodyH=Math.max(2,Math.abs(closeY-zero)),color=r.total>=0?"#39d6a1":"#ff7185";
   out+='<g class="candle" data-index="'+i+'" data-asset="'+asset+'" tabindex="0" role="button" aria-label="'+asset+' '+r.date+' '+fmt(r.total)+'"><line class="candle-wick" x1="'+x.toFixed(2)+'" y1="'+top.toFixed(2)+'" x2="'+x.toFixed(2)+'" y2="'+bottom.toFixed(2)+'" stroke="'+color+'"/><rect class="candle-body" x="'+(x-bw/2).toFixed(2)+'" y="'+bodyY.toFixed(2)+'" width="'+bw.toFixed(2)+'" height="'+bodyH.toFixed(2)+'" rx="1.5" fill="'+color+'"/><rect class="candle-hit" x="'+(x-slot/2).toFixed(2)+'" y="'+T+'" width="'+Math.max(slot,8).toFixed(2)+'" height="'+(H-T-B)+'" fill="transparent"/></g>';
  });
  [0,Math.floor((rs.length-1)/2),rs.length-1].filter((v,i,a)=>v>=0&&a.indexOf(v)===i).forEach(i=>{if(rs[i])out+='<text class="chart-date" x="'+(L+i*slot+slot/2)+'" y="'+(H-12)+'" text-anchor="middle">'+rs[i].date+'</text>'});
  out+='</svg></div>';
 });
 $("trendChart").innerHTML=out+'<div id="candleTooltip" class="candle-tooltip" hidden></div><p class="candle-note">说明：每日数据没有真实开盘、最高、最低、收盘价。本图以 0 为开盘、当日总净流量为收盘；影线表示基金净流入总额与净流出总额的范围，仅展示资金分布，不代表盘中价格波动。</p>';
 const tipNode=$("candleTooltip");document.body.appendChild(tipNode);tipNode.addEventListener("wheel",e=>{e.preventDefault();tipNode.scrollTop+=e.deltaY},{passive:false});tipNode.addEventListener("pointerdown",e=>e.stopPropagation());
 selected.forEach(asset=>{
  const rs=data[asset].slice(-limit),svg=[...$("trendChart").querySelectorAll(".candle-svg")].find(x=>x.getAttribute("aria-label").startsWith(asset+" "));
  if(!svg)return;const tooltip=$("candleTooltip"),cross=svg.querySelector(".candle-crosshair");
  const show=(g,event)=>{
   const r=rs[Number(g.dataset.index)];if(!r)return;
   const funds=Object.entries(r.funds||{}).filter(([,v])=>v!=null).sort((a,b)=>b[1]-a[1]),rows=funds.length?funds.map(([ticker,value])=>'<div class="tip-fund"><span>'+esc(fundLabel(asset,ticker))+'</span><b class="'+cls(value)+'">'+fmt(value)+'</b></div>').join(""):'<div class="tip-empty">该日期暂无逐只基金明细（上游仅提供总额）</div>',delta=check(r),gflow=gross(r);
   tooltip.innerHTML='<div class="tip-head"><b>'+asset+' SPOT ETF</b><span>'+r.date+'</span></div><div class="tip-total '+cls(r.total)+'">'+fmt(r.total)+'</div><div class="tip-caption">'+(r.total>0?"净流入":r.total<0?"净流出":"净流量持平")+'</div><div class="tip-stats"><span>基金流入合计 <b class="positive">'+fmt(gflow.high)+'</b></span><span>基金流出合计 <b class="negative">'+fmt(gflow.low)+'</b></span><span>基金明细合计 <b>'+fmt(r.fund_total)+'</b></span><span>总额校验 <b class="'+(delta==null?"neutral":Math.abs(delta)<=.11?"positive":"negative")+'">'+(delta==null?"待核对":Math.abs(delta)<=.11?"一致":"差额 "+fmt(delta))+'</b></span></div><div class="tip-divider"></div><div class="tip-funds-title">基金逐项净流量 <small>'+funds.length+' 只基金</small></div>'+rows;
   tooltip.hidden=false;const px=event.clientX||event.target.getBoundingClientRect().left,py=event.clientY||event.target.getBoundingClientRect().top;
   tooltip.style.left=Math.min(window.innerWidth-286,Math.max(10,px+14))+"px";tooltip.style.top=Math.min(window.innerHeight-tooltip.offsetHeight-10,Math.max(10,py+12))+"px";
   const hit=g.querySelector(".candle-hit"),x=hit?Number(hit.getAttribute("x"))+Number(hit.getAttribute("width"))/2:0;cross.setAttribute("x1",x);cross.setAttribute("x2",x);cross.style.display="";
   svg.querySelectorAll(".candle").forEach(c=>c.classList.toggle("is-active",c===g));
  };
  svg.querySelectorAll(".candle").forEach(g=>{g.addEventListener("pointerenter",e=>show(g,e));g.addEventListener("pointermove",e=>show(g,e));g.addEventListener("focus",e=>show(g,e));g.addEventListener("blur",()=>{tooltip.hidden=true;cross.style.display="none";g.classList.remove("is-active")})});
 });
 const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(!reduce)$("trendChart").querySelectorAll(".candle-body").forEach((c,i)=>c.animate([{transform:"scaleY(.04)",opacity:.25},{transform:"scaleY(1)",opacity:1}],{duration:650,delay:Math.min(i*5,350),easing:"cubic-bezier(.2,.75,.25,1)",fill:"both"}));
}
document.querySelectorAll(".chart-asset").forEach(b=>b.addEventListener("click",()=>{chartAsset=b.dataset.asset;document.querySelectorAll(".chart-asset").forEach(x=>x.classList.toggle("active",x===b));if(store)drawFlowChart({BTC:rows("BTC"),ETH:rows("ETH")})}));
document.querySelectorAll(".chart-days").forEach(b=>b.addEventListener("click",()=>{chartDays=b.dataset.chartDays;document.querySelectorAll(".chart-days").forEach(x=>x.classList.toggle("active",x===b));if(store)drawFlowChart({BTC:rows("BTC"),ETH:rows("ETH")})}));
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
  $("updated").textContent="数据抓取时间："+(store.updated_at||"—")+" · 来源："+(store.source||"—");
  const freshness=$("freshnessStatus");if(freshness){const stamp=Date.parse(store.updated_at||"");const age=Number.isFinite(stamp)?(Date.now()-stamp)/3600000:Infinity;freshness.textContent=age<=36?"抓取时间较新":age<=72?"抓取可能延迟":"抓取时间较旧";freshness.className="freshness-pill "+(age<=36?"fresh":age<=72?"stale":"old");}
  const qualityLine=$("qualityStatus");if(qualityLine){const summary=["BTC","ETH"].map(a=>{const rs=rows(a),bad=rs.filter(r=>{const d=check(r);return d!=null&&Math.abs(d)>.11}),missing=rs.filter(r=>r.fund_total==null).length;return a+"："+bad.length+" 个差异"+(missing?"，"+missing+" 日无明细":"")}).join("；");const recent=["BTC","ETH"].flatMap(a=>rows(a).filter(r=>{const d=check(r);return d!=null&&Math.abs(d)>.11}).slice(-3).map(r=>a+" "+r.date+" 差额 "+fmt(check(r))));qualityLine.textContent="历史交叉校验："+summary+(recent.length?"。最近异常："+recent.join("；"):"。当前可核对记录未发现差异。");}
  $("sourceNote").textContent=store.source_note||"";
 }catch(error){
  $("status").textContent="数据读取失败";
  $("updated").textContent="读取错误："+(error?.message||"未知错误");
  $("flowRows").textContent="数据暂时无法载入，请稍后刷新。";
 }
}
document.querySelectorAll(".period").forEach(b=>b.addEventListener("click",()=>{days=b.dataset.days;document.querySelectorAll(".period").forEach(x=>x.classList.toggle("active",x===b));if(store)render()}));$("refresh").addEventListener("click",load);load();