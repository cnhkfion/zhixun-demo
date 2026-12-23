/* 智巡 · 区域风险看板。复用体验站的本地归档，查询和筛选不改写报告。 */
(() => {
  'use strict'
  const root = document.getElementById('panorama')
  if (!root) return
  const modes = { repeat:'连续失分率', current:'本轮失分率', change:'两轮变化' }
  const descriptions = {
    repeat:'两轮都失分的门店数 ÷ 两轮可比门店数。',
    current:'2026 年失分的门店数 ÷ 两轮可比门店数。',
    change:'同一批门店 2026 年失分率减去 2025 年失分率，正值表示上升。'
  }
  const pageSize = 6
  const html = s => String(s ?? '').replace(/[<>&"']/g, c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
  const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+({
    down:'M6 9l6 6 6-6', right:'M9 5l7 7-7 7', left:'M15 5l-7 7 7 7',
    arrow:'M4 12h16m-7-7 7 7-7 7',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9v.3'
  })[key]+'"/></svg>'
  const fmt = n => String(Math.round(n*10)/10)
  const pc = (v,n) => n ? fmt(100*v/n)+'%' : '—'
  const areaName = k => k || '全国'
  const signed = x => (x > 0 ? '+' : x < 0 ? '−' : '')+fmt(Math.abs(x))
  const state = { region:'', code:'', mode:'repeat', site:'', detail:false, page:0 }
  let records, loading, serial = 0
  const byCode = (a,b) => a.code.localeCompare(b.code,'en',{numeric:true})

  // 与下方复查清单共用口径。单项需同时满足适用、同店、同编号、同名。
  async function yearMap(year) {
    const source = await window.api('analytics/portfolio?source=archive&year='+year)
    if (source?.source!=='archive' || Number(source.year)!==year || !source.reports?.length) throw Error('查核归档不可用')
    const sites = new Map()
    for (const r of source.reports) {
      if (!r.siteCode || !String(r.date).startsWith(year+'-')) continue
      const latest = sites.get(r.siteCode)
      if (latest && (latest.date>r.date || (latest.date===r.date && String(latest.id).localeCompare(String(r.id),'en',{numeric:true})>=0))) continue
      const items = new Map()
      for (const i of r.items||[]) {
        if (!i.code || !i.name || i.applicable===false) continue
        items.set(i.code+'|'+i.name,{lost:!!i.issue&&i.deduct>0, deduct:i.deduct, code:i.code, name:i.name, reason:i.description??source.descriptions?.[i.descriptionIndex]??''})
      }
      sites.set(r.siteCode,{...r,items})
    }
    return sites
  }
  function aggregation(pairs) {
    const total=pairs.length
    const before=pairs.filter(x=>x.before.lost).length
    const now=pairs.filter(x=>x.now.lost).length
    const both=pairs.filter(x=>x.now.lost&&x.before.lost).length
    return {pairs,total,before,now,both,
      current:total?now/total:null,repeat:total?both/total:null,change:total?(now-before)/total:null}
  }
  async function prepare() {
    if (records) return records
    if (!loading) loading = (async()=>{
      await window.connect()
      const [first,last] = await Promise.all([yearMap(2025),yearMap(2026)])
      const regions = new Set(), groups = new Map()
      for (const [siteCode,r] of last) {
        const prior = first.get(siteCode)
        if (!prior) continue
        for (const [key,now] of r.items) {
          const before = prior.items.get(key)
          if (!before) continue
          if (r.region) regions.add(r.region)
          if (!groups.has(key)) groups.set(key,{code:now.code,name:now.name,pairs:[]})
          groups.get(key).pairs.push({siteCode,siteName:r.siteName,region:r.region,before,now,from:prior.date,to:r.date})
        }
      }
      if (!groups.size) throw Error('暂无可比较的归档记录')
      const areas = ['',...regions], list=[...groups.values()].sort(byCode)
      for (const item of list) {
        item.stats = new Map(areas.map(region=>[region,aggregation(item.pairs.filter(p=>!region||region===p.region))]))
      }
      const overall = new Map(areas.map(region=>{
        const rows = list.map(i=>i.stats.get(region)).filter(x=>x.total)
        const top = rows.map(x=>x.now).sort((a,b)=>b-a).slice(0,5).reduce((a,b)=>a+b,0)
        const pairs=rows.flatMap(x=>x.pairs)
        return [region,{...aggregation(pairs),sites:new Set(pairs.map(x=>x.siteCode)).size,count:rows.length,top}]
      }))
      return {list,areas,overall}
    })().finally(()=>{loading=null})
    records = await loading
    return records
  }

  function order() {
    const {region,mode} = state
    return records.list.slice().sort((a,b)=>{
      const x=a.stats.get(region),y=b.stats.get(region)
      if (!x.total||!y.total) return Number(!!y.total)-Number(!!x.total)||byCode(a,b)
      return y[mode]-x[mode] || y.both-x.both || y.now-x.now || byCode(a,b)
    })
  }
  function menu(id,label,content,display) {
    return '<label class="pa-pick"><span>'+html(display)+'</span>'+icon('down')+'<select data-key="'+id+'" aria-label="'+label+'">'+content+'</select></label>'
  }
  function option(code,name,selected) {
    return '<option value="'+html(code)+'"'+(selected?' selected':'')+'>'+html(name)+'</option>'
  }
  function metrics() {
    const a=records.overall.get(state.region)
    const diff=a.now-a.before
    return '<div class="pa-overview"><div class="pa-scope">'+menu('area','查看大区',records.areas.map(k=>option(k,areaName(k),k===state.region)).join(''),areaName(state.region))+
      '<small>'+a.sites+' 家门店 · '+a.count+' 项可比</small></div>'+
      '<div><small>本轮失分条目</small><b>'+a.now+'</b><span class="pa-delta '+(diff<0?'pa-fewer':'')+'">'+(diff<0?'↓ ':diff>0?'↑ ':'')+Math.abs(diff)+'</span><small>上轮 '+a.before+' 条</small></div>'+
      '<div><small>同店同项连续失分</small><b>'+a.both+'</b><small>占本轮 '+pc(a.both,a.now)+'</small></div>'+
      '<div><small>失分集中度</small><b>'+pc(a.top,a.now)+'</b><small>前五项共 '+a.top+' 条</small></div></div>'
  }
  function heat(x) {
    if (x===null||x===0) return 0
    const step = state.mode==='current'?0.135:0.075
    return Math.sign(x)*Math.min(5,Math.ceil(Math.abs(x)/step))
  }
  function cell(item,k) {
    const a=item.stats.get(k),v=a[state.mode]
    const active=state.region===k && state.code===item.code
    const delta=state.mode==='change'
    const value=v===null?'—':delta?signed(v*100):pc(state.mode==='repeat'?a.both:a.now,a.total)
    const title=areaName(k)+' · '+item.name+' · '+modes[state.mode]+' '+value+(delta?' 个百分点':'')+' · '+a.total+' 家可比'
    return '<button class="pa-hot" data-level="'+heat(v)+'" data-area="'+html(k)+'" data-code="'+html(item.code)+'" data-key="heat-'+html(k)+'-'+html(item.code)+'" aria-pressed="'+active+'" aria-label="'+html(title)+'" title="'+html(title)+'" '+(a.total?'':'disabled')+'>'+value+'</button>'
  }
  function grid(ranked) {
    const pages=Math.ceil(ranked.length/pageSize)
    const rows=ranked.slice(state.page*pageSize,(state.page+1)*pageSize)
    const tabs=Object.entries(modes).map(([mode,label])=>'<button data-mode="'+mode+'" data-key="'+mode+'" aria-pressed="'+(mode===state.mode)+'">'+label+'</button>').join('')
    const headers=records.areas.map(k=>'<button data-area="'+html(k)+'" data-key="col-'+html(k)+'" aria-pressed="'+(state.region===k)+'">'+html(areaName(k))+(state.region===k?' ↓':'')+'</button>').join('')
    const matrix=rows.map(item=>'<div class="pa-row"><button class="pa-name" data-code="'+html(item.code)+'" data-key="row-'+html(item.code)+'" aria-pressed="'+(item.code===state.code)+'">'+html(item.name)+'</button>'+
        records.areas.map(k=>cell(item,k)).join('')+'</div>').join('')
    const delta=state.mode==='change'
    const legend=delta?'<span>下降</span><i data-level="-4"></i><i data-level="-2"></i><i data-level="0"></i><i data-level="2"></i><i data-level="5"></i><span>上升</span>':'<span>低</span>'+[0,1,2,3,4,5].map(n=>'<i data-level="'+n+'"></i>').join('')+'<span>高</span>'
    return '<div class="pa-map"><div class="pa-head"><div class="pa-switch" role="group" aria-label="风险口径">'+tabs+'</div><div class="pa-legend">'+legend+'</div></div>'+
      '<div class="pa-table" role="group" aria-label="检查项目与大区风险热力图"><div class="pa-row pa-cols"><span>检查项目</span>'+headers+'</div>'+matrix+'</div>'+
      '<div class="pa-bottom"><small>'+(delta?'单位为百分点':'点选色块查看依据')+'</small><div class="pa-pages"><button data-page="-1" data-key="prev" aria-label="上一页项目" '+(!state.page?'disabled':'')+'>'+icon('left')+'</button><span>'+(state.page+1)+' / '+pages+'</span>'+
      '<button data-page="1" data-key="next" aria-label="下一页项目" '+(state.page>=pages-1?'disabled':'')+'>'+icon('right')+'</button></div></div></div>'
  }
  function bar(when,num,total) {
    return '<div class="pa-year"><span>'+when+'</span><div><i style="width:'+pc(num,total)+'"></i></div><b>'+num+' 家</b><span>'+pc(num,total)+'</span></div>'
  }
  function changes(a) {
    const x=a.change*100
    return '<div class="pa-years">'+bar(2025,a.before,a.total)+bar(2026,a.now,a.total)+'</div>'+
      '<div class="pa-comparison">失分率'+(x?'较上轮'+(x>0?'上升 ':'下降 ')+fmt(Math.abs(x))+' 个百分点':'与上轮持平')+'</div>'
  }
  function suggested(item,a,repeaters) {
    if (!repeaters.length) return a.now?'本轮失分的 '+a.now+' 家门店上轮均未失分，可逐店核对本次记录。':'本轮没有失分记录。可查看两轮原文，核对执行情况。'
    const counts=new Map()
    repeaters.forEach(x=>counts.set(x.region,(counts.get(x.region)||0)+1))
    const ranked=[...counts].sort((a,b)=>b[1]-a[1])
    const area=!state.region && ranked[0][1]>(ranked[1]?.[1]??0)?ranked[0]:null
    const target=area?html(area[0])+'的 '+area[1]+' 家连续失分门店':'这 '+a.both+' 家门店'
    if (item.name==='商品新鲜度') return '建议先查'+target+'，核对保质期巡检记录和在售商品日期。'
    if (item.name==='折扣标签使用') return '建议先查'+target+'，对照折扣审批记录、价签和收银小票。'
    return '建议先查'+target+'，比对两轮记录，并核实期间的整改凭证。'
  }
  function proof(p) {
    return '<div class="pa-proof">'+[[p.from,p.before],[p.to,p.now]].map(([date,it])=>'<div><span>'+html(date)+'</span><b>'+(it.lost?'扣 '+html(it.deduct)+' 分':'未失分')+'</b><p>'+html(it.lost?it.reason||'失分，待核对现场记录。':'本次查核未记录失分。')+'</p></div>').join('')+'</div>'
  }
  function insight(item) {
    const a=item.stats.get(state.region)
    const repeaters=a.pairs.filter(p=>p.now.lost&&p.before.lost)
    // 全国默认先显示连续失分最集中的大区，便于直接核实建议。
    const regionalCount=k=>item.stats.get(k)?.both||0
    repeaters.sort((a,b)=>regionalCount(b.region)-regionalCount(a.region)||a.siteCode.localeCompare(b.siteCode))
    let stores=repeaters
    if (state.mode!=='repeat'||!stores.length) stores=stores.concat(a.pairs.filter(p=>p.now.lost&&!p.before.lost))
    if (state.mode==='change') stores=stores.concat(a.pairs.filter(p=>!p.now.lost&&p.before.lost))
    if (!stores.length) stores=a.pairs
    const selected=(state.detail&&stores.find(p=>p.siteCode===state.site))||stores[0]
    const title=menu('item','选择检查项目',records.list.map(i=>option(i.code,i.code+' '+i.name,i.code===state.code)).join(''),item.name)
    const header='<div class="pa-focus"><small>'+html(areaName(state.region))+' · '+a.total+' 家可比门店</small>'+title+'</div>'
    if(!selected) return '<div class="pa-insight">'+header+'<p>该大区暂无两轮可比数据。</p></div>'
    const picker=menu('store','选择门店核对记录',stores.map(s=>option(s.siteCode,s.siteName+' · '+s.region+(state.mode==='repeat'?'':s.now.lost?s.before.lost?' · 连续失分':' · 本轮失分':s.before.lost?' · 上轮失分':''),s===selected)).join(''),selected.siteName)
    const content=state.detail?'<div class="pa-source">'+picker+proof(selected)+'</div>':
      '<div class="pa-main"><div><b>'+a.both+'</b><span> 家连续失分</span><small>占可比门店 '+pc(a.both,a.total)+'</small></div>'+changes(a)+'</div><p>'+suggested(item,a,repeaters)+'</p>'
    const cta='<button class="pa-more" data-key="proof">'+(state.detail?'返回趋势':repeaters.length?'查看逐店记录':'查看记录')+'</button>'+
       (selected.before.lost&&selected.now.lost?'<button class="pa-drill" data-key="drill" data-site="'+html(selected.siteCode)+'">核对并复查 '+icon('arrow')+'</button>':'')
    return '<div class="pa-insight" aria-live="polite">'+header+content+'<div class="pa-actions">'+cta+'</div></div>'
  }
  function paint(movePage=false) {
    const ranked=order()
    if(movePage) state.page=Math.max(0,Math.floor(ranked.findIndex(i=>i.code===state.code)/pageSize))
    const item=ranked.find(x=>x.code===state.code)||ranked[0]
    state.code=item.code
    const focusKey=root.contains(document.activeElement)?document.activeElement.dataset.key:null
    root.innerHTML='<div class="pa-frame">'+metrics()+'<div class="pa-body">'+grid(ranked)+insight(item)+'</div></div>'+
      '<details class="pa-note"><summary>'+icon('info')+' 统计口径与数据说明 '+icon('down')+'</summary><p>'+
      descriptions[state.mode]+' 按所选范围从高到低排列。每年取同店最后一份报告，仅比对两轮均适用、编号和名称一致的项目。有异常且实际扣分才算失分。</p>'+
      '<p>同店同项在两轮都扣分，计为一条连续失分。集中度为本轮失分条目最多的五个项目占全部失分条目的比例。一个门店可能涉及多个项目。连续失分是复查线索，不能据此认定整改后复发。</p></details>'
    if(focusKey) {
      const next=[...root.querySelectorAll('[data-key]')].find(b=>b.dataset.key===focusKey&&!b.disabled)
      ;(next||root.querySelector('.pa-hot[aria-pressed="true"]'))?.focus({preventScroll:true})
    }
    window.dispatchEvent(new CustomEvent("zx:scope",{detail:{region:state.region,issue:item.name}}))
    return {region:state.region,issue:item.name,code:state.code,metric:state.mode,count:item.stats.get(state.region).both}
  }
  function resetDetail() {state.detail=false;state.site=''}
  async function select(region='',issue='',options={}) {
    const req=++serial
    try {
      await prepare()
      if(req!==serial) return
      const key=region==='全国'?'':region
      state.region=records.areas.includes(key)?key:''
      state.mode=Object.prototype.hasOwnProperty.call(modes,options.metric)?options.metric:'repeat'
      const top=order()[0]
      state.code=(records.list.find(i=>i.code===issue||i.name===issue)||top).code
      resetDetail()
      return paint(true)
    } catch(e) {
      if(req===serial) root.innerHTML='<div class="pa-status" role="alert">模拟归档未能载入。<button data-key="retry">重新加载</button></div>'
      return null
    }
  }
  root.addEventListener('change',e=>{
    const {value,dataset}=e.target
    if(dataset.key==='area') select(value,'',{metric:state.mode})
    if(dataset.key==='item') select(state.region,value,{metric:state.mode})
    if(dataset.key==='store') {state.site=value;paint()}
  })
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled) return
    const {key,mode,code,area,page,site}=b.dataset
    if(key==='retry'){ location.reload();return }
    if(key==='drill') {
      const i=records.list.find(x=>x.code===state.code)
      window.zxDrill(state.region,i.name,site)
    } else if(key==='proof') {
      state.detail=!state.detail; paint()
    } else if(page) {
      state.page+=Number(page);state.code=order()[state.page*pageSize].code;resetDetail();paint()
    } else if(mode) select(state.region,'',{metric:mode})
    else if(code||area!==undefined) select(area??state.region,code||'',{metric:state.mode})
  })
  window.zxPanorama={select}
  root.innerHTML='<div class="pa-status" role="status">正在读取两轮查核记录…</div>'
  select()
})()
