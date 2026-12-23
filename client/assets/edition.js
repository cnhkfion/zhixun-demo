// Public edition. The cover, regional view and drill-down share the two demo archives.
;(()=>{
 'use strict'
 const by=id=>document.getElementById(id)
 const evidence=by('evidence')
 let scope={region:'',issue:'商品新鲜度'}
 window.addEventListener('zx:scope',({detail})=>{
   const next={region:detail.region||'',issue:detail.issue||'商品新鲜度'}
   if(scope.region!==next.region||scope.issue!==next.issue||by('traceRegion')?.value!==next.region||by('traceItem')?.value!==next.issue){
     scope=next
     window.showTrace(next.region,next.issue)
   }
 })
 window.zxRisk=(region='',issue='',metric='repeat')=>{
   pauseAI()
   if(!by('guideBar').hidden)endGuide()
   evidence.open=false
   window.zxPanorama?.select(region,issue,{metric})
   pageTo('risk')
 }
 window.zxQuestion=(fromRecord=false)=>{
   const area=fromRecord?by('traceRegion')?.value:scope.region
   const issue=fromRecord?by('traceItem')?.value:scope.issue
   pauseAI()
   by('region').value=area||''
   demoAsk((area||'全国')+'哪些门店在「'+(issue||'商品新鲜度')+'」上连续两轮失分？')
   pageTo('ai')
 }
 window.zxBack=()=>{
   const area=by('traceRegion')?.value||'',item=by('traceItem')?.value||''
   window.zxRisk(area,item)
 }
 window.zxDrill=async(region='',issue='商品新鲜度',code='')=>{
   pauseAI()
   if(!by('guideBar').hidden)endGuide()
   if(scope.region!==region||scope.issue!==issue)await window.zxPanorama?.select(region,issue)
   evidence.open=true
   await window.showTrace(region,issue,code)
   const target=code&&innerWidth<900&&by('traceCard')?'traceCard':'evidence'
   pageTo(target)
 }
 window.zxModule=(i,mobile=false)=>{
   if(!steps[i])return
   if(by('deck').classList.contains('full'))expand()
   if(!by('guideBar').hidden)endGuide()
   if(!show(i))return
   select('modules',i)
   device(mobile)
   pageTo('try')
 }
 function role(key){
   if(!by('guideBar').hidden)endGuide()
   window.zxRoles.select(key)
   pageTo('roles')
 }
 const module=(i,mobile)=>()=>window.zxModule(i,mobile)
 const insight=i=>()=>visitAnalysis(i)
 const risk=()=>window.zxRisk()
 const icon=i=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+i+'"/></svg>'
 const launcher=document.querySelector('.zx-launch')
 ;[
  ['hq','总部','全国简报',steps[2][4]],
  ['area','大区','门店跟进','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15'],
  ['audit','稽核','现场查核',steps[1][4]],
  ['store','门店','整改回复','M4 11v10h16V11M2 8l2-5h16l2 5v1a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0ZM9 20v-5h6v5']
 ].forEach(([key,name,task,path])=>{
   const link=document.createElement('button')
   link.innerHTML=icon(path)+'<b>'+name+'</b><span>'+task+'</span><svg class="ico" aria-hidden="true"><use href="#arrow"/></svg>'
   link.onclick=()=>role(key)
   launcher.append(link)
 })
 const groups=[
   ['标准管理','M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12l2 2 5-5m-7 8h8',[
     ['维护检查清单',()=>{openReuse(0);const edit=document.querySelector('#reuseRoot [data-act="edit"]');if(edit)edit.click()}],
     ['防损检查模板',()=>openReuse(1)],['维保检查模板',()=>openReuse(2)]]],
   ['计划与现场',steps[0][4],[
     ['多团队排期',module(0)],['手机现场查核',module(1,true)],['标签日期提取',insight(5)]]],
   ['自动报告',steps[3][4],[
     ['单店计分明细',module(3)],['全国报告',module(2)],['管理简报',insight(0)]]],
   ['风险洞察','M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0M4 12h4l2-4 4 8 2-4h4',[
     ['风险热力图',risk],['两轮失分对照',()=>window.zxDrill()],['智能问数',insight(7)]]],
   ['整改跟进',steps[4][4],[
     ['门店回复',()=>role('store')],['任务进度',module(4)],['凭证复核',insight(6)]]]
 ]
 const tree=by('tree')
 const root=document.createElement('button')
 root.className='zx-trunk'
 root.innerHTML='<svg aria-hidden="true"><use href="#mark"/></svg>智巡工作台<svg class="ico"><use href="#arrow"/></svg>'
 root.onclick=module(5)
 tree.append(root)
 const grid=document.createElement('div')
 grid.className='zx-branches'
 tree.append(grid)
 groups.forEach(([name,path,leaves],i)=>{
   const group=document.createElement('div')
   const title=document.createElement('h3')
   title.innerHTML=icon(path)+name
   const list=document.createElement('div')
   list.className='zx-leaves'
   leaves.forEach(([text,activate])=>{
     const hit=document.createElement('button')
     hit.innerHTML=text+'<svg class="ico" aria-hidden="true"><use href="#out"/></svg>'
     hit.onclick=activate
     list.append(hit)
   })
   group.append(title,list)
   grid.append(group)
 })
 const mapButtons=Array.from(by('mapMode').children)
 window.zxMap=gallery=>{
   mapButtons.forEach((b,n)=>b.setAttribute('aria-pressed',gallery===!!n))
   by('gallery').hidden=!gallery
   tree.hidden=gallery
   if(gallery)requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
 }
 mapButtons.forEach((b,n)=>b.onclick=()=>{
   window.zxMap(!!n)
   history.replaceState(null,'',n?'#gallery':'#features')
   if(by('features').getBoundingClientRect().top<0)pageTo('features')
 })
 document.querySelectorAll('a[href="#gallery"],a[href="#features"]').forEach(a=>a.addEventListener('click',e=>{
   e.preventDefault()
   if(location.hash!==a.hash)history.pushState(null,'',a.hash)
   routeHash()
 }))
 // A compact overview computed from the same matched site and item records as the full view.
 const preview=by('riskPreview')
 preview.textContent='正在对比两轮查核记录…'
 const span=(text,cls='')=>{
   const x=document.createElement('span')
   x.className=cls
   x.textContent=text
   return x
 }
 window.zxOverview().then(({rows,regions,stores})=>{
   rows.sort((a,b)=>b.count-a.count||b.current-a.current||a.code.localeCompare(b.code))
   const repeated=rows.flatMap(r=>r.hits)
   const current=rows.reduce((a,r)=>a+r.current,0)
   const avg=stores.reduce((v,r)=>v+Number(r.score),0)/stores.length
   const ranking=regions.map(name=>[name,repeated.filter(h=>h.cur.region===name).length]).sort((a,b)=>b[1]-a[1])
   preview.innerHTML='<div class="zx-banner"><svg><use href="#mark"/></svg>智巡 <i></i> 全国风险看板 <span>2025 — 2026　 ·　 模拟数据</span></div><div class="zx-metrics"></div><div class="zx-chart"><div><strong>连续失分门店</strong><small>单位　家</small><div class="zx-matrix"></div></div><div><strong>大区连续失分</strong><small>单位　条</small><div class="zx-rank"></div></div></div><div class="zx-note"></div>'
   const metrics=preview.querySelector('.zx-metrics')
   for(const [k,n,u] of [['可比门店',stores.length,'家'],['平均得分率',avg.toFixed(2),'%'],['本轮失分',current,'条'],['连续两轮失分',repeated.length,'条']]){
     const metric=document.createElement('div')
     metric.append(span(k))
     const num=document.createElement('b')
     num.textContent=n
     num.append(span(u))
     metric.append(num)
     metrics.append(metric)
   }
   const matrix=preview.querySelector('.zx-matrix')
   matrix.append(span('查核项'),...ranking.map(([name])=>span(name)))
   const cells=rows.slice(0,5).map(r=>ranking.map(([name])=>r.hits.filter(h=>h.cur.region===name).length))
   const max=Math.max(1,...cells.flat())
   cells.forEach((line,n)=>{
     matrix.append(span(rows[n].issue))
     for(const value of line){
       const t=span(value,'zx-heat')
       t.style.setProperty('--intensity',value/max)
       matrix.append(t)
     }
   })
   for(const [name,n] of ranking){
     const row=document.createElement('div')
     const line=document.createElement('i')
     line.style.setProperty('--w',n*100/ranking[0][1]+'%')
     row.append(span(name),line,span(n))
     preview.querySelector('.zx-rank').append(row)
   }
   const r=rows[0]
   preview.querySelector('.zx-note').append(span('复查线索'),span(r.issue+'在 '+r.count+' 家门店连续两轮失分'),span('查看看板　↗'))
 }).catch(()=>{preview.textContent='点击查看全国风险看板'})
})()
