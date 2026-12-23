/* 智巡 · 同店同项对照。只读取当前会话可见的年度归档。复查清单保留在此页面内。 */
(() => {
  'use strict'
  const root = document.getElementById('traceRoot')
  if (!root) return
  const style = document.createElement('style')
  style.textContent = `
#traceRoot{--tr-red:#cb1636;--tr-muted:#60616a;--tr-line:#e2e2e7;background:#fff;color:#19191c;border-radius:28px;text-align:left;line-height:1.5;font-size:15px;font-variant-numeric:tabular-nums;container:trace/inline-size}
#traceRoot *{box-sizing:border-box}
#traceRoot [hidden]{display:none!important}
#traceRoot button,#traceRoot select{font:inherit;font-weight:550;line-height:1.36;appearance:none;border:0;color:inherit;background:none;cursor:pointer;margin:0;padding:0;transition:color .16s,background .16s,border-color .16s}
#traceRoot button:focus-visible,#traceRoot select:focus-visible{outline:3px solid #5278df;outline-offset:2px}
#traceRoot button:hover,#traceRoot select:hover{color:var(--tr-red)}
#traceRoot svg{display:block;flex:none;width:19px;height:19px;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;fill:none}
#traceRoot .tr-layout{display:grid;align-items:stretch;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);padding:clamp(20px,3.1cqi,42px);gap:clamp(20px,3.4cqi,50px)}
#traceRoot .tr-filters,#traceRoot .tr-flex,#traceRoot .tr-nav,#traceRoot .tr-add,#traceRoot .tr-list,#traceRoot .tr-source,#traceRoot .tr-score,#traceRoot .tr-actions{display:flex;align-items:center;gap:10px}
#traceRoot .tr-flex,#traceRoot .tr-actions{justify-content:space-between}
#traceRoot .tr-filters{width:100%}
#traceRoot label{position:relative;min-width:0;font-weight:550}
#traceRoot select{border-radius:12px;background:#f3f3f6;padding:11px 36px 11px 16px;width:100%;text-overflow:ellipsis}
#traceRoot label:first-child{flex:none}
#traceRoot label:last-child{max-width:calc(100% - 95px)}
#traceRoot label svg{pointer-events:none;position:absolute;right:10px;top:50%;transform:translateY(-50%);width:17px}
#traceRoot .tr-stats{display:flex;align-items:center;justify-content:space-between;margin:26px 0 18px;gap:5px}
#traceRoot .tr-stats strong{display:block;font-size:clamp(37px,4.3cqi,54px);letter-spacing:-.055em;font-weight:680;line-height:1.12;margin-bottom:5px}
#traceRoot .tr-stats span{font-size:14px;color:var(--tr-muted)}
#traceRoot .tr-stats div:last-child strong,#traceRoot .tr-stats div:last-child span{color:var(--tr-red)}
#traceRoot .tr-stats svg{color:#c0c0c6;width:22px;height:22px}
#traceRoot .tr-band{display:flex;gap:clamp(1px,.23cqi,4px);height:26px;margin-bottom:27px}
#traceRoot .tr-band i{flex:1;max-width:9%;background:#e3e3e9;border-radius:30px;transform-origin:bottom}
#traceRoot .tr-band i.tr-hit{background:var(--tr-red)}
#traceRoot .tr-band i.tr-one{background:#f5adb4}
#traceRoot .tr-choice{color:var(--tr-muted);font-size:13px;margin-bottom:10px}
#traceRoot .tr-choice b{font-size:15px;color:#19191c;font-weight:630}
#traceRoot .tr-stores{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#traceRoot .tr-stores button{display:flex;align-items:center;justify-content:space-between;border:1px solid #e9e9ec;border-radius:11px;padding:11px clamp(8px,1.2cqi,16px);gap:4px;text-align:left;min-height:44px;font-size:clamp(13px,1.32cqi,15px)}
#traceRoot .tr-stores button span:last-child{font-size:12px;color:#686971;white-space:nowrap}
#traceRoot .tr-stores button:hover{background:#faf7f8}
#traceRoot .tr-stores [aria-pressed=true],#traceRoot .tr-stores [aria-pressed=true]:hover{background:#fff0f2;border-color:#ffccd1;color:#ba0e2e}
#traceRoot .tr-stores [aria-pressed=true] span:last-child{color:inherit}
#traceRoot .tr-none{padding:28px 0;color:var(--tr-muted)}
#traceRoot .tr-detail{min-width:0;background:#f7f7f9;border-radius:21px;padding:clamp(20px,2.8cqi,36px);display:flex;flex-direction:column;align-self:stretch;scroll-margin-top:12px}
#traceRoot .tr-caption{color:var(--tr-muted);font-size:13px}
#traceRoot .tr-title{margin-top:5px;display:block;font-weight:680;font-size:clamp(23px,2.6cqi,32px);letter-spacing:-.035em;line-height:1.25}
#traceRoot .tr-nav{gap:8px}
#traceRoot .tr-nav button,#traceRoot .tr-close{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#fff;border:1px solid #e3e3e8}
#traceRoot .tr-nav button:hover,#traceRoot .tr-close:hover{background:#efeff2}
#traceRoot .tr-nav svg{width:17px}
#traceRoot .tr-table{margin-top:22px}
#traceRoot .tr-table>div{display:grid;grid-template-columns:1fr 1.17fr 1fr;gap:12px;align-items:center;padding:13px 0;border-bottom:1px solid var(--tr-line);font-size:15px;font-weight:550}
#traceRoot .tr-table>div:first-child{font-weight:450;font-size:13px;padding:0 0 9px;color:var(--tr-muted)}
#traceRoot .tr-table>div>*:last-child{text-align:right}
#traceRoot .tr-score{gap:9px;justify-content:space-between}
#traceRoot .tr-meter{display:block;background:#e1e1e6;height:5px;border-radius:4px;flex:1;min-width:22px;max-width:100px}
#traceRoot .tr-meter i{display:block;background:#595963;border-radius:4px;height:100%;transform-origin:left}
#traceRoot .tr-penalty{color:var(--tr-red);font-weight:630}
#traceRoot .tr-source{color:#53545e;font-size:13px;gap:4px;margin-top:8px;padding:5px 0;align-self:flex-start}
#traceRoot .tr-source svg{width:15px;height:15px;transition:transform .2s}
#traceRoot .tr-source[aria-expanded=true] svg{transform:rotate(180deg)}
#traceRoot .tr-excerpt{font-size:13px;line-height:1.65;border-left:2px solid #d8d8de;padding-left:12px;margin-top:5px;color:#585963}
#traceRoot .tr-excerpt>div+div{margin-top:7px}
#traceRoot .tr-note{padding:19px 0 20px;text-wrap:pretty;line-height:1.65;font-size:15px;color:#45454c}
#traceRoot .tr-note b{display:block;text-wrap:balance;margin-bottom:6px;color:#19191c;font-size:16px;letter-spacing:-.015em}
#traceRoot .tr-actions{margin-top:auto;flex-wrap:wrap;gap:6px}
#traceRoot .tr-add,#traceRoot .tr-list{gap:6px;font-size:14px;white-space:nowrap;min-height:44px;justify-content:center}
#traceRoot .tr-add{background:var(--tr-red);color:white;border-radius:99px;padding:11px 18px}
#traceRoot .tr-add:hover{background:#a80f2a;color:white}
#traceRoot .tr-add[aria-pressed=true]{background:#222228}
#traceRoot .tr-add svg,#traceRoot .tr-list svg{width:17px;height:17px}
#traceRoot .tr-list i{font-size:12px;display:grid;place-items:center;padding:2px 6px;border-radius:20px;background:#e7e7ed;min-width:22px;font-weight:650;font-style:normal}
#traceRoot .tr-list.tr-live i{color:white;background:var(--tr-red)}
#traceRoot .tr-hint{text-wrap:balance;font-size:12px;color:var(--tr-muted);line-height:1.6;margin:16px 0 0}
#traceRoot dialog{padding:24px;border:0;border-radius:24px;width:min(495px,93vw);color:#19191c;background:#fff;max-height:78svh;overscroll-behavior:contain;box-shadow:0 20px 100px #07071330;font-size:15px}
#traceRoot dialog::backdrop{background:#10101866;backdrop-filter:blur(7px)}
#traceRoot .tr-close{background:#f6f6f8;border:none}
#traceRoot .tr-planrow{border-top:1px solid var(--tr-line);padding:14px 0;gap:8px}
#traceRoot .tr-planrow button{display:block;text-align:left;min-height:40px}
#traceRoot .tr-planrow span{display:block;color:var(--tr-muted);font-size:13px;font-weight:440;margin-top:4px}
#traceRoot .tr-planrow button:last-child{color:#b51d39;flex:none;padding:8px}
#traceRoot .tr-status{display:grid;min-height:310px;align-content:center;justify-items:center;gap:16px;font-size:15px;color:var(--tr-muted)}
#traceRoot .tr-status button,#traceRoot .tr-none button{color:var(--tr-red);display:block;padding:12px 0}
@keyframes traceLift{0%{opacity:.2;transform:translateY(7px)}}
@keyframes traceGrow{0%{opacity:.25;transform:scaleY(.3)}}
@keyframes traceLength{0%{transform:scaleX(.2)}}
@media(prefers-reduced-motion:no-preference){
#traceRoot .tr-band i{animation:traceGrow .36s cubic-bezier(.23,.74,.29,1) both}
#traceRoot .tr-meter i{animation:traceLength .4s ease-out}
#traceRoot .tr-detail>*:not(.tr-actions),#traceRoot .tr-stores{animation:traceLift .26s ease-out}
}
@container trace (max-width:810px){
#traceRoot .tr-layout{grid-template-columns:1fr;gap:21px}
#traceRoot .tr-stores{grid-template-columns:repeat(3,minmax(0,1fr))}
#traceRoot .tr-stores button{font-size:14px;padding:10px 12px}
#traceRoot .tr-title{font-size:25px}
#traceRoot .tr-nav button{width:40px;height:40px}
#traceRoot .tr-band{height:20px;margin-bottom:20px}
#traceRoot .tr-stats{margin:19px 0 14px}
#traceRoot .tr-stats strong{font-size:39px}
#traceRoot .tr-detail{padding:22px}
}
@container trace (max-width:575px){
#traceRoot .tr-stores{grid-template-columns:repeat(2,minmax(0,1fr))}
#traceRoot .tr-filters{gap:8px}
#traceRoot select{font-size:15px;padding-left:12px;padding-right:30px}
#traceRoot label:last-child{max-width:calc(100% - 86px)}
#traceRoot .tr-stores button{padding:9px 10px}
#traceRoot .tr-stats span{font-size:13px}
#traceRoot .tr-stats strong{font-size:34px}
#traceRoot .tr-stats svg{width:17px}
#traceRoot .tr-detail{padding:16px;margin-inline:-8px}
#traceRoot .tr-table>div{gap:6px;font-size:14px}
#traceRoot .tr-table>div:first-child{font-size:12px}
#traceRoot .tr-score{gap:5px}
#traceRoot .tr-meter{max-width:58px}
#traceRoot .tr-title{font-size:22px}
#traceRoot .tr-note{font-size:14px}
#traceRoot .tr-note b{font-size:15px}
#traceRoot .tr-caption{font-size:12px}
#traceRoot .tr-add,#traceRoot .tr-list{font-size:13px;gap:4px}
#traceRoot .tr-add{padding-inline:13px}
#traceRoot .tr-choice{font-size:12px}
}
@container trace (max-width:380px){
#traceRoot .tr-layout{padding:18px 14px}
#traceRoot .tr-stores button{font-size:13px;padding:9px 7px}
#traceRoot .tr-stores button span:last-child{font-size:11px}
#traceRoot .tr-detail{margin-inline:-5px;padding:15px 12px}
#traceRoot .tr-meter{display:none}
#traceRoot .tr-table>div{grid-template-columns:auto 1fr auto;gap:6px;font-size:13px}
#traceRoot .tr-table>div>*:nth-child(2){justify-self:center}
#traceRoot .tr-stats svg{width:13px}
#traceRoot .tr-stats span{font-size:12px}
#traceRoot .tr-add{padding-inline:11px}
#traceRoot .tr-list svg{display:none}
#traceRoot .tr-nav button{width:36px;height:36px}
#traceRoot .tr-title{font-size:20px}
}
@container trace (max-width:310px){
#traceRoot .tr-stores button span:last-child,#traceRoot .tr-stats svg,#traceRoot .tr-add svg{display:none}
#traceRoot .tr-stores button{justify-content:center}
#traceRoot .tr-title{font-size:18px}
#traceRoot .tr-add,#traceRoot .tr-list{font-size:12px}
#traceRoot .tr-layout{padding-inline:12px}
#traceRoot .tr-stats span{font-size:11px}
}
`
  document.head.append(style)
  const esc = s => String(s ?? '').replace(/[&<>"']/g,k => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+({
    down:'M6 9l6 6 6-6',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',minus:'M4 12h16',
    plus:'M12 4v16M4 12h16',close:'M6 6l12 12M6 18L18 6',list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1'
  }[name])+'"/></svg>'
  const f = n => Number.isFinite(n) ? String(Math.round(n*100)/100) : '—'
  const DEFAULT = '商品新鲜度'
  const plan = new Map()
  let region='', issue=DEFAULT, selected='', data, loading, queryId=0, active
  const find = sel => root.querySelector(sel)
  const recommendations = {
    '商品新鲜度':'先调阅两轮之间的保质期巡检和整改验收记录，再到货架抽查商品日期与在售状态。',
    '折扣标签使用':'对照折扣审批记录与价签，抽查收银小票，核实折扣商品是否按要求贴标。',
    '档期陈列':'对照档期陈列方案与整改照片，再到场核对对应货架和商品。',
    '商品层数':'调出陈列标准和前次复核记录，到相同货架抽查商品层数。',
    '库区准确率':'回看前次差异及处理记录，抽查实物与系统库位能否对应。',
    '新品出样':'对照新品到货日期和出样清单，抽查到货商品是否已在货架展示。',
    '折扣商品出样':'对照折扣清单、上架记录和现场出样，核对商品与标识。',
    'B2C打包温控':'核对打包温度记录、异常处置和验收凭证，现场抽查一笔打包过程。',
    '出清出样':'调取出清清单与上次验收记录，到现场核对商品是否按要求出样。',
    '滞销出样':'按滞销清单核对上次处理记录，再抽查现场陈列。'
  }
  // Match the two latest yearly observations only when site, item code and name all agree.
  async function archive(year){
    const raw=await window.api('analytics/portfolio?source=archive&year='+year)
    if(raw.source!=='archive'||Number(raw.year)!==year||!raw.reports?.length) throw Error('归档不可用')
    const reports=new Map()
    for(const r of raw.reports){
      if(!r.siteCode || !String(r.date).startsWith(year+'-'))continue
      const prev=reports.get(r.siteCode)
      if(prev && (prev.date>r.date || (prev.date===r.date&&String(prev.id).localeCompare(String(r.id),'en',{numeric:true})>=0)))continue
      const rows=new Map()
      for(const i of r.items||[]){
        if(!i.code||!i.name||i.applicable===false)continue
        rows.set(i.code+'|'+i.name,{...i,description:i.description??raw.descriptions?.[i.descriptionIndex]??''})
      }
      reports.set(r.siteCode,{...r,rows})
    }
    return reports
  }
  async function load(){
    if(data)return data
    if(!loading)loading=(async()=>{
      await window.connect()
      const [past,now]=await Promise.all([archive(2025),archive(2026)])
      const items=new Map(), regions=new Set()
      for(const cur of now.values()){
        const pre=past.get(cur.siteCode)
        if(!pre)continue
        if(cur.region)regions.add(cur.region)
        for(const [key,it] of cur.rows){
          const prior=pre.rows.get(key)
          if(!prior)continue
          if(!items.has(key))items.set(key,{code:it.code,name:it.name,stores:[]})
          items.get(key).stores.push({cur,pre,it,prior,once:!!it.issue&&it.deduct>0,twice:!!it.issue&&it.deduct>0&&!!prior.issue&&prior.deduct>0})
        }
      }
      if(!items.size)throw Error('缺少可比记录')
      data={items:[...items.values()],regions:[...regions]}
      return data
    })().finally(()=>{loading=null})
    return loading
  }
  function getView(area, name){
    area=area==='全国'?'':area
    if(area&&!data.regions.includes(area))throw Error('未找到该大区')
    const options=data.items.map(x=>{
      const pairs=x.stores.filter(p=>!area||area===p.cur.region)
      const hits=pairs.filter(p=>p.twice).sort((a,b)=>a.cur.siteCode.localeCompare(b.cur.siteCode))
      return {issue:x.name,code:x.code,region:area,pairs,hits,count:hits.length,total:pairs.length,current:pairs.filter(p=>p.once).length}
    }).sort((a,b)=>b.count-a.count || a.code.localeCompare(b.code))
    const result=options.find(o=>o.issue===(name||DEFAULT)||o.code===name||o.code+' '+o.issue===name)
    if(!result)throw Error('未找到该条款')
    return {...result,options}
  }
  window.zxOverview=async()=>{
    await load()
    const rows=getView('',DEFAULT).options
    return {rows,regions:data.regions.slice(),stores:rows[0].pairs.map(p=>p.cur)}
  }
  window.traceSummary=async(area='',name=DEFAULT)=>{
    await load()
    const {total,current,count,hits,region,issue}=getView(area,name)
    return {total,current,count,names:hits.map(p=>p.cur.siteName),codes:hits.map(p=>p.cur.siteCode),region,issue}
  }
  function template(){
    root.innerHTML=`<div class="tr-layout">
      <div>
        <div class="tr-filters">
          <label><select aria-label="复查大区" id="traceRegion"></select>${icon('down')}</label>
          <label><select aria-label="复查项目" id="traceItem"></select>${icon('down')}</label>
        </div>
        <div id="traceCohort" aria-live="polite"></div>
        <div id="traceStores"></div>
      </div>
      <div class="tr-detail" id="traceCard" role="region" aria-label="两轮稽核对照" tabindex="-1"></div>
    </div>
    <dialog aria-labelledby="tracePlanTitle" id="tracePlan">
      <div class="tr-flex"><strong id="tracePlanTitle" class="tr-title">复查清单</strong><button class="tr-close" data-do="dismiss" type="button" aria-label="关闭复查清单">${icon('close')}</button></div>
      <div class="tr-caption" style="margin:8px 0 20px">本次体验已选项目，刷新页面后清空。点击门店回看依据。</div>
      <div id="traceEntries"></div>
    </dialog>`
    find('#traceRegion').onchange=e=>window.showTrace(e.target.value,issue)
    find('#traceItem').onchange=e=>window.showTrace(region,e.target.value)
  }
  function render(){
    if(!find('#traceCard'))template()
    const {total,current,count,options,hits}=active
    const regions=find('#traceRegion'),items=find('#traceItem')
    regions.replaceChildren(...['',...data.regions].map(r=>new Option(r||'全国',r)))
    regions.value=region
    items.replaceChildren(...options.map(o=>new Option(o.issue+' · '+o.count+' 家',o.issue)))
    items.value=issue
    const colors=Array.from({length:total},(_,n)=>'<i class="'+(n<count?'tr-hit':n<current?'tr-one':'')+'" style="animation-delay:'+Math.min(300,n*9)+'ms"></i>').join('')
    find('#traceCohort').innerHTML=`<div class="tr-stats">
      <div><strong>${total}</strong><span>两轮可比门店</span></div>${icon('next')}
      <div><strong>${current}</strong><span>本轮失分</span></div>${icon('next')}
      <div><strong>${count}</strong><span>两轮均失分</span></div>
    </div><div class="tr-band" role="img" aria-label="每条代表一家门店。红色为连续失分 ${count} 家，浅红色为仅本轮失分 ${current-count} 家，灰色为本轮未失分 ${total-current} 家。">${colors}</div>`
    find('#traceStores').innerHTML=hits.length?`<div class="tr-choice tr-flex"><b>连续失分门店</b><span>点选门店，核对记录</span></div>
      <div class="tr-stores">${hits.map(({cur},i)=>`<button type="button" data-at="${i}" aria-pressed="false" aria-controls="traceCard"><span>${esc(cur.siteName)}</span><span>${esc(cur.region)}</span></button>`).join('')}</div>`:
      '<div class="tr-none">该范围没有连续两轮失分的门店。<button type="button" data-do="top">查看当前大区高频项目 ›</button></div>'
    drawCard()
  }
  const keyOf=p=>JSON.stringify([p.cur.siteCode,p.it.code,p.it.name])
  function listButton(){
    return `<button class="tr-list ${plan.size?'tr-live':''}" type="button" data-do="view" aria-haspopup="dialog">${icon('list')}复查清单<i>${plan.size}</i></button>`
  }
  function actionMarkup(pair){
    const saved=plan.has(keyOf(pair))
    return `<button class="tr-add" data-do="save" type="button" aria-pressed="${saved}">${saved?icon('minus')+'移出复查清单':icon('plus')+'加入复查清单'}</button>${listButton()}`
  }
  function drawCard(){
    const pairs=active.hits, idx=pairs.findIndex(p=>p.cur.siteCode===selected)
    const card=find('#traceCard')
    root.querySelectorAll('[data-at]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)))
    if(idx<0){
      card.innerHTML='<strong class="tr-title">暂无对照门店</strong><div class="tr-note">可切换大区或选择其他条款。系统只比对同一门店、同一条款的两年记录。</div><div class="tr-actions">'+listButton()+'</div>'
      return
    }
    const p=pairs[idx],{pre,cur,prior,it}=p
    const row=(r,k)=>`<div><span>${esc(r.date)}</span><span class="tr-score">${f(r.score)}%<i class="tr-meter" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,Number(r.score)||0))}%"></i></i></span><span class="tr-penalty">${f(k.deduct)} 分</span></div>`
    const quote=(r,k)=>`<div><b>${esc(r.date)}　归档编号 ${esc(r.id)} · ${esc(k.code)}</b><br>${esc(k.description||k.name)}　实得 ${f(k.points)} / ${f(k.max)} 分</div>`
    const delta=Math.round((cur.score-pre.score)*100)/100
    const compare=delta===0?'门店得分率持平':(delta>0?'门店得分率提高 ':'门店得分率下降 ')+f(Math.abs(delta))+' 个百分点'
    const prompt=recommendations[issue]||'核对两轮记录中的具体情形，调取整改凭证和验收记录，再到店抽查相同环节。'
    card.innerHTML=`
      <div class="tr-flex"><div aria-live="polite">
        <div class="tr-caption">${esc(cur.district||cur.region)} · ${esc(cur.siteCode)}</div>
        <strong class="tr-title">${esc(cur.siteName)}</strong>
      </div>${pairs.length>1?`<div class="tr-nav"><button type="button" data-do="prev" aria-label="上一家门店">${icon('prev')}</button><button type="button" data-do="next" aria-label="下一家门店">${icon('next')}</button></div>`:''}</div>
      <div class="tr-table">
        <div><span>查核日期</span><span>门店得分率</span><span>本项扣分</span></div>
        ${row(pre,prior)}${row(cur,it)}
      </div>
      <button type="button" class="tr-source" data-do="source" aria-expanded="false" aria-controls="traceSource">核对归档原文 · ${esc(it.code)} ${esc(issue)}${icon('down')}</button>
      <div id="traceSource" class="tr-excerpt" hidden>${quote(pre,prior)}${quote(cur,it)}</div>
      <div class="tr-note"><b>${compare}，${esc(issue)}${delta>0?'仍':'连续两轮'}失分。</b>${esc(prompt)}</div>
      <div class="tr-actions">${actionMarkup(p)}</div>
      <div class="tr-hint">年度模拟归档 · 连续失分是复查线索，是否在整改后复发仍需查证。</div>`
  }
  function openPlan(){
    const modal=find('#tracePlan')
    find('#traceEntries').innerHTML=plan.size?[...plan.values()].map(({pair:{cur,it}},n)=>
      `<div class="tr-flex tr-planrow"><button type="button" data-open="${n}">${esc(cur.siteName)}　›<span>${esc(cur.region)} · ${esc(it.code)} ${esc(it.name)}</span></button>
      <button type="button" data-del="${n}" aria-label="移除${esc(cur.siteName)}的${esc(it.name)}">移除</button></div>`
    ).join(''):'<div class="tr-none">还没有选定门店。核对两轮记录后，可将门店和条款一起加入清单。</div>'
    if(!modal.open)modal.showModal()
  }
  function revealCard(){
    const card=find('#traceCard'),box=card.getBoundingClientRect()
    if(box.top<72||box.bottom>innerHeight+16)card.scrollIntoView({block:'start'})
    card.focus({preventScroll:true})
  }
  function refreshActions(){
    const pair=active.hits.find(p=>p.cur.siteCode===selected)
    find('.tr-actions').innerHTML=pair?actionMarkup(pair):listButton()
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {at,open,del,do:op}=b.dataset
    const pairs=active?.hits||[]
    const i=pairs.findIndex(p=>p.cur.siteCode===selected)
    if(at!==undefined){
      selected=pairs[+at].cur.siteCode
      drawCard()
      if(root.clientWidth<=810)revealCard()
    }else if(del!==undefined){
      plan.delete([...plan.keys()][+del])
      refreshActions()
      openPlan()
      const target=find('[data-del="'+del+'"]')||find('.tr-close')
      target.focus({preventScroll:true})
    }else if(open!==undefined){
      const item=[...plan.values()][+open]
      find('#tracePlan').close()
      window.showTrace(item.region,item.pair.it.name,item.pair.cur.siteCode).then(revealCard)
    }else if(op==='prev'||op==='next'){
      selected=pairs[(i+(op==='prev'?-1:1)+pairs.length)%pairs.length].cur.siteCode
      drawCard()
      find('[data-do="'+op+'"]').focus({preventScroll:true})
    }else if(op==='source'){
      const div=find('#traceSource')
      div.hidden=!div.hidden
      b.setAttribute('aria-expanded',String(!div.hidden))
    }else if(op==='save'&&pairs[i]){
      const pair=pairs[i],key=keyOf(pair)
      if(plan.has(key))plan.delete(key)
      else plan.set(key,{region,pair})
      refreshActions()
      find('[data-do="save"]').focus({preventScroll:true})
    }else if(op==='view')openPlan()
    else if(op==='dismiss')find('#tracePlan').close()
    else if(op==='top')window.showTrace(region,active.options[0].issue)
    else if(op==='retry')window.showTrace(region,issue)
  })
  window.showTrace=async(area='',name=DEFAULT,site='')=>{
    const ticket=++queryId
    if(!data)root.innerHTML='<div class="tr-status" role="status">正在比对两年模拟归档…</div>'
    try{
      await load()
      if(ticket!==queryId)return
      active=getView(area,name)
      region=active.region
      issue=active.issue
      selected=active.hits.some(p=>p.cur.siteCode===site)?site:(active.hits[0]?.cur.siteCode||'')
      render()
    }catch(error){
      if(ticket!==queryId)return
      root.innerHTML='<div class="tr-status" role="alert">暂时无法比对该范围的两轮记录。<button type="button" data-do="retry">重新读取</button></div>'
    }
  }
  window.showTrace()
})()
