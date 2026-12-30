// Same-origin SOP requests. Cache only the two read-only demonstration archives in this page.
const annualRequests=new Map()
function api(path,body){
 if(body||!/^analytics\/portfolio\?source=archive&year=202[56]$/.test(path))return fetchSop(path,body)
 if(!annualRequests.has(path))annualRequests.set(path,fetchSop(path).catch(e=>{annualRequests.delete(path);throw e}))
 return annualRequests.get(path)
}
const manualExamples=[
 ['按团队拆开做表，跨店改期逐个通知。','一份计划安排多个团队，各店单独设置查核条件。'],
 ['拆分抽样表，到了门店重新抄写样本。','上传整本工作簿自动拆分，手机对照样本填写、拍照。'],
 ['逐店合并得分表，再手工整理区域月报。','从全国热力图查看单店排名和失分项。'],
 ['核分、找照片，再粘贴到单店报告。','系统按演示标准计分，自动生成报告，审核人逐项核对。'],
 ['靠邮件催进度，翻附件找当时的回复。','每条异常关联责任人、期限、回复和验收结果。'],
 ['在不同文件和消息里找任务。','按分工查看计划、现场查核、报告和整改待办。']
]
function showManual(i){
 el('beforeText').textContent=manualExamples[i][0]
 el('afterText').textContent=manualExamples[i][1]
}
const el=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)]
const steps=[
['稽核计划','两店排期','store-plans','切到「按门店」查看月历，或点「一个月」比较两个项目组的安排。','M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2'],
['现场查核','手机填写','store-sessions/8/onsite','苏州园区测试店 · 点「切换专项」或选择左侧清单，查看扣分标准和现场记录。','M8 5H4v4m12-4h4v4M4 15v4h4m12-4v4h-4M8 12l3 3 5-6'],
['整体报告','全国与区域','report-center','点「门店热力图」查看单店排名和失分项，或展开「管理简报与问数」分析所选门店。','M3 3v18h18M7 16v-5m5 5V6m5 10V9'],
['单店报告','计分明细','store-reports?id=2','苏州园区测试店 · 查看扣分项目和风险分布，点「查看整改」追踪同一项异常。','M5 3h10l4 4v14H5zM14 3v5h5M9 17v-4m3 4v-7m3 7v-2'],
['整改跟进','进度与凭证','store-remediations','在整改清单打开苏州园区测试店的记录，或切换到「进度分析」查看分区进度。','M21 12a9 9 0 1 1-4-7M21 4L11 14l-3-3'],
['工作台','全部待办','workbench','从待办选择一项工作，或打开业务导航探索其他模块。','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z']]
function tabs(id,labels,cb){let box=el(id);labels.forEach((x,i)=>{let b=document.createElement('button');b.textContent=x;b.onclick=()=>{if(cb(i)!==false)select(id,i)};box.append(b)});box.firstElementChild.click()}
function select(id,i){if(id==="modules"){all("#modules button").forEach(b=>b.setAttribute("aria-pressed",Number(b.dataset.module)===i));return}[...el(id).children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i))}
let idx=-1,edited=false
const frame=el('live')
function ask(){return !edited||confirm('切换将离开当前页面。请确认已保存需要保留的测试记录。')}
function visitHeat(){
 if(!show(2,true))return
 select('modules',2)
 if(el('head').classList.contains('touring'))endGuide()
 el('hint').textContent='点色块看单店排名和失分项。向上滚动可调整大区、轮次或展开问数。'
 pageTo('deck')
}
function show(i,heat=false){if(!ask())return false;idx=i;edited=false;showManual(i);el('hint').textContent=steps[i][3];frame.src='/zhixun-demo/pages/field/'+steps[i][2].replace(/^([^?]+)/,'$1/')+(steps[i][2].includes('?')?'&':'?')+'v=0ad2dcd05f'+(i===2&&heat?'&view=heat':'');el('separate').href=location.origin+frame.getAttribute('src');return true}
el('separate').addEventListener('click',()=>{try{const u=frame.contentWindow.location;if(u.origin===location.origin&&u.pathname.startsWith('/zhixun-demo/pages/field/'))el('separate').href=u.href}catch{}})
function reloadStep(){show(idx)}
frame.onload=()=>{try{frame.contentDocument.addEventListener('input',()=>{if(!frame.contentWindow.location.pathname.endsWith("report-center") && frame.contentDocument.activeElement?.closest("form,textarea,[contenteditable]"))edited=true},true)}catch{}}
function device(m){el('screen').classList.toggle('mobile',m);all('.device button').forEach((b,i)=>b.setAttribute('aria-pressed',Number(m)===i))}
function expand(){let on=el('deck').classList.toggle('full');el('expand').textContent=on?'退出全屏':'全屏操作';document.body.style.overflow=on?'hidden':''}
function esc(e){if(e.key==='Escape'&&el('deck').classList.contains('full'))expand()}
document.addEventListener('keydown',esc);frame.addEventListener('load',()=>{try{frame.contentDocument.addEventListener('keydown',esc)}catch{}})
function go(i){el('movie').pause();if(i===idx&&frame.contentWindow?.location.pathname+frame.contentWindow?.location.search!==frame.getAttribute('src').replace(/\/(?=\?|$)/,'')){if(!show(i))return}if(i!==idx)el('modules').querySelector('[data-module="'+i+'"]').click();if(idx===i)el('try').scrollIntoView()}
const flowOrder=[0,1,3,4,2,5]
flowOrder.forEach(i=>{
 const b=document.createElement('button')
 b.dataset.module=i
 b.textContent=steps[i][0]
 b.onclick=()=>{
   if(!show(i))return
   select('modules',i)
   if(el('head').classList.contains('touring'))syncGuide(flowOrder.indexOf(i))
 }
 el('modules').appendChild(b)
})
el('modules').firstElementChild.click()
const intents=['brief','priorities','trend','repeat','recheck']
let currentTopic='brief',serial=0,currentQuestion=''
function jump(i){if(el('head').classList.contains('touring'))endGuide();go(i)}
let questionBox=el('question')
function demoAsk(q){questionBox.value=q;el('queryBox').requestSubmit()}
function submitQ(event){event.preventDefault();if(!questionBox.value.trim())return;pauseAI();askData('query',questionBox.value.trim())}
let handshake
async function connect(){
 if(!handshake)handshake=fetch('/zhixun-demo/pages/field/workbench',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('工作台连接未就绪')})
 return handshake
}
intents.push('field','review','query')
const apps=[
 ['管理简报','汇总成绩与共性问题','今年查得怎么样？'],
 ['风险识别','按受影响门店数排序','哪些问题影响面最广？'],
 ['趋势对比','比较同一批门店','同一批门店有进步吗？'],
 ['重复问题','匹配前后两次记录','哪些问题连续两次出现？'],
 ['复查建议','筛选下一轮候选门店','下次先查哪家店？'],
 ['现场辅助','提取包装上的日期','标签上有哪些有效字段？'],
 ['整改复核','核对回复与凭证','验收前还缺哪些证据？'],
 ['智能问数','用一句话查成绩','本期覆盖多少家门店？']
]
const roles=[
'模型可从成绩、风险和趋势中选出最多三条重点，按管理者需要关注的顺序排列。',
'系统统计每个项目涉及的门店数。模型可从中挑出重点，建议查原始记录或到店核实。',
'系统只比较两期都有成绩的门店。模型可结合其他风险，判断是否把趋势列入简报。',
'系统匹配同店同项的两次记录。模型可建议对照两次证据，核实整改是否有效。',
'系统按问题数量和得分筛选门店。模型可从候选中建议优先关注的门店和复查方法。',
'视觉模型可从包装照片转录日期和条码。这里可直接修改标签文字，体验字段提取。',
'模型可根据脱敏的回复信息，选出最多三个复核问题。验收人核实证据并决定是否通过。',
'系统用规则匹配稽核问题并计算答案。模型可基于汇总结果选择重点和后续核查方法。']
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let auto=false,visibleAI=false,timerAI
function scheduleAI(){
 clearTimeout(timerAI)
 el('playAI').textContent=auto?'Ⅱ  暂停演示':'▷  播放演示'
 if(visibleAI&&auto&&!document.hidden)timerAI=setTimeout(()=>activate((intents.indexOf(currentTopic)+1)%apps.length),7500)
}
function pauseAI(){auto=false;scheduleAI()}
el('playAI').onclick=()=>{auto=!auto;scheduleAI()}
document.addEventListener('visibilitychange',scheduleAI)
new IntersectionObserver(([e])=>{visibleAI=e.isIntersecting;scheduleAI()},{threshold:0.2}).observe(el('assistant'))
for(const ev of ['pointerdown','focusin','keydown'])el('assistant').addEventListener(ev,pauseAI)
function activate(i){
 questionBox.value=''
 if(i===7)demoAsk(apps[i][2]);else askData(intents[i])
}
function openQuery(){pauseAI();activate(7)}
function add(parent,tag,content,cls){
 const n=document.createElement(tag);if(cls)n.className=cls
 if(content!=null)n.textContent=content
 parent.append(n);return n
}
apps.forEach(([name,desc],i)=>{
 const b=add(el('asks'),'button');add(b,'b',name);add(b,'small',desc)
 b.onclick=()=>{pauseAI();activate(i)}
})
async function fetchSop(path,body){
 const res=await fetch('/api/audit/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const out=await res.json()
 if(!res.ok||out.rsCode!=='00000000'||!out.body)throw Error(out.msg||'未能读取结果，请重新选择应用。')
 return out.body
}
const plot=el('sampledata')
function row(l,r){const n=add(plot,'div',null,'datum');add(n,'span',l);add(n,'b',r);return n}
function chart(d){
 const k=d.intent,t=d.trend
 const metric=key=>d.metrics?.find(x=>x.key===key)?.value
 if(k==='brief'){
 const avg=metric('average')
 const ring=add(plot,'div',null,'donut');ring.style.setProperty('--pct',(avg||0)+'%')
 add(ring,'b',avg==null?'—':Number(avg).toFixed(2)+'%');add(ring,'small','平均得分率')
 const side=add(plot,'div',null,'facts')
 for(const [l,v] of [['覆盖门店',(metric('stores')??'—')+'家'],['首要问题',d.issues?.[0]?.name||'暂无'],['涉及门店',(d.issues?.[0]?.affectedStores??'—')+'家']]){
 let n=add(side,'div');add(n,'small',l);add(n,'strong',v)}
 }else if(k==='trend'&&t?.available){
 const diff=add(plot,'div',null,'delta');add(diff,'b',(t.change>0?'+':'')+t.change);add(diff,'span',' 个百分点 · 同店 '+t.matchedStores+' 家')
 for(const [year,v] of [[t.previousPeriod,t.previousAverage],['2026年全年',t.currentAverage]])bar(year,v+'%',v)
 }else if(k==='priorities'){
 if(d.evidence?.some(x=>x.includes('累计扣分排序'))){for(const x of d.issues.slice(0,4))row(x.name,x.deduction+' 分');return}
 for(const x of d.issues.slice(0,4))bar(x.name,x.affectedStores+' / '+x.checkedStores+' 家',100*x.affectedStores/Math.max(1,x.checkedStores))
 }else if(k==='repeat'){
 for(const x of d.repeats.slice(0,3)){
 const n=add(plot,'button',null,'datum');n.type='button'
 add(n,'span',x.name);add(n,'b',x.stores+' 家  ›')
 const area=el('region').value
 n.onclick=()=>openRisk(area,x.name);const dots=add(n,'div',null,'dots')
 for(let i=0;i<Math.min(48,x.stores);i++)add(dots,'i')
 }
 add(plot,'small','点选项目，查看连续两轮失分的门店。每个圆点代表一家店。')
 }else if(k==='recheck'){
 for(const [i,x] of d.rechecks.slice(0,3).entries()){
 const n=row((i+1)+'　'+x.siteName,x.issueCount+' 项问题');add(n,'small',x.date+'　得分率 '+x.score+'%')}
 }
}
function bar(name,val,pct){const n=row(name,val),track=add(n,'div',null,'track');add(track,'i').style.width=Math.min(100,pct)+'%'}
async function askData(intent,question=''){
 const sequence=++serial,i=intents.indexOf(intent),special=i===5||i===6
 el('modelRole').replaceChildren();add(el('modelRole'),'strong','接入 AI 后　');el('modelRole').append(roles[i])
 currentTopic=intent;currentQuestion=question;select('asks',i);scheduleAI()
 el('askerror').textContent='';el('ready').textContent='正在读取测试库'
 el('region').hidden=special;el('labelBox').hidden=i!==5;el('askControls').hidden=special
 el('answer').hidden=true;el('assistant').querySelector('details').open=false
 const drill=el('drill')
 try{
 await connect()
 if(sequence!==serial)return
 let d
 if(intent==='query'){
 const place=question.match(/华东|华南|华北|华中|全国/)?.[0]
 if(place)el('region').value=place==='全国'?'':place
}
 const area=el('region').value
 const follow=intent==='query'?await matchQuestion(question,area):null
 if(follow?.trace)d={intent:'trace',...follow.trace}
 else if(i===5)d=await api('ai/field',{sessionId:8,module:'保质期随机',text:el('pack').value})
 else if(i===6){
 const {items}=await api('remediations?limit=30')
 const task=items.find(x=>['pending_review','cannot_fix_pending'].includes(x.status))
 d=task?await api('ai/review',{taskId:task.id,version:task.version}):{pending:items.find(x=>x.status==='open')}
 }else{
 const payload={intent:follow?.intent||intent,source:'archive',year:2026,period:''}
 if(el('region').value)payload.region=el('region').value
 if(question&&!follow?.intent)payload.question=question
 d=await api('ai/portfolio',payload)
 }
 if(sequence!==serial)return
 plot.after(el('summary'));plot.replaceChildren();plot.className=special?intent:d.intent
 el('headline').textContent=question||apps[i][2]
 drill.textContent=['查看全国报告','查看风险项目','查看整体报告','核对查核记录','打开完整复查建议','进入现场查核','打开整改清单','查看整体报告'][i]+' ›'
 drill.onclick=()=>i===4?window.open('/zhixun-demo/pages/field/report-center/?assist=plan&v=0ad2dcd05f','_blank','noopener'):jump(i===5?1:i===6?4:2)
 let summary=d.summary,proof=[d.scope,'2026 年模拟归档',...(d.evidence||[]),...(d.notes||[])].join(' · '),mode=d.mode==='ai'?'模型辅助':'规则分析'
 if(d.intent==='trace'){
 mode='同店同项比对'
 const n=row(d.issue+' · '+(area||'全国'),d.count+' 家')
 const list=add(plot,'div',null,'names')
 d.names.forEach((name,index)=>{
   const button=add(add(list,'span'),'button',name)
   button.onclick=()=>openRisk(area,d.issue,d.codes[index])
 })
 summary='对照两轮共 '+d.total+' 家可比门店，本轮失分 '+d.current+' 家，两轮均失分 '+d.count+' 家。'
 proof='按门店编号与检查项匹配 2025、2026 年的模拟归档。只列出前后两次均有该项目扣分的门店。'
 setTraceAction(area,d.issue,d.count)
 }else if(i===5){
 mode='文字提取 · 照片识别未接通'
 for(const x of d.candidates)row(({productionDate:'生产日期',expiryDateOverride:'到期日',shelfLife:'保质期',barcode:'商品条码'})[x.field]||x.field,x.value+(x.unit||''))
 summary=d.message;proof=d.candidates.map(x=>x.evidence).join(' · ')||'未匹配到明确的标签。'
 }else if(i===6){
 mode=d.checks?(d.source==='model'?'模型辅助':'规则复核'):'整改进度 · 暂无待验收回复'
 if(d.checks){for(const x of d.checks)row(x.label,x.state==='attention'?'待核对':'有记录');proof=d.checks.map(x=>x.detail).join(' ');summary='请对照原始记录逐项核实，验收决定由负责人作出。'}
 else{
 showReviewCase()
 plot.after(el('summary'))
 return
 }
 }else if(intent==='query'&&['brief','unsupported'].includes(d.intent)){
 plot.className='reply';plot.append(el('summary'));drill.onclick=()=>reportAt(area)
 }else{
 chart(d)
 if(d.intent==='repeat'&&d.repeats?.length){
 const first=d.repeats[0]
 setTraceAction(area,first.name,first.stores)
 summary=(area||'全国')+'连续两轮失分最多的项目是'+first.name+'。建议先核对两轮记录和期间整改凭证。'
 }else if(d.intent==='recheck'){
   drill.textContent='打开完整复查建议 ›'
   drill.onclick=()=>reportAt(area,true)
 }else if(i!==5&&i!==6){
   drill.textContent='查看'+(area||'全国')+'报告 ›'
   drill.onclick=()=>reportAt(area)
 }
 }
 el('ready').textContent=mode+' · 模拟数据'
 el('summary').textContent=summary;el('proof').textContent=proof
 el('answer').hidden=false
 if(!reduced.matches)el('answer').animate([{opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:420})
 }catch(e){if(sequence!==serial)return;handshake=null;el('ready').textContent='暂无结果';el('askerror').textContent=e.message||'请刷新页面重试。'}
}

el('region').onchange=()=>{
 pauseAI()
 let revised=currentQuestion
 if(currentTopic==='query'){
    revised=currentQuestion.replace(/华东|华南|华北|华中|全国/g,el('region').value||'全国').replace(/(哪|这|那) *[0-9]+ *家/g,'哪几家')
    if(revised!==currentQuestion)questionBox.value=revised
 }
 askData(currentTopic,revised)
}
el('labelBox').onsubmit=e=>{e.preventDefault();pauseAI();askData('field')}
function setTraceAction(area,issue,count){
 const drill=el('drill')
 drill.textContent=count?'核对这 '+count+' 家门店的查核记录 ›':'查看两轮对比 ›'
 drill.onclick=()=>openRisk(area,issue)
 lastAnalysis={area,issue}
}
let lastAnalysis=null
async function matchQuestion(q,area){
 const text=q.replace(/\s/g,'')
 if(/(去年|20(?!26|25)\d\d年|季度|上月|本月|上半年|下半年|[0-9一二三四五六七八九十]+月)/.test(text))return null
 const continuous=/重复|反复|连续|两轮|两次|再次|两期|两年|复发/.test(text)
 const which=/哪.*[店家]|名单|哪些门店|门店明细|哪[几些十0-9]+家/.test(text)
 const follow=/^(那|这|具体|分别|到底|都|是|哪|门店名单|列出)/.test(text)&&which&&lastAnalysis
 if(continuous||which){
   const {reports}=await api('analytics/portfolio?source=archive&year=2026')
   const requested=reports[0]?.items.filter(item=>text.includes(item.name)).sort((a,b)=>b.name.length-a.name.length)[0]?.name
   const resolved=requested||(/新鲜/.test(text)?'商品新鲜度':/折扣标签/.test(text)?'折扣标签使用':'')
   if((continuous&&resolved)||(follow&&!/优先|排名|分数|最低|最高|平均|低于/.test(text))){
     return {trace:await window.traceSummary(area,resolved||lastAnalysis.issue)}
   }
   if(continuous&&!/整改|复发/.test(text))return {intent:'repeat'}
 }
 if(/复查|先查|回访/.test(text)&&/优先|下一轮|建议|先查|哪些|下次/.test(text))return {intent:'recheck'}
 return null
}
let regionTicket=0
function reportAt(area,assist=false){endGuide();
 const ticket=++regionTicket
 if(!show(2))return
 select('modules',2)
 el('try').scrollIntoView()
 if(!area&&!assist)return
 // Use the report's own filter so its breakdown, tables and exports share the same scope.
 const start=Date.now()
 function apply(){
   if(ticket!==regionTicket||idx!==2)return
   const doc=frame.contentDocument
   const region=[...doc.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.text.includes('全部大区')))
   if(!region||!region.options.length||!region.querySelector('option:nth-child(2)')){
     if(Date.now()-start<8000)setTimeout(apply,100)
     else el('hint').textContent='请在报告的大区筛选中选择'+(area||'全部大区')+'。'
     return
   }
   if(area){
      const o=[...region.options].find(o=>o.text.trim()===area)
      if(o){region.value=o.value;region.dispatchEvent(new frame.contentWindow.Event('change',{bubbles:true}))}
   }
   if(assist)setTimeout(()=>{
     const buttons=()=>[...doc.querySelectorAll('button')]
     buttons().find(b=>b.textContent.includes('管理简报与问数')&&b.textContent.includes('展开'))?.click()
     setTimeout(()=>buttons().find(b=>b.textContent.trim().includes('复查建议'))?.click(),120)
   },160)
 }
 frame.addEventListener('load',apply,{once:true})
}
function showReviewCase(complete=false){
 plot.replaceChildren()
 const toggle=add(plot,'div',null,'evidenceSwitch')
 for(const [n,title] of ['凭证不足','补齐凭证'].entries()){
   const b=add(toggle,'button',title)
   b.setAttribute('aria-pressed',String(!!n===complete));b.onclick=()=>showReviewCase(!!n)
 }
 add(plot,'div',complete?'门店回复　已明确每日检查责任人，并附最近 7 天的保质期检查记录和货架复查照片。':'门店回复　已处理，以后会加强管理。未附记录或照片。','evidenceText')
 for(const label of ['措施和责任人','连续检查记录','现场复查照片']){
   const n=row(label,complete?'已提供':'待补充')
   if(complete)n.lastElementChild.className='passMark'
 }
 el('summary').textContent=complete?'资料已齐。请验收人抽查日期是否连续、照片与货架是否相符，再决定能否通过。':'建议补充检查人、检查记录和货架照片，才能判断措施是否落实。'
 el('proof').textContent='此处使用两份独立的模拟回复展示复核方法。凭证齐备不代表整改已生效，最终结论由验收人作出。'
 el('ready').textContent='整改复核 · 模拟样例'
 el('answer').hidden=false
}
const fmt=x=>Number(x.toFixed(2)).toLocaleString('zh-CN')
const timeOptions=[['全年查核店次',160,1000,'店次',1],['每份单店报告节省',2,8,'小时',0.25],['每份全国月报节省',40,80,'小时',1]]
function resetCalc(){
 el('ranges').replaceChildren()
 timeOptions.forEach(([name,v,max,unit,step])=>{
  const l=add(el('ranges'),'label'),line=add(l,'span',name,'line')
  add(line,'output')
  const x=add(l,'input')
  Object.assign(x,{type:'range',min:0,max,step,value:v})
  x.setAttribute('aria-label',name);x.oninput=calc
 })
 calc()
}
function calc(){
 const [n,a,b]=all('#ranges input').map((x,i)=>{
  const str=fmt(+x.value)+' '+timeOptions[i][3]
  x.previousElementSibling.querySelector('output').textContent=str
  x.setAttribute('aria-valuetext',str);return +x.value
 })
 const amounts=[n*a,12*b],h=n*a+12*b
 el('hours').textContent=fmt(h)
 el('days').textContent='预计节省约 '+fmt(h/8)+' 个工作日，按每天 8 小时折算。'
 el('bars').innerHTML=amounts.map((v,i)=>'<div class="line"><span>'+(i?'全国月报 · 12 份':'单店报告 · '+fmt(n)+' 份')+'</span><strong>'+fmt(v)+' 小时</strong></div><div class="bar '+(i?'red':'')+'"><div style="width:'+v/Math.max(...amounts,1)*100+'%"></div></div>').join('')
}
resetCalc()
const outcomes=[
 ['quality','能减少多少份退回补正的报告？','报告退回率','份','首次提交报告数','需退回补正的报告','从原始标准到扣分和取证，换一位同事也能复核同一套判断。','按首次提交的报告去重。退回率下降时也要抽查漏检和误判，确认复核尺度一致。',160,20,10,'查看单店扣分依据',3],
 ['closure','逾期整改能减少多少项？','整改逾期率','项','本期到期整改项','到期时未通过验收的整改','将责任人、期限和凭证关联到原始发现，及时追踪待回复和待验收事项。','按同一批到期任务计算。到期后才通过验收的任务仍算逾期，延期审批应单独核对。',200,25,15,'查看整改进度',4]]
for(const [id,title,rate,unit,total,subject,why,method,n,a,b,action,target] of outcomes){
 const root=el(id)
 root.innerHTML='<div><h3>'+title+'</h3><p>'+why+'</p><div class="number" aria-live="polite"><div class="note">'+subject+'</div><strong class="big"></strong> '+unit+' / 期</div><p class="change"></p><button class="inspect">'+action+' ›</button></div><div class="calc"><div class="inputs"></div><div class="line"><small>按总量 × 前后比率之差估算，数量取整。</small><button class="reset">重置</button></div><p class="method">'+method+'</p></div>'
 const controls=[[total,n,1000,unit],['原'+rate,a,100,'%'],['预计'+rate,b,100,'%']]
 const sliders=controls.map(([label,val,max,u],i)=>{
 const l=add(root.querySelector('.inputs'),'label'),line=add(l,'span',label,'line')
 add(line,'output');const x=add(l,'input');x.type='range';x.min=i===0?1:0;x.max=max;x.value=val;x.setAttribute('aria-label',label);x.oninput=update;return x})
 function update(){
 const [count,old,next]=sliders.map((x,i)=>{x.previousElementSibling.querySelector('output').textContent=x.value+controls[i][3];return +x.value})
 const diff=old-next
 root.querySelector('.big').textContent=(diff>0?'约少 ':diff<0?'约多 ':'')+Math.round(count*Math.abs(diff)/100)
 root.querySelector('.change').textContent=rate+'从 '+old+'% 到 '+next+'%'+(diff?'，'+(diff>0?'下降':'上升')+Math.abs(diff)+' 个百分点。':'，保持不变。')
 }
 root.querySelector('.reset').onclick=()=>{sliders.forEach((x,i)=>x.value=controls[i][1]);update()}
 root.querySelector('.inspect').onclick=()=>jump(target);update()
}
