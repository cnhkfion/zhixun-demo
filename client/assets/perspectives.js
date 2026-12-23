/* Role workspaces share the tour's local archive and its demo-only field dispatcher. */
(() => {
 'use strict';
 const root = document.getElementById('perspectives');
 if (!root) return;
 const roles = {hq:'总部管理者', area:'大区负责人', audit:'稽核人员', store:'门店负责人'};
 const esc = value => String(value ?? '').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
 const cta = (name,label) => '<button type="button" class="pr-link" data-action="'+name+'">'+label+' <svg class="ico" aria-hidden="true"><use href="#arrow"/></svg></button>';
 const api = (path,body) => window.api(path,body);
 const scope = '华东', watchKey='zhixunDemo:areaWatch:v1', fieldPath='store-sessions/8', fieldItem=fieldPath+'/entries/SOP-001', taskPath='remediations/1';
 const delta = diff => (diff>0?'+':'')+Number(diff.toFixed(2));
 const score = n => Number(n.toFixed(2))+'%';
 const watched = new Set();
 try { const codes=JSON.parse(sessionStorage.getItem(watchKey)); if(Array.isArray(codes)) codes.forEach(c=>watched.add(c)) } catch {}
 let active='hq', rev=0, archive, measure='repeat', chosen='', selected='', page=0, filtered=false;
 let auditDraft={status:'',description:'',note:''}, remedyDraft=null;
 const saveLock=new Set();

 root.innerHTML='<div class="pr-heading"><div><div class="tag">角色体验</div><h2 id="pr-title">同一套智巡，四种视角。</h2></div>'+
 '<div class="pr-picker" role="group" aria-label="切换体验角色">'+Object.entries(roles).map(([key,label])=>
 '<button type="button" data-role="'+key+'" aria-controls="pr-board" aria-pressed="'+(active===key)+'">'+label+'</button>').join('')+'</div></div>'+
 '<div id="pr-board" aria-labelledby="pr-title"></div>'+
 '<div class="pr-foot"><span id="pr-scope"></span><span>角色与数据均为模拟，操作仅保存在当前浏览器会话。</span></div>';
 const board=root.querySelector('#pr-board'), scopeLabel=root.querySelector('#pr-scope');
 const stateLabel={hq:'总部范围 · 2025 与 2026 年度归档',area:'仅华东大区 · 2025 与 2026 年度归档',audit:'受派任务 · 仅操作本次现场样本',store:'本店已签发报告 · 门店可回复，验收由稽核人员负责'};
 function pane(label,body,detail) {
   return '<div class="pr-context"><div class="pr-meta">'+label+'</div>'+body+'</div><div class="pr-detail">'+detail+'</div>';
 }
 function metrics(pairs) {
   return '<dl class="pr-metrics">'+pairs.map(([label,value,unit])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'<small>'+unit+'</small></dd></div>').join('')+'</dl>';
 }
 function toggles(pairs,mode) {
   return '<div class="pr-switch">'+pairs.map(([id,value])=>'<button type="button" data-action="'+id+'" aria-pressed="'+(mode===id)+'">'+value+'</button>').join('')+'</div>';
 }

 // Compare only reports for the same store and exactly the same applicable item.
 function latest(data) {
   const rows=new Map();
   for(const record of data.reports) {
     if(!record.siteCode || !record.date?.startsWith(data.year+'-'))continue;
     const prev=rows.get(record.siteCode);
     if(!prev || prev.date<record.date || (prev.date===record.date && String(prev.id).localeCompare(String(record.id),'en',{numeric:true})<0))rows.set(record.siteCode,record);
   }
   return rows;
 }
 async function readArchive() {
   if(archive)return archive;
   const [old,now]=await Promise.all([2025,2026].map(year=>api('analytics/portfolio?source=archive&year='+year).then(latest)));
   const failed=i=>Boolean(i.issue)&&Number(i.deduct)>0;
   const keyed=r=>new Map(r.items.filter(i=>i.applicable!==false && i.code && i.name).map(i=>[i.code+'|'+i.name,i]));
   const topics=new Map(), stores=[];
   now.forEach((current,id)=>{
     const prior=old.get(id);if(!prior)return;
     const priorItems=keyed(prior), currentItems=keyed(current);
     const repeats=[];
     for(const [key,i] of currentItems){
       const before=priorItems.get(key);if(!before)continue;
       if(!topics.has(key))topics.set(key,{code:i.code,name:i.name,repeat:0,affected:0,total:0});
       const t=topics.get(key);t.total++;
       if(failed(i)){
         t.affected++;
         if(failed(before)){t.repeat++;repeats.push(i.name)}
       }
     }
     if(current.region===scope && prior.region===scope)stores.push({code:id,name:current.siteName,score:current.score,prev:prior.score,repeats});
   });
   if(!topics.size || !stores.length)throw Error('没有可比记录');
   stores.sort((a,b)=>b.repeats.length-a.repeats.length || a.score-b.score || a.code.localeCompare(b.code));
   archive={topics:[...topics.values()],stores};return archive;
 }
 function headOffice(){
   const ordered=archive.topics.slice().sort((a,b)=>b[measure]-a[measure] || a.code.localeCompare(b.code)).slice(0,4);
   const topic=ordered.find(i=>i.code===chosen)||ordered[0];chosen=topic.code;
   const listing=ordered.map(t=>'<button type="button" class="pr-topic" data-topic="'+esc(t.code)+'" aria-pressed="'+(t===topic)+'"><span>'+esc(t.name)+'</span><b>'+t[measure]+' 家</b><span class="pr-track"><i style="width:'+(t.total?t[measure]*100/t.total:0)+'%"></i></span></button>').join('');
   const context='<h3>'+esc(topic.name)+'</h3>'+metrics([['本轮失分',topic.affected,'家'],['连续两轮失分',topic.repeat,'家']])+
    '<p>在 '+topic.total+' 家可比门店中，建议先核对这 '+topic.repeat+' 家的历史记录和整改凭证。</p>'+cta('risk','查看区域分布与复查依据');
   const detail='<div class="pr-row"><h4>全国重点项目</h4>'+toggles([['affected','本轮失分'],['repeat','连续失分']],measure)+'</div>'+
     '<div class="pr-topics">'+listing+'</div><div class="pr-note">点选项目查看线索，色条表示失分门店占可比门店的比例。</div>';
   board.innerHTML=pane('总部查核简报',context,detail);
 }
 function regional(){
   const all=archive.stores;
   let rows=all.filter(s=>!filtered||watched.has(s.code));
   if (!rows.length) {filtered=false;rows=all}
   page=Math.max(0,Math.min(page,Math.ceil(rows.length/4)-1));
   const current=rows.slice(page*4,page*4+4);
   const site=current.find(s=>s.code===selected)||current[0];
   selected=site.code;
   const marked=watched.has(site.code), total=rows.length;
   const intro=site.repeats.length?'连续失分项目包括'+site.repeats.slice(0,3).map(esc).join('、')+(site.repeats.length>3?'等':'')+'。':'两次查核未发现同一项目连续失分。';
   const left='<h3>'+esc(site.name)+'</h3>'+metrics([['上轮得分率',score(site.prev),''],['本轮得分率',score(site.score),'']])+
    '<p>'+intro+'</p><div class="pr-actions"><button type="button" class="pr-solid" data-action="follow" aria-pressed="'+marked+'">'+(marked?'取消关注':'关注此店')+'</button>'+cta('risk','查看华东风险')+'</div>';
   const menu='<div class="pr-row"><h4>华东大区</h4>'+toggles([['all','全部 '+all.length],['stars','已关注 '+all.filter(s=>watched.has(s.code)).length]],filtered?'stars':'all')+'</div>';
   const table='<div class="pr-list"><div class="pr-columns"><span>门店</span><span>得分率</span><span>变化（百分点）</span><span>连续失分</span></div>'+
    current.map(s=>'<button type="button" class="pr-columns" data-site="'+esc(s.code)+'" aria-pressed="'+(s===site)+'"><span>'+esc(s.name)+(watched.has(s.code)?'<em aria-label="已关注">★</em>':'')+'</span><span>'+score(s.score)+'</span><span>'+delta(s.score-s.prev)+'</span><span>'+s.repeats.length+' 项</span></button>').join('')+'</div>';
   const pager='<div class="pr-pager"><span id="pr-feedback" role="status">按连续失分项数排序</span><div><button type="button" aria-label="上一页门店" data-action="prev" '+(page?'':'disabled')+'>‹</button> '+(page+1)+' / '+Math.ceil(total/4)+' <button type="button" aria-label="下一页门店" data-action="next" '+((page+1)*4>=total?'disabled':'')+'>›</button></div></div>';
   board.innerHTML=pane('区域跟进清单',left,menu+table+pager);
 }
 const record='模拟巡查单记录为 09:00，现场台账为 09:30。';
 async function field(token){
   const [session,entry]=await Promise.all([api(fieldPath),api(fieldItem)]);
   if(token!==rev)return;
   const variant=entry.variants.find(v=>v.id==='main'),row=variant.rows[0];
   const done=variant.complete,locked=done||row||!variant.canEdit;
   const title=session.template.checklist.find(i=>i.itemCode==='SOP-001');
   const left='<h3>'+esc(title.name)+'</h3><p>对照同一次巡查的两份记录，在手机表单中判断是否有异常。</p>'+
    metrics([['模拟巡查单','09:00',''],['现场台账','09:30','']])+cta('field','打开完整手机查核');
   const right='<div class="pr-row"><h4>手机现场查核</h4><span class="pr-muted">'+esc(title.itemCode)+'　'+esc(title.maxPoints)+' 分</span></div>'+
    (locked?'<div class="pr-confirm"><b>'+(done?'已完成查核':'已有现场记录')+'</b><p>'+esc([row?.values?.status,row?.values?.description,row?.note].filter(Boolean).join(' · ')||'请在完整查核中查看这条记录。')+'</p></div>'+cta('field','查看原始记录'):
    '<form class="pr-form" data-form="audit" data-version="'+variant.revision+'"><fieldset><legend>查核结果</legend><div class="pr-options">'+['有异常','无异常','不计异常'].map(s=>'<label><input type="radio" name="status" value="'+s+'" required '+(auditDraft.status===s?'checked':'')+'><span>'+s+'</span></label>').join('')+'</div></fieldset>'+
      '<div class="pr-row"><label for="pr-note">查核说明</label><button type="button" class="pr-example" data-action="evidence">引用两份记录</button></div><textarea class="pr-input" id="pr-note" name="description" maxlength="150" placeholder="仅使用模拟内容，可直接引用记录。">'+esc(auditDraft.description)+'</textarea>'+
      '<div class="pr-submit"><span class="pr-muted" id="pr-feedback" role="status">仅写入此演示场次</span><button type="submit" class="pr-solid">完成本项</button></div></form>');
   board.innerHTML=pane(esc(session.siteName)+'　/　受派查核',left,right);
 }
 const remedyLabel={open:'待整改',in_progress:'整改中',pending_review:'待验收',closed:'已验收',cannot_fix_pending:'待审核',cannot_fix:'无法整改',cancelled:'已取消'};
 async function storeView(token){
   const task=await api(taskPath);
   if(token!==rev)return;
   const draft=task.replies.find(i=>i.status==='draft'),current=task.replies.at(-1);
   const status=remedyLabel[task.status]||'待处理';
   const editable=task.permissions.storeReply && ['open','in_progress'].includes(task.status) && !draft;
   const formData=(remedyDraft?.version===task.version?remedyDraft:{reason:'',method:''});
   const left='<h3>'+esc(task.finding.itemName)+'</h3><p>'+esc(task.finding.fact)+'</p><dl class="pr-task"><div><dt>整改期限</dt><dd>'+esc(task.dueDate)+'</dd></div><div><dt>来源报告</dt><dd>'+esc(task.sourceReport.reportNo)+'</dd></div></dl>'+
     cta('task','查看整改记录');
   const right='<div class="pr-row"><h4>本店整改回复</h4><span class="pr-state">'+status+'</span></div>'+
    (editable?'<form class="pr-form" data-form="store" data-version="'+task.version+'"><div class="pr-row"><label for="pr-reason">问题原因</label><button type="button" class="pr-example" data-action="sample">填入模拟回复</button></div>'+
     '<input class="pr-input" id="pr-reason" name="reason" maxlength="120" required placeholder="仅填写模拟原因" value="'+esc(formData.reason)+'">'+
     '<label for="pr-method">整改措施</label><textarea class="pr-input" id="pr-method" name="method" maxlength="160" required placeholder="如何整改、由谁复核？">'+esc(formData.method)+'</textarea>'+
     '<div class="pr-submit"><span class="pr-muted" id="pr-feedback" role="status">提交后由稽核人员验收</span><button type="submit" class="pr-solid">提交模拟回复</button></div></form>':
     '<div class="pr-confirm"><b>'+(draft?'已保存草稿，请进入整改记录继续处理':status==='待验收'?'回复已提交，等待稽核人员验收':status)+'</b><p>'+esc([current?.reason,current?.method,current?.cannotFixReason].filter(Boolean).join('。'))+'</p></div>'+cta('task','打开完整整改记录'));
   board.innerHTML=pane(esc(task.siteName)+'　/　本店整改',left,right);
 }
 function feedback(msg,error=false){
   const node=board.querySelector('#pr-feedback');
   if(node){node.textContent=msg;node.classList.toggle('pr-error',error)}
 }
 async function select(key) {
   if(!Object.hasOwn(roles,key))return;
   active=key;
   const token=++rev;
   root.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.role===key)));
   scopeLabel.textContent=stateLabel[key];
   board.dataset.view=key;
   board.setAttribute('aria-busy','true');
   board.innerHTML='<div class="pr-loading">正在读取模拟记录…</div>';
   try{
     if(key==='audit')await field(token);
     else if(key==='store')await storeView(token);
     else{
       await readArchive();
       if(token!==rev)return;
       if(key==='hq')headOffice();else regional();
     }
   }catch{
     if(token===rev)board.innerHTML='<div class="pr-loading">模拟记录暂时无法打开。<button type="button" class="pr-link" data-action="retry">重新读取</button></div>';
   }finally{if(token===rev)board.removeAttribute('aria-busy')}
 }
 window.zxRoles={select};
 // Listen only for demo writes from the embedded workbench in this tab.
 window.addEventListener('storage',e=>{
   if(e.storageArea!==sessionStorage)return;
   if((active==='audit'&&e.key==='zhixunDemo:field:v1:8')||
      (active==='store'&&e.key==='zhixunDemo:remediate:v1'))select(active);
 });
 function remember(form){
   if(!form)return;
   const fields=Object.fromEntries(new FormData(form));
   if(form.dataset.form==='audit')auditDraft=fields;
   else remedyDraft={...fields,version:Number(form.dataset.version)};
 }
 board.addEventListener('input',e=>remember(e.target.form));
 root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||!root.contains(b)||b.disabled)return;
   const {role,action,topic,site}=b.dataset;
   if(role){select(role);return}
   const focus=b.matches(':focus-visible');
   const form=b.form;
   if(action==='risk'){
     const item=active==='hq'?archive.topics.find(t=>t.code===chosen)?.name:archive.stores.find(s=>s.code===selected)?.repeats[0];
     window.zxRisk(active==='hq'?'':scope,item||'',active==='hq'&&measure==='affected'?'current':'repeat');
   }else if(action==='field'||action==='task')window.zxModule(action==='field'?1:4,action==='field');
   else if(action==='retry')select(active);
   else if(action==='sample'){
     form.elements.reason.value='纸质巡查单与电子台账未同步更新';
     form.elements.method.value='值班主管逐项核对原始记录，并在交班前复核登记时间。';
     remember(form);feedback('已填入模拟内容，可修改后提交。');
   }else if(action==='evidence'){
     form.elements.description.value=record;remember(form);feedback('已引入巡查单和台账时间。');
   }else if(topic||action==='repeat'||action==='affected'){
     if(topic)chosen=topic;else {chosen='';measure=action}
     headOffice();
   }else if(site||['prev','next','stars','all','follow'].includes(action)){
     let msg='';
     if(site)selected=site;
     if(action==='prev'||action==='next')page+=(action==='prev'?-1:1);
     if(action==='all'||action==='stars'){
       if(action==='stars'&&!archive.stores.some(s=>watched.has(s.code))){feedback('先选择一家门店，点击「关注此店」。');return}
       page=0;filtered=action==='stars';
     }
     if(action==='follow'){
       if(watched.has(selected))watched.delete(selected);else watched.add(selected);
       try{sessionStorage.setItem(watchKey,JSON.stringify([...watched]))}catch{msg='关注仅保留到刷新前。'}
     }
     regional();
     if(msg)feedback(msg)
   }
   if(focus&&!b.isConnected){
     const target=[...board.querySelectorAll('button')].find(n=>topic?n.dataset.topic===topic:site?n.dataset.site===site:n.dataset.action===action);
     target?.focus({preventScroll:true})
   }
 });
 async function saveAudit(fields,revision){
   if(!fields.status || (fields.status!=='无异常' && !fields.description.trim()))throw Error('请填写查核说明或引用两份记录。');
   const entry=await api(fieldItem);
   const v=entry.variants.find(i=>i.id==='main');
   if(!v.canEdit||v.complete||v.rows.length||v.revision!==revision)throw Error('记录已更新，请打开完整手机查核核对。');
   const saved=await api(fieldItem+'/main/rows/main/complete',{version:0,headerVersion:v.headerVersion,values:{status:fields.status,description:fields.description.trim()},note:'',attachmentIds:[]});
   await api(fieldItem+'/main/finish',{version:saved.variants.find(i=>i.id==='main').revision});
   auditDraft={status:'',description:''};
 }
 async function saveRemedy(fields,version){
   if(!fields.reason.trim()||!fields.method.trim())throw Error('请填写原因和整改措施。');
   const task=await api(taskPath);
   if(!task.permissions.storeReply||task.version!==version||!['open','in_progress'].includes(task.status)||task.replies.some(r=>r.status==='draft'))throw Error('记录已更新，请打开整改记录核对。');
   await api(taskPath+'/replies',{version,reason:fields.reason.trim(),method:fields.method.trim(),attachmentIds:[]});
   remedyDraft=null;
 }
 board.addEventListener('submit',async e=>{
   e.preventDefault();
   const form=e.target,key=form.dataset.form;
   if(saveLock.has(key))return;
   saveLock.add(key);
   const fields=Object.fromEntries(new FormData(form)), version=Number(form.dataset.version);
   form.querySelector('[type=submit]').disabled=true;
   try{
     if(key==='audit')await saveAudit(fields,version);else await saveRemedy(fields,version);
     if(active===key)await select(key);
   }catch(error){
     if(form.isConnected){feedback(error.message,true);form.querySelector('[type=submit]').disabled=false}
   }finally{saveLock.delete(key)}
 });
 select(active);
})();
