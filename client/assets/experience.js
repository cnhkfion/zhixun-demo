const movie=el('movie'),filmPlay=el('filmPlay')
const pageTo=id=>{if(id!=='film')movie.pause();el(id).scrollIntoView({block:'start'})}
function openRisk(region='',issue='商品新鲜度',code=''){
 return window.zxDrill(region,issue,code)
}
function openReuse(n){window.showReuse(n);pageTo('reuse')}
function visitAnalysis(n){
 pauseAI()
 if(n===7)el('region').value=''
 activate(n)
 pageTo('ai')
}
function playFilm(){
 if(movie.error){filmPlay.textContent='影片暂时无法播放';return}
 movie.play().catch(()=>movie.focus())
}
filmPlay.onclick=()=>movie.paused?playFilm():movie.pause()
el('playHero').onclick=()=>{pageTo('film');playFilm()}
movie.onplay=()=>{filmPlay.classList.add('playing');filmPlay.textContent='暂停影片'}
movie.onpause=movie.onended=()=>{filmPlay.classList.remove('playing');filmPlay.textContent=movie.ended?'重新播放':'继续播放'}
movie.onloadedmetadata=()=>{const n=Math.round(movie.duration);el('filmMode').textContent=[Math.floor(n/60),n%60].map(i=>String(i).padStart(2,'0')).join(':')}
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&movie.currentTime>0)movie.pause()},{threshold:0}).observe(el('film'))
function openMenu(open){el('nav').classList.toggle('open',open);el('aboutMenu').setAttribute('aria-expanded',open);el('aboutMenu').setAttribute('aria-label',open?'收起导航':'展开导航')}
el('aboutMenu').onclick=()=>openMenu(!el('nav').classList.contains('open'))
document.addEventListener('click',event=>{
 if(!event.target.closest('#aboutMenu'))openMenu(false)
 if(event.target.closest('a[href^="#"]'))movie.pause()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')openMenu(false)})
// A short, self-paced visit to the actual workbench. Keep the five stops inside the same iframe.
const guide=[
  ['稽核计划','切到「按门店」，看看两个项目组如何安排门店。'],
  ['现场查核','打开「查核说明与扣分标准」，对照手机上的填写要求。'],
  ['单店报告','在已签发的测试报告中，查看扣分依据和关联整改。'],
  ['整改跟进','从整改清单查看责任人和处理进度。'],
  ['整体报告','在 48 家模拟门店的年度归档中，点选大区，比较区域表现。']
]
let guidePos=-1
function syncGuide(n){
 if(n>=guide.length){endGuide();return}
 guidePos=n
 el('head').classList.add('touring')
 el('guideBar').hidden=false
 el('backStep').disabled=n===0
 el('backStep').style.visibility=n===0?'hidden':''
 el('tourNow').textContent=(n+1)+' / '+guide.length+'　'+guide[n][0]
 el('nextStep').textContent=n===guide.length-1?'看风险洞察 →':guide[n+1][0]+' →'
 el('walkStatus').hidden=false
 el('walkStatus').querySelector('b').textContent='第 '+(n+1)+' 步'
 el('walkStatus').querySelector('span').textContent=guide[n][1]
}
function stepGuide(n){
 if(!guide[n]){endGuide();if(n===guide.length)window.zxRisk();return}
 const i=flowOrder[n]
 movie.pause()
 if(i!==idx || !atModule()){
  if(!show(i))return
  select('modules',i)
 }
 device(i===1)
 syncGuide(n)
 if(el('deck').classList.contains('full'))expand()
 el('try').scrollIntoView({block:'start'})
}
function endGuide(){
 el('guideBar').hidden=el('walkStatus').hidden=true
 el('head').classList.remove('touring')
 guidePos=-1
 if(location.hash==='#quick')history.replaceState(null,'','#try')
}
el('quickLaunch').onclick=el('startWalk').onclick=()=>stepGuide(0)
el('tourNow').onclick=()=>pageTo('try')
el('backStep').onclick=()=>stepGuide(guidePos-1)
el('nextStep').onclick=()=>stepGuide(guidePos+1)
el('stopTour').onclick=endGuide
el('head').querySelector('.brand').addEventListener('click',endGuide)

tabs('benefits',['作业效率','专业质量','组织管理','风险管理','企业能力'],i=>{
 el('impactTitle').textContent=['把时间还给稽核人员。','让查核结论经得起复核。','看清每一项整改的进度。','优先复查反复失分的门店。','让个人经验成为团队标准。'][i]
 all('#value .impact').forEach((x,j)=>x.hidden=i!==j)
 el('basis').textContent=['仅估算报告编制工时，未扣除开发、培训和维护投入。','按可调整的假设估算报告质量变化，实际效果以同口径统计为准。','按可调整的假设估算整改时效。是否解决原问题，还要核实整改后的现场记录。','数据来自两轮模拟查核，供复查选店参考。',''][i]
})
async function pairedExample(){
 const target=el('valueExample')
 try{
   await connect()
   const [p,c]=await Promise.all([2025,2026].map(year=>api('analytics/portfolio?source=archive&year='+year)))
   const get=r=>r?.items.find(it=>it.code==='050'&&it.issue&&it.deduct>0)
   const prev=r=>p.reports.find(s=>s.siteCode===r.siteCode)
   const cur=c.reports.find(r=>get(r)&&get(prev(r))&&r.score>prev(r).score)
   if(!cur)throw Error()
   add(target,'strong',cur.siteName+' · 商品新鲜度')
   for(const r of [prev(cur),cur])add(target,'p',r.date+'　总得分率 '+fmt(r.score)+'%　此项扣 '+fmt(get(r).deduct)+' 分')
   const b=add(target,'button','查看这家店的两轮记录 ›','inspect')
   b.onclick=()=>window.zxDrill('','商品新鲜度',cur.siteCode)
 }catch{target.textContent='在风险洞察中选择同店、同项的两轮记录，查看这两次的得分和原始扣分说明。'}
}
pairedExample()
const roleScope=[
 ['总部管理者',48,'全国趋势，按区域查看。','查看授权范围内的全国汇总和门店表现，比较大区差异，安排下一轮监督重点。','查看全国结果','直接改写门店原始得分'],
 ['大区负责人',12,'关注本区的执行情况。','在华东大区内比较门店、追踪异常和整改时效。其他大区的明细不在授权范围内。','查看华东门店','调取其他大区明细'],
 ['稽核人员',2,'跟随任务分工开展查核。','本次任务分配两家门店。查核人员按分工填写检查结果，上传现场证据。','记录受派门店的发现','修改已签发的报告'],
 ['门店负责人',1,'只处理本店整改事项。','对照原始发现，填写原因、措施和回复，补充凭证后交由验收人核对。','提交本店整改回复','自行完成验收']
]
tabs('who',roleScope.map(r=>r[0]),i=>{
 const [name,count,title,body,yes,no]=roleScope[i]
 el('permRole').textContent=name
 el('storeCount').innerHTML='<strong>'+count+'</strong> / 48 家门店可见'
 el('permitInfo').replaceChildren()
 add(el('permitInfo'),'h3',title);add(el('permitInfo'),'p',body);add(el('permitInfo'),'b','可'+yes+'，不可'+no+'。')
 el('regionGrid').replaceChildren()
 ;['华东','华南','华北','华中'].forEach((region,r)=>{
  const row=add(el('regionGrid'),'div',region)
  for(let j=0;j<12;j++)add(row,'i',null,j+r*12<count?'on':'')
  row.setAttribute('aria-label',region+'可见'+Math.min(12,Math.max(0,count-r*12))+'家')
 })
 el('permResult').textContent=''
 el('probeAccess').onclick=()=>{el('permResult').textContent=i===0?'授权范围内，可查看 12 家':'超出授权范围，已限制访问'}
})
window.showReuse(2)
activate(3)
function routeHash(){
 if(location.hash!=='#quick' && guidePos>=0)endGuide()
 const id=location.hash.slice(1)
 if(id==='ai')pageTo('ai')
 else if(id==='dual'||id==='why')pageTo('story')
 else if(id==='reports')window.zxModule(2)
 else if(id==='quick')stepGuide(0)
 else if(id==='gallery'||id==='features'){window.zxMap(id==='gallery');pageTo('features')}
 else if(['roles','film','risk','reuse','security','try','value','story','top'].includes(id))pageTo(id)
}
window.addEventListener('hashchange',routeHash)
if(location.hash){
 const initial=location.hash
 let interrupted=false
 for(const key of ['wheel','touchstart','pointerdown','keydown','hashchange'])window.addEventListener(key,()=>interrupted=true,{once:true})
 const initialSection={gallery:'features',quick:'try',reports:'try',dual:'story',why:'story'}[initial.slice(1)]||initial.slice(1)
 const place=()=>{if(!interrupted&&location.hash===initial)el(initialSection)?.scrollIntoView({behavior:'instant',block:'start'})}
 requestAnimationFrame(()=>{if(!interrupted){routeHash();place()}})
 window.addEventListener('load',()=>{
    place()
    Promise.allSettled([window.traceSummary(),document.fonts.ready]).then(()=>requestAnimationFrame(place))
 },{once:true})
}
const sectionWatch=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
   all('#nav a').forEach(a=>{if(a.hash==='#'+({reuse:'value',gallery:'features'}[e.target.id]||e.target.id))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
 }
},{rootMargin:'-18% 0px -65%'})
all('main>section').forEach(s=>sectionWatch.observe(s))
// The cover is a condensed rendering of the same simulated report; click through to the working app.
el('miniNav').innerHTML=[5,0,1,2,4].map(i=>'<span><svg class="ico" viewBox="0 0 24 24"><path d="'+steps[i][4]+'"/></svg>'+ (i===2?'稽核报告':steps[i][0])+'</span>').join('')
function miniReport(trend,bars){
 const x=i=>24+i*(315/11),y=n=>106-(n-50)*1.95
 const pts=trend.map((v,i)=>x(i)+','+y(v)).join(' ')
 const ticks=[60,75,90].map(v=>'<text x="0" y="'+(y(v)+3)+'">'+v+'</text><path stroke="#dedee6" stroke-dasharray="3 3" d="M24 '+y(v)+'h319"/>').join('')
 const months=trend.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3" fill="#df2142" stroke="white" stroke-width="1.2"/><text x="'+x(i)+'" y="112" text-anchor="middle">'+(i+1)+'月</text>').join('')
 el('miniCurve').innerHTML='<svg viewBox="0 0 352 120" role="img" aria-label="月度平均得分率趋势"><defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#ee3c59" stop-opacity=".25"/><stop offset="1" stop-color="#ff718c" stop-opacity=".01"/></linearGradient></defs>'+ticks+'<polygon fill="url(#mist)" points="24,98 '+pts+' 339,98"/><polyline fill="none" stroke="#e21c3d" stroke-width="2.4" stroke-linejoin="round" points="'+pts+'"/>'+months+'</svg>'
 el('miniBars').innerHTML=bars.map(([name,n])=>'<span>'+name+'<i><em style="width:'+n+'%"></em></i><b>'+n.toFixed(2)+'</b></span>').join('')
}
miniReport([68.5, 79.5, 67.0, 72.0, 79.0, 71.5, 84.5, 78.0, 72.5, 83.5, 79.0, 68.5],[["华南", 77.17], ["华东", 77.17], ["华北", 73.83], ["华中", 73.0]])
tabs('scenes',['风险洞察','全国报告','稽核计划','单店报告'],i=>{
 const [file,target]=[['risk',-1],['report',2],['plan',0],['single',3]][i]
 el('riskPreview').hidden=i!==0
 el('heroReport').hidden=i!==1
 el('deckpic').hidden=i<2
 if(i>=2)el('deckpic').src='/zhixun-demo/shots/'+file+'.png'
 el('picture').onclick=()=>i===0?window.zxRisk():window.zxModule(target)
 el('picture').setAttribute('aria-label',i===0?'进入风险看板':'打开'+steps[target][0])
 if(!reduced.matches)el(['riskPreview','heroReport','deckpic','deckpic'][i]).animate([{opacity:.66,transform:'scale(1.018)'},{opacity:1,transform:'none'}],{duration:320})
})
// Fine, overlapping ribbons rendered locally with the screen's own pixel density.
;(()=>{
 const canvas=el('silk'),ctx=canvas.getContext('2d')
 if(!ctx)return
 function paint(){
   const rect=canvas.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio)
   const w=canvas.width=rect.width*ratio,h=canvas.height=rect.height*ratio
   if(!w||!h)return
   ctx.setTransform(w/1600,0,0,h/850,0,0)
   function glow(x,y,rx,ry,col){
     ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
     const g=ctx.createRadialGradient(0,0,0,0,0,1)
     g.addColorStop(0,col);g.addColorStop(.5,col.slice(0,7)+'4a');g.addColorStop(1,col.slice(0,7)+'00')
     ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   glow(820,456,820,340,'#d11439be');glow(1450,405,550,245,'#ab12217f');glow(128,502,520,210,'#a8132888')
   ctx.globalCompositeOperation='lighter'
   function thread(left,t){
     ctx.beginPath()
     if(left){
       ctx.moveTo(-90,286+t*351)
       ctx.bezierCurveTo(160,600-t*170,267,544-t*253,535,301+t*91)
       ctx.bezierCurveTo(820,113+t*188,1035,588-t*45,1740,561+t*199)
     }else{
       ctx.moveTo(1690,530-t*384)
       ctx.bezierCurveTo(1465,308+t*22,1350,276+t*346,1066,453+t*89)
       ctx.bezierCurveTo(785,644-t*245,580,421+t*110,-90,471+t*281)
     }
   }
   for(const side of [true,false]){
     for(let i=0;i<210;i++){
       const t=i/209
       const band=Math.pow(Math.abs(Math.sin(3.14159*t)),2)
       const v=Math.pow((.5+.5*Math.cos(13*t-1.8)),4)
       thread(side,t)
       ctx.strokeStyle='rgba(248,'+(28+68*v)+','+(51+43*v)+','+(.015+.12*band+.029*v)+')'
       ctx.lineWidth=1.25
       ctx.stroke()
     }
     for(let k=0;k<72;k++){
       const t=(k/71)**1.31
       thread(side,t)
       ctx.strokeStyle='rgba(251,'+(64+60*t)+','+(92+26*t)+','+(.075+.12*(.5+.5*Math.cos(k*47.22)))+')'
       ctx.lineWidth=.45+1.05*(.5+.5*Math.sin(k*7.1))
       ctx.stroke()
     }
     for(const [t,a] of [[.21,.88],[.33,.48],[.72,.72],[.9,.34]]){
       for(const [sz,opacity] of [[28,.028],[9,.11],[3.6,.24],[1.5,.69]]){
         thread(side,t);ctx.strokeStyle='rgba(251,107,92,'+(a*opacity)+')';ctx.lineWidth=sz;ctx.stroke()
       }
     }
   }
 }
 paint()
 let handle
 window.addEventListener('resize',()=>{cancelAnimationFrame(handle);handle=requestAnimationFrame(paint)})
 if(!reduced.matches)canvas.animate([{transform:'scale(1.04) translateY(-1.4%)'},{transform:'scale(1.08,1.01) translateY(1.5%)'}],{duration:7600,iterations:Infinity,direction:'alternate',easing:'ease-in-out'})
})()
