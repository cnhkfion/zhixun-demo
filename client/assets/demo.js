(function(){
"use strict";
// The demonstration uses the original workbench's entry format. Nothing is sent to a server.
async function fieldDemo(path, params, method, body, db) {
  if (!/^store-sessions(?:\/|$)/.test(path)) return
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x))
  const save = (key, data) => {
    try { sessionStorage.setItem(key, JSON.stringify(data)) }
    catch { throw Error('当前浏览器存储空间不足，请减少演示图片或使用新标签页。') }
  }
  const read = (key, fallback) => {
    try { return JSON.parse(sessionStorage.getItem(key)) ?? fallback }
    catch { return fallback }
  }
  const keyFor = id => 'zhixunDemo:field:v1:' + id
  const directory = db.sessions?.items || []
  const get = method === 'GET'
  if (path === 'store-sessions' && get) {
    const q = (params.get('q') || '').trim().toLowerCase()
    const status = params.get('status')
    const items = directory.map(x => {
      const state = read(keyFor(x.sessionId), {})
      return {...x, hasFieldFacts: !!(x.hasFieldFacts || Object.keys(state.entries || {}).length),
        ...(state.closed ? {status:'completed',canExecute:false} : {})}
    }).filter(x => (!status || status === 'all' || x.status === status) &&
      [x.siteName,x.siteCode,x.planName].some(s => (s || '').toLowerCase().includes(q)))
    return {...db.sessions, items}
  }
  const match = /^store-sessions\/(\d+)(?:\/(.+))?$/.exec(path)
  if (!match) return
  const id = Number(match[1]), sub = match[2] || ''
  const site = directory.find(x => +x.sessionId === id)
  if (!site && +db.session.id !== id) return
  const key = keyFor(id), state = read(key, {entries:{}, photos:{}})
  const open = !state.closed && (site?.status ?? db.session.status) === 'open'
  const session = {...db.session, id, siteName:site?.siteName ?? db.session.siteName,
    siteId:site?.siteId ?? db.session.siteId, status:open?'open':'completed',
    hasFieldFacts:!!Object.keys(state.entries).length, canEdit:open, canImport:false,
    canFinish:open, conditionsConfirmed:!!state.conditions || !!db.session.conditionsConfirmed}
  const itemList = db.checklist.checklist
  const entry = code => {
    const item = itemList.find(i => i.itemCode === code)
    if (!item) throw Error('此项目不在体验清单内。')
    const existing = state.entries[code] || db.entries?.[code]
    const variants = (item.definition?.variants || []).map(schema => {
      const saved = existing?.variants?.find(v=>v.id === schema.id)
      return {id:schema.id, module:schema.module, version:0, revision:0, headerVersion:0,
        notApplicable:false, complete:false, target:0, header:{}, rows:[], count:0,
        completedCount:0, ...clone(saved), canEdit: open && !saved?.notApplicable}
    })
    return {sessionId:id, itemCode:code, variants, canEdit:open}
  }
  const score = () => {
    const out = clone(db.score)
    Object.assign(out, {sessionId:id, siteName:session.siteName,sessionStatus:session.status, attachments:[]})
    const byModule = new Map()
    const totals = {scored:0,notChecked:0,notApplicable:0,notComputable:0,partial:0,
      pendingItems:[],totalItems:out.items.length,scoredMax:0,scoredPoints:0,complete:false,scoreRate:null}
    const isIssue = row => row.values.status === '有异常'
    for (const x of out.items) {
      const sources = entry(x.code).variants.filter(v=>!v.notApplicable)
      for (const v of sources) {
        if (!byModule.has(v.module)) byModule.set(v.module,[])
        byModule.get(v.module).push(v)
      }
      const done = sources.filter(v=>v.complete)
      const rows = done.flatMap(v=>v.rows.filter(r=>r.status === 'completed'))
      const issues = rows.filter(isIssue)
      const complete = sources.length > 0 && sources.length === done.length
      const max = +x.maxPoints || 0
      const points = issues.length ? 0 : max
      x.progress = {checked:done.length,total:sources.length,complete}
      x.findings = issues.map(r=>({fact:r.values.description || r.note || '模拟异常'}))
      out.attachments.push(...rows.flatMap(r=>r.attachments || []))
      if (complete) {
        Object.assign(x,{status:'scored',points,deduction:points-max,
          reason:issues.length?'模拟计分 · 发现异常':'模拟计分 · 未发现应扣分的异常'})
        totals.scored++
        totals.scoredMax+=max
        totals.scoredPoints+=points
      } else if (!sources.length) {
        Object.assign(x,{status:'not_applicable',points:null,deduction:null,reason:'本次体验不适用'})
        totals.notApplicable++
      } else {
        totals.pendingItems.push(x.code)
        if (done.length) {
          Object.assign(x,{status:'partial',points:null,deduction:null,provisionalPoints:points,
            reason:'已完成 '+done.length+' / '+sources.length+' 项关联查核'})
          totals.partial++
        } else {
          Object.assign(x,{status:'not_checked',points:null,deduction:null,reason:'尚无已完成查核'})
          totals.notChecked++
        }
      }
    }
    out.modules = Object.fromEntries(Array.from(byModule, ([name, variants]) => {
      const done = variants.filter(v=>v.complete)
      const rows = done.flatMap(v=>v.rows.filter(r=>r.status==='completed'))
      const excluded = rows.filter(r=>r.values.status === '不计异常').length
      const abnormal = rows.filter(isIssue).length
      return [name,{...out.modules[name],target:variants.length,total:variants.length,checked:done.length,
        normal:rows.length-excluded-abnormal,abnormal,excluded,complete:done.length===variants.length}]
    }))
    out.pendingModules = Object.keys(out.modules).filter(k=>!out.modules[k].complete)
    out.fieldworkComplete = totals.complete = !totals.pendingItems.length
    if (totals.complete && totals.scoredMax) totals.scoreRate = Math.round(10000*totals.scoredPoints/totals.scoredMax)/100
    out.totals = totals
    return out
  }
  const conditions = {version:0,confirmed:!!session.conditionsConfirmed,locked:!open,canEdit:open,canConfirm:open,
    canAdjustScope:false,labels:{},capabilities:{},targets:session.targets,items:[], ...state.conditions}
  if (get) {
    switch (sub) {
      case '': return session
      case 'checklist': return db.checklist
      case 'checks': return {...db.checks,sessionId:id,siteName:session.siteName,canEdit:open}
      case 'score-report': return score()
      case 'facts': return {session,entries:state.entries,checks:[],samples:{rows:[],attachments:[]}}
      case 'collaboration/conditions': return conditions
      case 'collaboration': return {sessionId:id,open,canWork:false,localSingleUser:true,actorId:session.actorId,
        team:[{id:session.actorId,name:'体验人员'}],units:session.modules.map((m,i)=>({id:i+1,name:m,modules:[m]})),events:[],history:[]}
      case 'samples': return {sessionId:id,siteName:session.siteName,canImport:false,canEdit:false,modules:[],rows:[],counts:{total:0,completed:0}}
    }
  } else if (method!=='POST') return
  else {
    if (!open) throw Error('该体验场次已完成，当前仅供查阅。')
    if (sub==='complete') {
      if (!score().fieldworkComplete) throw Error('仍有未完成的检查项，请先查看计分报告。')
      state.closed = true
      save(key,state)
      return {sessionId:id,status:'completed'}
    }
    if (sub==='collaboration/conditions') {
      state.conditions={...conditions,confirmed:true,version:conditions.version+1}
      save(key,state)
      return state.conditions
    }
  }
  const bits = sub.split('/').map(s=>decodeURIComponent(s))
  const [base,code,variant,op,rowKey,action,photoId] = bits
  if (base!=='entries' || !/^SOP-\d{3}$/.test(code)) return
  const item = entry(code)
  if (!variant && get) return item
  const v = item.variants.find(v=>v.id===variant)
  if (!v) return
  if (op==='rows' && action==='photos') {
    const parent = 'store-sessions/'+id+'/'+bits.slice(0,6).join('/')
    if (get) {
      const photo = state.photos[photoId]
      if (!photo || photo.parent!==parent || !photo.data) throw Error('本次体验中未找到该图片。')
      const bytes = Uint8Array.from(atob(photo.data.split(',')[1]),c=>c.charCodeAt(0))
      return new Response(bytes,{headers:{'Content-Type':photo.type,'Cache-Control':'no-store'}})
    }
    const file = body?.get?.('file')
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('请选择 PNG、JPEG 或 WebP 演示图片。')
    if (file.size>2*1024*1024) throw Error('体验版限用 2 MB 以内的模拟图片。')
    const data = await new Promise((resolve,reject)=>{
      const fr = new FileReader()
      fr.onload = ()=>resolve(fr.result)
      fr.onerror = ()=>reject(Error('图片读取失败。'))
      fr.readAsDataURL(file)
    })
    const latest = read(key,state)
    const pid = Date.now()
    const meta = {id:pid,fileName:'演示照片.'+file.type.split('/')[1],
      downloadUrl:'/'+parent+'/'+pid,contentType:file.type,size:file.size}
    latest.photos[pid]={parent,type:file.type,data,meta}
    save(key,latest)
    return meta
  }
  if (get || !v.canEdit) return
  const checkVersion = current => {
    if (body.version!=null && Number(body.version)!==current) throw Error('演示记录已更新，请刷新后重试。')
  }
  if (op==='header') {
    checkVersion(v.headerVersion)
    v.header={...body.header}
    v.headerVersion++
    v.complete=false
  } else if (op==='finish') {
    checkVersion(v.revision)
    if (!v.rows.length || v.rows.some(r=>r.status!=='completed')) throw Error('请先完成当前表单。')
    v.complete=true
  } else if (op==='rows' && /^[a-zA-Z0-9_-]+$/.test(rowKey) && ['complete','draft','reopen','remove'].includes(action)) {
    const index = v.rows.findIndex(r=>r.rowKey===rowKey)
    const previous = v.rows[index]
    checkVersion(previous?.version || 0)
    if (action==='remove') {
      if (previous) {
        for (const pid of previous.attachmentIds || []) delete state.photos[pid]
        v.rows.splice(index,1)
      }
    } else if (action==='reopen') {
      if (!previous) throw Error('未找到已完成的记录。')
      previous.status='draft'
      previous.version++
    } else {
      const values = {...body.values}
      if (action==='complete') {
        if (!['有异常','无异常','不计异常'].includes(values.status)) throw Error('请选择查核具体情况。')
        if (values.status==='有异常' && !String(values.description||'').trim()) throw Error('请填写异常说明。')
      }
      const parent = 'store-sessions/'+id+'/'+bits.slice(0,5).join('/')+'/photos'
      const ids = (body.attachmentIds || []).filter(n=>state.photos[n]?.parent===parent)
      for (const pid of previous?.attachmentIds || []) if (!ids.includes(pid)) delete state.photos[pid]
      const row = {rowKey,values,note:String(body.note || ''),version:(previous?.version || 0)+1,
        status:action==='complete'?'completed':'draft',attachmentIds:ids,attachments:ids.map(n=>state.photos[n].meta)}
      if (previous) v.rows[index]=row
      else v.rows.push(row)
    }
    v.complete=false
  } else return
  v.version++
  v.revision++
  v.count=v.rows.length
  v.completedCount=v.rows.filter(r=>r.status==='completed').length
  state.entries[code]=item
  save(key,state)
  return item
}

/* Browser-only, rule-based answers over this visitor's simulated audit records. */
async function insightDemo(path, params, method, body, db) {
  if (!/^ai\/(?:status|portfolio|field|review)$/.test(path)) return
  const input = body || {}
  if (path === 'ai/status') return {mode:'rules', vision:false, enabled:false}
  if (path === 'ai/field') {
    if (input.jpegBase64) return {mode:'vision_unavailable',candidates:[],message:'体验版可粘贴标签文字进行提取。'}
    const labelFields = {
      productionDate: '生产日期',
      expiryDateOverride: '标签到期日',
      shelfLife: '保质期',
      barcode: '商品条码'
    };
    const units = ['天', '周', '月', '年'];
    function validDate(iso) {
      if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(iso)) return false;
      const date = new Date(iso + 'T00:00:00Z');
      return (
        Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso
      );
    }
    function validBarcode(s) {
      if (/^0+$/.test(s) || !/^(?:\d{8}|\d{12,14})$/.test(s)) return false;
      const digits = s.split('').reverse();
      const sum = digits.reduce((n, x, i) => n + Number(x) * (i % 2 ? 3 : 1), 0);
      return sum % 10 === 0;
    }
    function labelCandidates(input) {
      const seen = new Set();
      const candidates = [];
      for (const c of Array.isArray(input) ? input : []) {
        if (
          !c ||
          typeof c.field !== 'string' ||
          !Object.hasOwn(labelFields, c.field)
        )
          continue;
        const field = c.field,
          value = String(c.value ?? '').trim(),
          unit = c.unit;
        if (
          field === 'barcode'
            ? !validBarcode(value)
            : field === 'shelfLife'
              ? !/^[1-9]\d{0,4}$/.test(value) ||
                +value > 10000 ||
                !units.includes(unit)
              : !validDate(value)
        )
          continue;
        const id = [field, value, field === 'shelfLife' ? unit : ''].join('|');
        if (!seen.has(id))
          candidates.push({
            id,
            field,
            value,
            unit: field === 'shelfLife' ? unit : '',
            evidence:
              typeof c.evidence === 'string' ? c.evidence.trim().slice(0, 180) : ''
          });
        seen.add(id);
        if (candidates.length >= 32) break;
      }
      return candidates;
    }
    
    function parseLabelText(text) {
      const src = String(text ?? '')
        .slice(0, 4000)
        .normalize('NFKC');
      const found = [];
      // Only a date directly following its own label can become a candidate.
      const date =
        /(生产日期|制造日期|生产日|MFG(?:\s+DATE)?|MFD|到期日期|到期日|有效期至|有效期限至|保质期至|保质期截止日期|最佳食用期至|EXP(?:IRY)?(?:\s+DATE)?|BEST\s+BEFORE)[\s:]{0,8}([1-9]\d{3})(?:年(\d{1,2})月(\d{1,2})日?|([./-])(\d{1,2})\5(\d{1,2})|(\d{2})(\d{2}))(?!\d)/gi;
      for (const m of src.matchAll(date)) {
        const month = m[3] || m[6] || m[8],
          day = m[4] || m[7] || m[9];
        found.push({
          field: /生产|制造|^MF/i.test(m[1])
            ? 'productionDate'
            : 'expiryDateOverride',
          value: m[2] + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0'),
          evidence: m[0]
        });
      }
      for (const m of src.matchAll(
        /(?:保质期(?:限)?|保存期限|SHELF\s+LIFE)[\s:]{0,8}([1-9]\d{0,4})\s{0,3}(个月|星期|天|日|周|月|年|DAYS?\b|WEEKS?\b|MONTHS?\b|YEARS?\b)/gi
      )) {
        const unit = /日|天|DAY/i.test(m[2])
          ? '天'
          : /星期|周|WEEK/i.test(m[2])
            ? '周'
            : /年|YEAR/i.test(m[2])
              ? '年'
              : '月';
        found.push({ field: 'shelfLife', value: m[1], unit, evidence: m[0] });
      }
      for (const m of src.matchAll(
        /(?:商品条码|国际条码|条形码|条码|EAN(?:-?(?:13|8))?|GTIN(?:-?(?:14|13|12|8))?|UPC|BARCODE)[\s:]{0,8}(\d{8,14})(?!\d)/gi
      )) {
        found.push({ field: 'barcode', value: m[1], evidence: m[0] });
      }
      return labelCandidates(found);
    }
    
    const candidates = parseLabelText(input.text).map(({field, value, unit, evidence}) =>
      ({field, value, ...(unit ? {unit} : {}), evidence}))
    return {mode:'text', candidates, message: candidates.length ?
      '请逐项与包装核对，再选择要填入的值。' : '未找到有效的日期、保质期或条码。请核对标签和日期格式。'}
  }
  if (path === 'ai/review') {
    const task = db.board?.items?.find(x => String(x.id) === String(input.taskId))
    const reply = String(task?.demoReply || '').trim()
    const record = (key,label,ok,yes,no) => ({key,label,state:ok?'recorded':'attention',detail:ok?yes:no})
    const attached = Boolean(task?.demoAttachments?.length || task?.replyAttachmentIds?.length)
    const checks = [
      record('reply','门店回复',reply,'已填写回复，请对照原发现核实。','未见本轮回复，请补充整改说明。'),
      record('owner','整改责任人',task?.responsibleUserName || task?.responsibleUserId,'已登记负责人。','请核实责任人及其跟进安排。'),
      record('proof','整改凭证',attached,'请打开凭证核对现场及日期。','未见关联的整改凭证，请核对复查记录或现场照片。')
    ]
    return {taskId: input.taskId, version: task?.version ?? input.version, source:'rules',checks,
      suggestions:['整改措施是否针对原发现？','能否提供整改后的连续检查记录？','现场复查是否仍发现同类问题？']}
  }

  const query = input.intent === 'query'
  const question = query ? String(input.question || '').slice(0,400).normalize('NFKC').replace(/\s+/g,'') : ''
  const source = input.source || 'archive'
  const requestYear = Number(input.year || Math.max(...Object.keys(db.years)) || 2026)
  const requestPeriod = String(input.period || '')
  const region = input.region && input.region !== '全国' ? input.region : (question.match(/华[东西南北中]/)?.[0] || '')
  const {district,siteCode,round} = input
  const scope = [region,district,siteCode,round ? '第 '+round+' 轮' : ''].filter(Boolean).join(' · ') || '全国授权范围'
  const monthsCN = ['','一','二','三','四','五','六','七','八','九','十','十一','十二']
  const matchedMonth = question.match(/(\d{1,2}|十一|十二|[一二三四五六七八九十])月/)?.[1]
  const quarter = question.match(/(?:第?([一二三四1-4])季度|Q([1-4]))/i)
  const cnNumber = n => Number(n) || monthsCN.indexOf(n)
  const period = matchedMonth ? String(cnNumber(matchedMonth)) : quarter ?
    'q'+cnNumber(quarter[1]||quarter[2]) : /上半年/.test(question) ? 'h1' : /下半年/.test(question) ? 'h2' : requestPeriod
  const compare = /同比|环比|对比|相比|趋势|进步|变化|改善|提升|差距|提高|上升|下降|增加|降低|少了/.test(question)
  const year = Number(question.match(/(20\d\d)年/)?.[1] || (/去年/.test(question) && !compare ? requestYear-1 : requestYear))
  const calendar = (y,p) => y+'年'+(!p?'全年':p[0]==='q'?'第'+p[1]+'季度':p==='h1'?'上半年':p==='h2'?'下半年':p+'月')
  const label = calendar(year,period)
  const compared = {year:year-1, period}
  if (/环比|上一期|上期/.test(question) && period) {
    const n = Number(period.slice(-1))
    const kind = period[0]
    const month = +period
    compared.period = kind==='q'?'q'+(n===1?4:n-1) : kind==='h'?'h'+(n===1?2:1) : String(month===1 ? 12 : month-1)
    compared.year = year-Number((kind==='q'||kind==='h'?n:month)===1)
  }

  function latest(y,p) {
    const rows = source==='archive' ? db.years[y]?.reports : db[source]?.[y]?.reports
    const result = new Map()
    for (const row of rows || []) {
      const date = String(row.date || '')
      if (!row.siteCode || !date.startsWith(y+'-')) continue
      if (region && region!==row.region || district && district!==row.district ||
          siteCode && siteCode!==row.siteCode || round && String(round)!==String(row.round)) continue
      const m = Number(date.slice(5,7))
      if (p && p!==String(m) && p!=='q'+Math.ceil(m/3) && p!=='h'+Math.ceil(m/6)) continue
      const old = result.get(row.siteCode)
      if (!old || date>old.date || date===old.date && String(row.id).localeCompare(String(old.id),'en',{numeric:true})>0)
        result.set(row.siteCode,row)
    }
    return result
  }
  const round2 = v => Math.round((v + Number.EPSILON) * 100) / 100
  const scoreOK = r => r && r.score!=null && r.score!=='' && Number.isFinite(Number(r.score)) && r.comparable!==false
  const average = rows => rows.length ? round2(rows.reduce((sum,r)=>sum+Number(r.score),0)/rows.length) : null
  const scoreText = n => n==null?'暂无可比成绩':n.toFixed(2)+'%'
  const now = [...latest(year,period).values()]
  const old = latest(compared.year,compared.period)
  const graded = now.filter(scoreOK)
  const same = graded.filter(x=>scoreOK(old.get(x.siteCode)))
  const totalAverage = average(graded)
  const currentAverage = average(same)
  const previousAverage = average(same.map(r=>old.get(r.siteCode)))
  const previousPeriod = calendar(compared.year,compared.period)
  const trend = {available:!!same.length,previousPeriod,currentAverage,previousAverage,
    change:same.length?round2(same.reduce((total,row)=>total+Number(row.score)-Number(old.get(row.siteCode).score),0)/same.length):null,matchedStores:same.length,
    reason:same.length?'按两个期间都有可比成绩的相同门店计算。':'两个期间没有可比的同店成绩，无法判断趋势。'}
  const byItem = new Map(), candidates = []
  let detailStores = 0, affectedStores = 0, pairedStores = 0
  const itemsOf = row => new Map((row?.items || []).filter(i=>i.code && i.name && i.applicable!==false)
    .map(i=>[i.code+'|'+i.name,i]))
  const failed = i => Boolean(i?.issue && Number(i.deduct)>0)
  for (const row of now) {
    const present = itemsOf(row), previous = itemsOf(old.get(row.siteCode))
    if (present.size) detailStores++
    if (previous.size && present.size) pairedStores++
    let issueCount = 0
    for (const [key,item] of present) {
      if (!byItem.has(key)) byItem.set(key,{code:item.code,name:item.name,checkedStores:0,affectedStores:0,deduction:0,stores:0})
      const tally = byItem.get(key)
      tally.checkedStores++
      if (!failed(item)) continue
      issueCount++
      tally.affectedStores++
      tally.deduction=round2(tally.deduction+Number(item.deduct))
      if (failed(previous.get(key))) tally.stores++
    }
    if (issueCount) affectedStores++
    const score = scoreOK(row) ? Number(row.score) : null
    if (issueCount || score!=null && score<60)
      candidates.push({siteCode:row.siteCode,siteName:row.siteName,date:row.date,reportId:row.id,score,issueCount})
  }
  const byCode = (a,b) => String(a.code).localeCompare(String(b.code),'en',{numeric:true})
  const deductionFirst = /累计扣分|扣分最多|扣分最高|失分最多|失分最高|失分集中|扣分集中|总扣分|损失分值/.test(question)
  const allItems = [...byItem.values()]
  const issues = allItems.filter(i=>i.affectedStores)
    .sort((a,b)=>(deductionFirst?b.deduction-a.deduction:0)||b.affectedStores-a.affectedStores||byCode(a,b))
    .slice(0,10).map(({stores,...item})=>item)
  const repeats = allItems.filter(i=>i.stores).sort((a,b)=>b.stores-a.stores||byCode(a,b))
    .slice(0,10).map(({code,name,stores})=>({code,name,stores}))
  const rechecks = candidates.sort((a,b)=>b.issueCount-a.issueCount||(a.score??101)-(b.score??101)||a.siteCode.localeCompare(b.siteCode)).slice(0,10)
  const metrics = [
    ['stores','覆盖门店',now.length,'家'],['scored','有可比成绩门店',graded.length,'家'],
    ['average','可比门店平均得分率',totalAverage,'%'],['detailStores','有明确项目结果门店',detailStores,'家'],
    ['affectedStores','记录到问题的门店',affectedStores,'家']
  ].map(([key,label,value,unit])=>({key,label,value,unit}))
  const evidence = [
    '模拟成绩归档，'+label+'，每店取期间最新一次报告。',
    (deductionFirst?'重点项按累计扣分排序。':'重点项按明确记录的问题门店数排序。')+'分母为有该项结果的门店。重复问题按门店、项目编码和名称匹配两个期间的扣分记录。',
    '复查建议取有问题或得分率低于60%的门店，按问题项数降序、得分率升序，最多展示10家。'
  ]
  const notes = ['有 '+pairedStores+' 家门店具有可核对的上次项目记录。']
  const top = issues[0], again = repeats[0], first = rechecks[0]
  const highlights = []
  const highlight = (key,text) => highlights.push({key,text})
  let followUp = null, intent = input.intent || 'brief', direct=''
  if (query) {
    const item = allItems.filter(x=>question.includes(x.name)).sort((a,b)=>b.name.length-a.name.length)[0]
    const threshold = question.match(/(低于|不足|高于|超过|小于|大于)(\d+(?:\.\d+)?)/)
    const repeatQuestion = /重复|反复|连续|再犯|再次|复发|两次|两轮/.test(question)
    if (/本月|上月|下月|最近[0-9一二三四五六七八九十]+月/.test(question)) intent='unsupported'
    else if (/复查|先查|回访|复检|优先查/.test(question)) intent='recheck'
    else if (item) {
      intent='brief'
      direct = repeatQuestion ? item.name+'在两个期间均失分的门店有 '+item.stores+' 家。' :
        item.name+'共查核 '+item.checkedStores+' 家门店，'+item.affectedStores+' 家失分，累计扣分 '+item.deduction+' 分。'
    }
    else if (repeatQuestion) intent='repeat'
    else if (compare) intent='trend'
    else if (threshold) {
      intent='brief'
      const matches=graded.filter(r=>/低于|不足|小于/.test(threshold[1])?r.score<+threshold[2]:r.score>+threshold[2])
      direct='得分率'+threshold[1]+threshold[2]+'% 的门店有 '+matches.length+' 家。'+(matches.length&&/哪|列出|名单/.test(question)?matches.slice(0,10).map(r=>r.siteName).join('、')+(matches.length>10?'等。':'。'):'')
    }
    else if (/最高分|最低分|分数最高|分数最低|得分率?(最[高低])|哪家店最[好差]/.test(question) && graded.length) {
      intent='brief'
      const low = /最低|最差/.test(question)
      const best = (low ? Math.min : Math.max)(...graded.map(r=>+r.score))
      direct='得分率最'+(low?'低':'高')+'的是'+graded.filter(r=>+r.score===best).map(r=>r.siteName).join('、')+'，得分率 '+scoreText(best)+'。'
    }
    else if (/主要|风险|扣分|共性|失分|条款|影响面|突出|哪些问题|问题最多/.test(question)) intent='priorities'
    else if (/平均|均分|得分率|分数|得分|成绩|简报|概况|表现/.test(question)) intent='brief'
    else if (/覆盖|多少家|几家|门店数|查了多少|检查多少/.test(question)) {
      intent='brief'
      direct='本期覆盖 '+now.length+' 家门店，其中 '+graded.length+' 家有可比成绩。'
    } else intent='unsupported'
  }
  if (!now.length) {
    highlight('empty','所选范围没有可用的模拟查核记录。请调整年份、期间或门店范围。')
  } else if (intent==='unsupported') {
    highlight('unsupported','请询问模拟门店的覆盖数量、平均得分率、主要风险、趋势、重复问题或复查建议。')
  } else if (direct) highlight('brief',direct)
  else {
    if (intent==='brief')
      highlight('brief','共 '+now.length+' 家门店，'+graded.length+' 家有可比成绩，'+(graded.length?'平均得分率 '+scoreText(totalAverage):'暂无平均得分率')+'。')
    if (intent==='priorities'||intent==='brief') {
      highlight('priorities',!top?'当前范围未发现明确的扣分项。':deductionFirst?
        '累计扣分最多的项目为'+top.name+'，共扣 '+top.deduction+' 分。':
        '影响门店最多的项目为'+top.name+'，涉及 '+top.affectedStores+' 家门店。')
      if (top) followUp={reference:'item1',method:'review_record',text:'建议核对'+top.name+'的原始记录，再确定复查范围。'}
    }
    if (intent==='trend'||intent==='brief') {
      highlight('trend',trend.available?
        '同店 '+same.length+' 家，平均得分率由 '+scoreText(previousAverage)+' 变为 '+scoreText(currentAverage)+'，变化 '+trend.change+' 个百分点。':trend.reason)
    }
    if (intent==='repeat') {
      highlight('repeat',again?'连续两次查核均出现'+again.name+'问题的门店有 '+again.stores+' 家。':
        pairedStores?'两个期间未发现同店同项重复失分。':'缺少上次同店同项记录，无法判断是否重复失分。')
      if (again) followUp={reference:'repeat1',method:'compare_checks',text:'建议对照'+again.name+'前后两次的查核记录，核实整改效果。'}
    }
    if (intent==='recheck') {
      highlight('recheck','按当前筛选有 '+candidates.length+' 家门店符合优先复查条件。')
      if (first) {
        highlight('store1','可安排复查'+first.siteName+'（'+first.siteCode+'），已记录 '+first.issueCount+' 个问题项。')
        followUp={reference:'store1',method:'review_record',text:'建议先核对'+first.siteName+'的原报告和问题记录，再确定复查范围。'}
      }
    }
  }
  const summary = (query && (period!==requestPeriod || year!==requestYear || region) ? [region,label].filter(Boolean).join(' · ')+'，' : '')+
    highlights.map(x=>x.text).join(' ')
  return {source,year:requestYear,period:requestPeriod,scope,mode:'rules',intent,highlights,followUp,
    headline:scope+' · '+label+'查核简报',summary,metrics,issues,rechecks,trend,repeats,evidence,notes}
}

// Plan changes are confined to this tab. The shipped examples are immutable.
async function plansDemo(path, params, method, body, db) {
  if (!/^store-(plans|sessions)(\/|$)/.test(path)) return
  const key = 'zhixunDemo:plans:v1'
  let edits = {}
  try { edits = JSON.parse(sessionStorage.getItem(key)) || {} } catch {}
  const plans = {...db.planDetails, ...edits}
  const changed = Object.values(edits)
  const byId = (items, id) => items.find(x => +x.id === +id)
  const staff = id => byId(db.options.staff, id)?.name || ''
  const scheduled = p => p.status !== 'cancelled' && p.rows.some(r => r.startDate && r.endDate)
  const toEvent = (p,r) => {
    const site = byId(db.options.sites,r.siteId)
    return {
      rowId:r.id, scheduleKey:p.id+'/'+r.siteId, planId:p.id, planName:p.name,
      planStatus:p.status, status:r.status, siteId:r.siteId, siteCode:site?.code || '',
      siteName:site?.name || '待定门店', startDate:r.startDate, endDate:r.endDate,
      leadId:r.leadId, leadName:staff(r.leadId), teamNo:r.teamNo,
      sessionId:r.sessionId || null, memberIds:r.memberIds, memberNames:r.memberIds.map(staff)
    }
  }
  if (path.startsWith('store-sessions')) {
    if (changed.length) {
      const active = db.sessions.items.filter(r => !edits[r.planId])
      for (const p of changed.filter(p => p.status === 'published')) {
        for (const r of p.rows) active.unshift({...toEvent(p,r),stage:'onsite',canPrepare:true,
          canImport:false,canExecute:true,conditionsConfirmed:true,hasImportedSamples:false,
          hasApplicableSampleModules:false,hasFieldAssignments:false,hasFieldFacts:false,conditionsLocked:false})
      }
      db.sessions = {...db.sessions,items:active}
    }
    return
  }
  if (method === 'GET') {
    if (path === 'store-plans/options') return db.options
    if (path === 'store-plans') {
      const list = db.plans.filter(p => !edits[p.id])
      for (const {id, name, status, version, canEdit, rows} of changed)
        list.push({id,name,status,version,canEdit,storeCount:new Set(rows.map(r=>r.siteId).filter(Boolean)).size})
      return list.sort((a,b)=>b.id-a.id)
    }
    if (path === 'store-plans/schedule') {
      const from = params.get('from') || db.schedule.from
      const to = params.get('to') || db.schedule.to
      const site = params.get('siteId') || params.get('site')
      const all = db.schedule.items.filter(r => !edits[r.planId])
      for (const p of changed.filter(scheduled)) for (const r of p.rows)
        if (r.startDate && r.endDate && r.siteId) all.push(toEvent(p,r))
      const candidates = all.filter(r => !site || String(r.siteId) === site)
      const items = candidates.filter(r => r.startDate <= to && r.endDate >= from)
      const result = {from,to,items}
      if (params.get('nearest') === 'true' && !items.length && candidates.length) {
        const distance = r => r.startDate > to ? Date.parse(r.startDate)-Date.parse(to) : Date.parse(from)-Date.parse(r.endDate)
        result.nearestDate = candidates.sort((a,b)=>distance(a)-distance(b))[0].startDate
      }
      return result
    }
    const match = /^store-plans\/(\d+)$/.exec(path)
    if (match) return plans[match[1]]
    return
  }
  if (method !== 'POST') return
  const route = /^store-plans(?:\/(\d+)\/(draft|publish|cancel))?$/.exec(path)
  if (!route) return
  const action = route[2] || 'new'
  const id = +route[1] || Math.max(...Object.keys(plans).map(Number),0)+1
  const prev = plans[id]
  if (action !== 'new') {
    if (!prev || !(action === 'cancel' ? prev.canCancel : prev.canEdit && prev.status === 'draft'))
      throw Error('当前演示计划不能执行此操作。')
    if (+body.version !== prev.version) throw Error('计划已更改，请重新打开。')
  }
  const p = {...prev,id,version:(prev?.version || 0)+1,canRead:true}
  if (action === 'cancel') {
    p.status = 'cancelled'
    p.canCancel = p.canEdit = false
    p.cancellation = {reason:String(body.reason || '演示取消').slice(0,180),cancelledAt:new Date().toISOString()}
    p.rows = prev.rows.map(r => ({...r,status:'cancelled'}))
  } else if (action === 'publish') {
    p.status = 'published'
    p.canEdit = false
    p.canCancel = true
    p.rows = prev.rows.map((r,i) => ({...r,status:'open',sessionId:id*1000+i+1}))
  } else {
    if (!Array.isArray(body?.rows) || !body.rows.length || body.rows.length > 200) throw Error('请选择演示门店。')
    p.status = 'draft'
    p.canCancel = p.canEdit = true
    p.name = String(body.title || '').trim().slice(0,100) || '模拟稽核计划 #'+id
    p.rows = body.rows.map((r,i) => ({
      id:id*1000+i+1, status:'draft',siteId:r.siteId,teamNo:r.teamNo ?? null,
      templateVersionId:r.templateVersionId || db.options.templates[0].id,
      startDate:r.startDate,endDate:r.endDate,leadId:r.leadId,memberIds:r.memberIds || []
    }))
  }
  edits[id] = p
  try { sessionStorage.setItem(key,JSON.stringify(edits)) }
  catch { throw Error('本页无法保存模拟计划，请检查浏览器存储设置。') }
  return p
}

const root = '/zhixun-demo/';
const plainFetch=window.fetch.bind(window);
const loadFile=plainFetch(root+'demo-data.json',{credentials:'omit'}).then(r=>{if(!r.ok)throw Error('示例数据未加载，请刷新页面');return r.json()})
const taskKey='zhixunDemo:remediate:v1'
function activeTask(db){
 let t=db.task
 try { t=JSON.parse(sessionStorage.getItem(taskKey)) || t }catch{}
 for (const item of [...db.queue.items,...db.board.items,...db.reportDetails[2].remediationTasks]){
  Object.assign(item,{status:t.status,version:t.version,dueDate:t.dueDate,demoReply:t.demoReply||'',closedAt:t.closedAt,latestSubmittedAt:t.latestSubmittedAt,reportId:t.reportId})
 }
 return t
}
function demoRemedy(path,params,method,body,db,t){
 const now=new Date().toISOString()
 if(path==='remediations'||path==='remediations/board'){
  const list=path.endsWith('board')?db.board:db.queue
  const items=list.items.filter(x=>(!params.has('reportId')||x.reportId==params.get('reportId'))&&(!params.get('status')||x.status===params.get('status'))&&(!params.has('overdue')||x.overdue)&&(!params.has('activeOnly')||!['closed','cancelled','cannot_fix'].includes(x.status)))
  return {...list,items}
 }
 if(path==='remediation-notifications'||path==='remediation-reminders/refresh')return {items:[],canRefresh:false}
 if(path==='remediations/1/assignment-candidates')return db.assignment
 if(path==='remediations/1')return t
 if(!path.startsWith('remediations/1/')) return
 const action=path.slice('remediations/1/'.length)
 if(action==='attachments'&&method==='POST'){
  const file=body.get('file')
  if(!file||file.size>1200000)throw Error('仅支持 1 MB 以内的模拟凭证，请勿上传真实资料。')
  const id=Date.now()
  const data=awaitFile(file,id)
  return data
 }
 if(action.startsWith('attachments/')){
   const data=sessionStorage.getItem('zhixunDemo:evidence:'+Number(action.split('/')[1]))
   if(data)return new Response(Uint8Array.from(atob(data.split(',')[1]),x=>x.charCodeAt(0)))
 }
 if(method!=='POST')return
 const old=t.status
 let name=action
 if(['reply-drafts','replies','cannot-fix-requests'].includes(action)){
  const draft=action==='reply-drafts',cannot=action==='cannot-fix-requests'
  const record={id:Date.now(),...body,roundNo:1+t.replies.filter(r=>r.status!=='draft').length,replyType:cannot?'cannot_fix':'normal',status:draft?'draft':'submitted',createdAt:now,submittedAt:draft?null:now,attachments:(body.attachmentIds||[]).map(id=>({id,name:'模拟凭证'}))}
  t.replies=[...t.replies.filter(x=>x.status!=='draft'),record]
  if(!draft){t.status=cannot?'cannot_fix_pending':'pending_review';t.demoReply=[body.reason,body.method,body.cannotFixReason,body.alternativeMeasure].filter(Boolean).join('。');t.latestSubmittedAt=now}
  name=draft?'reply.draft':cannot?'cannot_fix.request':'reply.submit'
 }else if(action.startsWith('review/')){
  name=action.split('/')[1]
  t.status=({close:'closed',reject:'in_progress',cannot_fix_confirm:'cannot_fix',cannot_fix_reject:'in_progress'})[name]||old
  if(t.status==='closed')t.closedAt=now
 }else if(action==='assign'){
  t.responsibleUserId=body.responsibleUserId;t.reviewerUserId=body.reviewerUserId
  t.responsibleUserName=db.options.staff.find(x=>x.id===body.responsibleUserId)?.name||null
 }else if(action==='cancel')t.status='cancelled'
 else if(body.dueDate)t.dueDate=body.dueDate
 else return
 t.version++;t.events.push({action:name,createdAt:now,actorUserId:4,reason:body.reason||'',before:{status:old},after:{status:t.status}})
 sessionStorage.setItem(taskKey,JSON.stringify(t));activeTask(db)
 return t
}
function awaitFile(file,id){
 return new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>{try{sessionStorage.setItem('zhixunDemo:evidence:'+id,reader.result);ok({id,name:'模拟凭证',size:file.size})}catch(e){fail(e)}};reader.onerror=fail;reader.readAsDataURL(file)})
}
async function dispatch(path,params,method,body,db){
 const t=activeTask(db)
 if(path.startsWith('ai/'))return insightDemo(path,params,method,body,db)
 if(path==='analytics/portfolio'){
  if(params.get('source')==='official')return db.official
  return db.years[params.get('year')==='2025'?'2025':'2026']
 }
 if(path.startsWith('store-')){const plan=await plansDemo(path,params,method,body,db); if(plan!==undefined)return plan}
 if(path.startsWith('store-sessions'))return fieldDemo(path,params,method,body,db)
 if(path.startsWith('remediation'))return demoRemedy(path,params,method,body,db,t)
 if(method!=='GET')return
 if(path==='reports'){
  const match=r=>(!params.get('status')||r.status===params.get('status'))&&(!params.get('activeOnly')||r.status!=='confirmed')
  return {...db.reportList,items:db.reportList.items.filter(match)}
 }
 if(/^reports\/[12]$/.test(path))return db.reportDetails[path.split('/')[1]]
 if(path==='store-directory')return db.directory
 if(path==='items')return {version:1,count:0,hasMore:false,items:[],canImport:false}
 if(path==='template-versions')return {actorId:'demo-visitor',permissions:['view'],modules:db.session.modules,releases:db.options.templates,drafts:[]}
 if(path==='template-versions/released/1')return {...db.options.templates[0],status:'active',scope:{pack:{items:db.checklist.checklist}}}
 if(path.includes('notifications')||path.includes('legacy'))return {items:[],nextBeforeId:null}
}
function result(body,problem){
 return new Response(JSON.stringify({body,msg:problem||'成功',rsCode:problem?'400':'00000000'}),{status:problem?400:200,headers:{'Content-Type':'application/json; charset=utf-8'}})
}
window.fetch=async function(resource,options={}){
 const u=new URL(typeof resource==='string'?resource:resource.url||resource,location.href)
 if(u.origin!==location.origin)throw Error('体验版仅使用站内模拟资料。')
 const at=u.pathname.indexOf('/api/audit/')
 if(at<0){
  if(u.pathname.endsWith('/pages/field/workbench'))return loadFile.then(()=>new Response(''))
  if(options.method&&options.method!=='GET')return result(null,'体验版不向服务器写入资料。')
  return plainFetch(resource,options)
 }
 try{
  const path=decodeURIComponent(u.pathname.slice(at+11))
  const body=typeof options.body==='string'?JSON.parse(options.body):options.body||{}
  const value=await dispatch(path,u.searchParams,(options.method||'GET').toUpperCase(),body,await loadFile)
  if(value instanceof Response)return value
  if(value===undefined)return result(null,'此操作涉及正式业务，体验版暂不开放。')
  return result(value)
 }catch(e){return result(null,e.message||'请刷新页面重新体验。')}
}

})();