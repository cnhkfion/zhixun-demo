/* A local sandbox. Nothing is written to the SOP app or to browser storage. */
(() => {
  'use strict'
  const host = document.getElementById('reuseRoot')
  if (!host || host.querySelector('.rx-shell')) return

  const glyphs = {
    sheet: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 9 2 2 4-5"/>',
    tag: '<path d="M4 3h8l9 9-9 9-9-9V4a1 1 0 0 1 1-1Z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
    cool: '<path d="M12 2v20M3.3 7 20.7 17M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M3.5 10.6l3.3-1.5L6.4 5.5M17.6 18.5l-.4-3.6 3.3-1.5M6.4 18.5l.4-3.6-3.3-1.5M20.5 10.6l-3.3-1.5.4-3.6"/>',
    edit: '<path d="M5 14 16 3a2 2 0 0 1 3 0l2 2-13 13-5 1zM14 5l4 4M3 22h18"/>',
    reset: '<path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 .3 5.5"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    done: '<path d="m5 12 5 5 9-10"/>'
  }
  const icon = name => '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>'

  // SOP-042 mirrors the counts and bands in audit/hyper-v2.json and golden/item_42.json.
  // The other two use illustrative departmental templates, not company standards.
  const cases = [
    { tab:'门店 SOP 稽核', icon:'sheet', item:'折扣标签使用', owner:'稽核员', approver:'稽核负责人',
      scope:'检查区域', areas:['食品区','生鲜区','日用品区'], assignees:['卖场课长','当班主管'],
      context:'SOP-042 · 查核 30 分钟', label:'未按规范使用标签', unit:'个', max:99, initial:2, retry:0,
      base:50, rule:()=>'1 个扣 10 分，2 个扣 30 分，3 个起扣 50 分。',
      loss:v=>[0,10,30,50][Math.min(v,3)],
      result:v=>v?'发现 '+v+' 个异常标签':'未发现标签使用异常',
      action:'发起整改', work:'纠正标签', proof:'更正前后标签对照记录', verify:'复查异常标签', fail:'退回整改', finish:'复查'
    },
    { tab:'防损检查', icon:'tag', item:'商品防盗标签', owner:'防损员', approver:'防损主管',
      scope:'抽查范围', areas:['个护专区','进口商品区','小家电区'], assignees:['理货组长','区域领班'],
      context:'抽查 20 件应贴标商品', label:'漏贴防盗标签', unit:'件', max:20, initial:3, retry:0,
      base:100, options:['每漏贴 1 件扣 10 分','每漏贴 1 件扣 20 分'],
      rule:r=>'每漏贴 1 件扣 '+(r?20:10)+' 分，最多扣 100 分。',
      loss:(v,r)=>Math.min(100,v*(r?20:10)),
      result:v=>v?'20 件中有 '+v+' 件漏贴':'20 件均已贴标',
      action:'派发补标任务', work:'补齐防盗标签', proof:'补标后的逐件核对清单', verify:'复查仍漏贴', fail:'退回补标', finish:'复查'
    },
    { tab:'维保检查', icon:'cool', item:'冷柜温度', owner:'维保员', approver:'工程主管',
      scope:'设备编号', areas:['冷藏柜 A01','冷藏柜 A02','冷藏柜 B01'], assignees:['当班维修技师','设备维保组长'],
      context:'读取柜内温度', label:'现场实测温度', unit:'°C', min:-40, max:50, initial:5, retry:3,
      base:100, options:['目标区间 2–4 °C','目标区间 2–6 °C'],
      rule:r=>'超出 2–'+(r?6:4)+' °C 扣 100 分（示例）。',
      loss:(v,r)=>v<2||v>(r?6:4)?100:0,
      result:(v,r)=>v<2?'低于下限 '+fmt(2-v)+' °C':v>(r?6:4)?'高于上限 '+fmt(v-(r?6:4))+' °C':'柜温在目标区间内',
      action:'派发维修单', work:'检修冷柜', proof:'设备检修工单与完工记录', verify:'维修后实测温度', fail:'退回重修', finish:'复测'
    }
  ]
  const fmt = n => Number(n.toFixed(1))
  const css = `
#reuseRoot{--rx-ink:#19191c;--rx-red:#cb1636;--rx-gray:#66676f;--rx-edge:#e8e8ed;--rx-green:#087658;color:var(--rx-ink);font:inherit;line-height:1.55;text-align:left;font-variant-numeric:tabular-nums;container-type:inline-size;max-width:1160px;margin:0 auto}
#reuseRoot *{box-sizing:border-box}
#reuseRoot button,#reuseRoot input,#reuseRoot select{font:inherit;color:inherit}
#reuseRoot button{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0;border:0;background:none;line-height:1.35;cursor:pointer;touch-action:manipulation}
#reuseRoot button:disabled{cursor:default;opacity:.42}
#reuseRoot button:not(:disabled):hover{color:var(--rx-red)}
#reuseRoot svg{flex-shrink:0}
#reuseRoot .rx-shell{background:white;border-radius:28px;overflow:hidden;box-shadow:0 12px 32px -22px #24152c2b}
#reuseRoot .rx-top,#reuseRoot .rx-line,#reuseRoot .rx-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
#reuseRoot .rx-top{padding:22px 4%;border-bottom:1px solid var(--rx-edge)}
#reuseRoot .rx-tabs{display:flex;gap:2px;padding:4px;background:#f3f3f5;border-radius:30px}
#reuseRoot .rx-tabs button{min-height:42px;white-space:nowrap;padding:9px 22px;border-radius:26px;font-size:15px;font-weight:560;color:#56565e}
#reuseRoot .rx-tabs button[aria-pressed=true]{background:var(--rx-ink);color:#fff}
#reuseRoot .rx-tabs button[aria-pressed=false]:hover{color:var(--rx-ink);background:#e8e8ee}
#reuseRoot .rx-reset{font-size:14px;color:var(--rx-gray);min-height:36px}
#reuseRoot .rx-reset svg,#reuseRoot .rx-link svg{width:16px}
#reuseRoot .rx-board{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);padding:34px 0}
#reuseRoot .rx-side{min-width:0;padding:0 8%;display:flex;flex-direction:column;gap:16px}
#reuseRoot .rx-side+.rx-side{border-left:1px solid var(--rx-edge)}
#reuseRoot .rx-eyebrow{font-size:14px;color:var(--rx-gray);font-weight:500}
#reuseRoot .rx-link{font-weight:560;color:var(--rx-red);font-size:14px;min-height:26px}
#reuseRoot .rx-title{display:block;letter-spacing:-.025em;font-size:clamp(21px,2.3cqw,27px);font-weight:680;line-height:1.38}
#reuseRoot .rx-hint{font-size:14px;color:var(--rx-gray);display:block;line-height:1.65}
#reuseRoot .rx-title+.rx-hint{margin-top:4px}
#reuseRoot .rx-box{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:4px 0 0;padding:16px 18px;background:#f6f6f8;border-radius:16px}
#reuseRoot .rx-box label{font-size:15px;font-weight:540}
#reuseRoot .rx-step{display:flex;align-items:center;gap:8px}
#reuseRoot .rx-step button{background:#fff;width:38px;height:38px;border-radius:50%;color:var(--rx-ink);box-shadow:0 1px 5px #17162214}
#reuseRoot .rx-step input{outline-offset:0;color:var(--rx-ink);width:63px;height:42px;border:0;background:none;-moz-appearance:textfield;appearance:textfield;text-align:center;font-size:23px;font-weight:640;padding:0;border-radius:6px}
#reuseRoot .rx-step input::-webkit-inner-spin-button,#reuseRoot .rx-step input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
#reuseRoot .rx-step input[aria-invalid=true]{box-shadow:inset 0 0 0 1px var(--rx-red)}
#reuseRoot .rx-rule{font-size:14px;line-height:1.7;color:#55565e}
#reuseRoot .rx-rule b{color:var(--rx-ink);font-weight:600;margin-right:10px}
#reuseRoot .rx-report{display:flex;align-items:center;gap:clamp(16px,2.5cqw,32px);min-height:132px;flex:1}
#reuseRoot .rx-meter{position:relative;width:clamp(104px,12cqw,144px);aspect-ratio:1;display:grid;place-items:center;flex-shrink:0}
#reuseRoot .rx-meter svg{width:100%;height:100%;position:absolute;inset:0;transform:rotate(-90deg)}
#reuseRoot .rx-meter circle+circle{stroke:var(--rx-red);transition:stroke .3s,stroke-dasharray .38s;stroke-linecap:round}
#reuseRoot .rx-meter[data-full=true] circle+circle{stroke:var(--rx-green)}
#reuseRoot .rx-meter[data-zero=true] circle:first-child{stroke:#fbe3e8}
#reuseRoot .rx-meter[data-zero=true] b{color:var(--rx-red)}
#reuseRoot .rx-meter span{display:flex;flex-direction:column;align-items:center;line-height:1}
#reuseRoot .rx-meter b{font-weight:680;font-size:clamp(31px,3.8cqw,46px);letter-spacing:-.04em}
#reuseRoot .rx-meter small{color:var(--rx-gray);margin-top:8px;font-size:13px}
#reuseRoot .rx-outcome{font-size:clamp(17px,1.82cqw,22px);line-height:1.45;letter-spacing:-.02em;font-weight:640;display:block;overflow-wrap:anywhere}
#reuseRoot .rx-outcome+.rx-hint{margin-top:6px}
#reuseRoot .rx-primary{padding:12px 22px;min-height:46px;max-width:100%;background:var(--rx-red);color:white;font-size:15px;font-weight:560;border-radius:28px;justify-self:start}
#reuseRoot .rx-primary:enabled:hover{background:#ae0f2c;color:#fff}
#reuseRoot .rx-bottom{margin-top:auto}
#reuseRoot .rx-status{font-size:14px;font-weight:560;color:var(--rx-red)}
#reuseRoot .rx-status[data-ok=true]{color:var(--rx-green)}
#reuseRoot .rx-foot{border-top:1px solid var(--rx-edge);display:flex;align-items:center;justify-content:space-between;padding:15px 4%;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--rx-gray)}
#reuseRoot .rx-trail{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-weight:540}
#reuseRoot .rx-trail b{color:var(--rx-red)}
#reuseRoot .rx-trail svg{width:15px;color:#acadb6}
#reuseRoot .rx-edit{display:grid;gap:10px}
#reuseRoot .rx-edit label{display:grid;grid-template-columns:66px minmax(0,1fr);align-items:center;gap:10px;font-size:14px;color:#484951}
#reuseRoot .rx-edit select,#reuseRoot .rx-fixed{background:#f6f6f8;border:1px solid #e7e7eb;padding:7px 9px;min-height:39px;width:100%;min-width:0;border-radius:9px;color:var(--rx-ink)}
#reuseRoot .rx-fixed{display:flex;align-items:center}
#reuseRoot .rx-history{display:grid;gap:5px;border-top:1px solid var(--rx-edge);padding-top:14px;font-size:14px;color:#4f5059}
#reuseRoot .rx-history span{display:flex;gap:14px;align-items:baseline}
#reuseRoot .rx-history time{flex-shrink:0;font-size:13px;color:var(--rx-gray)}
#reuseRoot .rx-evidence{display:flex;gap:10px;padding:15px;background:#f6f6f8;border-radius:13px;align-items:center;font-size:15px;cursor:pointer}
#reuseRoot .rx-evidence input{flex-shrink:0;width:19px;height:19px;accent-color:var(--rx-red);margin:0}
#reuseRoot .rx-proof{font-size:14px;display:flex;align-items:center;gap:6px}
#reuseRoot .rx-proof svg{color:var(--rx-green)}
#reuseRoot .rx-complete{color:var(--rx-green);display:flex;align-items:center;gap:12px}
#reuseRoot .rx-complete svg{width:34px;height:34px;padding:7px;border-radius:50%;background:#e6f5ee}
@media(prefers-reduced-motion:no-preference){#reuseRoot .rx-show{animation:rxReveal .32s ease-out both}}
@keyframes rxReveal{from{opacity:.15;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
@container (max-width:920px){
 #reuseRoot .rx-side{padding:0 6%;gap:14px}
 #reuseRoot .rx-step{gap:4px}
 #reuseRoot .rx-box{padding:14px;gap:7px}
 #reuseRoot .rx-tabs button{padding:8px 18px}
 #reuseRoot .rx-top{padding:17px 3%}
}
@container (max-width:760px){
 #reuseRoot .rx-board{grid-template-columns:1fr;padding:0}
 #reuseRoot .rx-side{padding:22px 6%;gap:14px}
 #reuseRoot .rx-side+.rx-side{border-top:1px solid var(--rx-edge);border-left:0}
 #reuseRoot .rx-report{min-height:106px}
 #reuseRoot .rx-meter{width:102px}
 #reuseRoot .rx-primary{min-height:44px}
 #reuseRoot .rx-foot{padding:16px 6%;gap:10px}
 #reuseRoot .rx-trail{gap:6px}
 #reuseRoot .rx-box{margin:0}
 #reuseRoot .rx-bottom{gap:10px}
 #reuseRoot .rx-box label{font-size:14px}
 #reuseRoot .rx-step button{width:40px;height:40px}
 #reuseRoot .rx-edit select{font-size:16px}
}
@container (max-width:590px){
 #reuseRoot .rx-shell{border-radius:22px}
 #reuseRoot .rx-top{padding:14px 4%}
 #reuseRoot .rx-tabs{width:100%;display:grid;grid-template-columns:1.4fr 1fr 1fr}
 #reuseRoot .rx-tabs button{padding:8px 4px;min-height:40px;gap:0;font-size:clamp(12px,3.9cqw,15px)}
 #reuseRoot .rx-tabs svg{display:none}
 #reuseRoot .rx-reset{position:absolute;right:6%;bottom:9px;font-size:13px;gap:4px}
 #reuseRoot .rx-shell{position:relative}
 #reuseRoot .rx-foot{flex-direction:column;align-items:start;padding-bottom:18px;gap:14px}
 #reuseRoot .rx-disclaimer{max-width:calc(100% - 85px);font-size:12px}
 #reuseRoot .rx-box{flex-wrap:wrap}
 #reuseRoot .rx-step{justify-content:space-between;gap:4px}
 #reuseRoot .rx-step input{width:56px;font-size:21px}
 #reuseRoot .rx-primary{padding:12px 18px}
 #reuseRoot .rx-line{gap:6px}
}
@container (max-width:405px){
 #reuseRoot .rx-box{display:grid;justify-content:stretch}
 #reuseRoot .rx-meter{width:90px}
 #reuseRoot .rx-meter b{font-size:28px}
 #reuseRoot .rx-meter small{font-size:12px;margin-top:6px}
 #reuseRoot .rx-side{padding:18px 5%;gap:12px}
 #reuseRoot .rx-trail{font-size:12px;gap:4px}
 #reuseRoot .rx-trail svg{width:12px}
 #reuseRoot .rx-edit label{grid-template-columns:60px minmax(0,1fr);gap:6px}
 #reuseRoot .rx-edit select{padding:6px}
 #reuseRoot .rx-hint,#reuseRoot .rx-rule{font-size:13px}
 #reuseRoot .rx-report{gap:13px}
}
`
  const fresh = item => ({area:0,rule:0,person:0,value:item.initial,test:item.retry,stage:'draft',log:[],proof:false})
  const records = cases.map(fresh)
  let index = 0, editing = false

  const style = document.createElement('style')
  style.textContent = css
  host.append(style)
  const shell = document.createElement('div')
  shell.className = 'rx-shell'
  shell.innerHTML = '<div class="rx-top"><div role="group" aria-label="切换业务模板" class="rx-tabs">'+
    cases.map((c,i)=>'<button type="button" data-case="'+i+'">'+icon(c.icon)+c.tab+'</button>').join('')+
    '</div><button type="button" data-act="reset" class="rx-reset">'+icon('reset')+'重置本例</button></div><div class="rx-board"></div><div class="rx-foot"><div class="rx-trail"></div><span class="rx-disclaimer">模板示例 · 操作仅在本页生效</span></div>'
  host.append(shell)
  const find = sel => shell.querySelector(sel)
  const current = () => records[index]
  const example = () => cases[index]
  const button = (id,label,style='rx-primary') => '<button type="button" data-act="'+id+'" class="'+style+'">'+label+'</button>'
  const action = (id,label) => button(id,label+icon('arrow'))
  const hint = txt => '<span class="rx-hint">'+txt+'</span>'
  const label = txt => '<span class="rx-eyebrow">'+txt+'</span>'
  const title = txt => '<strong class="rx-title">'+txt+'</strong>'
  function selector(name,caption,list) {
    return '<label>'+caption+'<select data-field="'+name+'">'+list.map((opt,i)=>'<option value="'+i+'"'+(current()[name]===i?' selected':'')+'>'+opt+'</option>').join('')+'</select></label>'
  }
  function field(review=false) {
    const c=example(), s=current(), id=review?'test':'value'
    const caption=review?c.verify:c.label
    return '<div class="rx-box"><label for="rx-'+id+'">'+caption+'（'+c.unit+'）</label><div class="rx-step">'+
      '<button type="button" data-act="minus" aria-label="减少'+caption+'">'+icon('minus')+'</button>'+
      '<input type="number" id="rx-'+id+'" data-field="'+id+'" value="'+(s[id]??'')+'" min="'+(c.min??0)+'" max="'+c.max+'" step="'+(index===2?'0.1':'1')+'" inputmode="'+(index===2?'decimal':'numeric')+'" aria-describedby="rx-result" required>'+
      '<button type="button" data-act="plus" aria-label="增加'+caption+'">'+icon('plus')+'</button></div></div>'
  }
  function editor() {
    const c=example()
    return '<div class="rx-edit">'+selector('area',c.scope,c.areas)+(c.options?selector('rule','计分规则',c.options):'<label>计分规则<span class="rx-fixed">沿用 SOP-042</span></label>')+
      selector('person','整改人',c.assignees)+'</div>'+hint('更改立即应用于当前模板。')
  }
  function report() {
    const c=example()
    return '<div class="rx-line">'+label('单项报告 · 自动计分')+'<span class="rx-status" data-status></span></div>'+
      '<div class="rx-report"><div class="rx-meter"><svg aria-hidden="true" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="none" stroke="#f0f0f3" stroke-width="9"/><circle cx="60" cy="60" r="54" fill="none" pathLength="100" stroke-width="9"/></svg><span><b data-score></b><small>满分 '+c.base+'</small></span></div>'+
      '<div aria-live="polite" id="rx-result"><strong class="rx-outcome"></strong><span class="rx-hint"></span></div></div>'+
      '<div class="rx-bottom"><span class="rx-hint" data-owner></span>'+action('send',c.action)+'</div>'
  }
  function left() {
    const c=example(),s=current(),draft=s.stage==='draft'
    const heading = '<div class="rx-line">'+label(draft?(editing?'检查清单 · 模板设置':c.owner+' · 现场录入'):'初查报告 · '+c.owner)+(draft?button('edit',editing?'完成编辑':icon('edit')+'编辑清单','rx-link'):'')+'</div>'
    const entry = '<div>'+title(c.item)+hint(c.areas[s.area]+'　'+c.context)+'</div>'
    const rule = '<div class="rx-rule"><b>计分规则</b>'+c.rule(s.rule)+'</div>'
    if(draft) return heading+entry+(editing?editor():field()+rule)
    const score = c.base-c.loss(s.value,s.rule)
    return heading+entry+'<div class="rx-line"><strong>'+c.label+' '+s.value+' '+c.unit+'</strong><strong>'+score+' / '+c.base+' 分</strong></div>'+
      rule+'<div class="rx-history">'+s.log.map(l=>'<span><time>'+l.at+'</time>'+l.text+'</span>').join('')+'</div>'
  }
  function right() {
    const c=example(),s=current(),stage=s.stage
    if(stage==='draft')return report()
    if(stage==='work') return label('整改任务 · '+c.assignees[s.person])+
      '<div>'+title(c.work)+hint('处理完毕后，提交记录给'+c.approver+'。')+'</div>'+
      '<label class="rx-evidence"><input type="checkbox" data-field="proof"'+(s.proof?' checked':'')+'>附上'+c.proof+'（示例）</label>'+
      '<div class="rx-bottom">'+action('submit','提交'+c.finish)+'</div>'
    if(stage==='review') return label(c.finish+'验收 · '+c.approver)+
      '<div class="rx-proof">'+icon('done')+'已附'+c.proof+'</div>'+
      field(true)+'<div class="rx-bottom"><span class="rx-status" id="rx-result" aria-live="polite"></span>'+action('decide','确认通过')+'</div>'
    const closed=stage==='done'
    return label('单项报告 · 已归档')+'<div class="rx-complete">'+icon('done')+title(closed?c.finish+'通过，整改完成':'现场检查通过')+'</div>'+
      hint(closed?'已保留初查分数及整改记录，便于下次对照。':'本次检查没有发现异常，无需派发整改任务。')+
      '<div class="rx-bottom">'+button('reset','重新体验','rx-link')+action('next','试试'+cases[(index+1)%cases.length].tab)+'</div>'
  }
  function update() {
    const c=example(),s=current(),review=s.stage==='review'
    if(s.stage==='work'){find('[data-act=submit]').disabled=!s.proof;return}
    if(s.stage!=='draft'&&!review)return
    const v=review?s.test:s.value,valid=v!==null
    const input=find('input[type=number]')
    if(input){
      input.setAttribute('aria-invalid',String(!valid))
      find('[data-act=minus]').disabled=valid&&v<=(c.min??0)
      find('[data-act=plus]').disabled=valid&&v>=c.max
    }
    const loss=valid?c.loss(v,s.rule):null,ok=loss===0
    const error=index===2?'请填 −40 至 50 °C，最多一位小数':'请填 0 至 '+c.max+' 的整数'
    if(review) {
      const verdict=find('#rx-result')
      verdict.dataset.ok=String(ok)
      verdict.textContent=!valid?error:ok?c.finish+'达标':c.finish+'未达标'
      const decide=find('[data-act=decide]')
      decide.disabled=!valid
      decide.innerHTML=(ok?'确认通过':c.fail)+icon('arrow')
      return
    }
    const score=valid?c.base-loss:null
    find('[data-score]').textContent=score??'—'
    find('.rx-meter').dataset.full=String(ok)
    find('.rx-meter').dataset.zero=String(score===0)
    const arc=find('.rx-meter circle+circle')
    arc.setAttribute('stroke-dasharray',(100*score/c.base)+' 100')
    arc.style.visibility=score?'visible':'hidden'
    find('[data-status]').dataset.ok=String(ok)
    find('[data-status]').textContent=!valid?'待录入':ok?'合格':'待整改'
    find('.rx-outcome').textContent=valid?c.result(v,s.rule):error
    find('#rx-result .rx-hint').textContent=valid?(ok?'本项未扣分':'本项扣 '+loss+' 分'):''
    find('[data-owner]').textContent=valid?(ok?'无需整改':'责任人 · '+c.assignees[s.person]):''
    const send=find('[data-act=send]')
    send.disabled=!valid&&!editing
    send.innerHTML=(editing?'返回现场录入':ok?'归档报告':c.action)+icon('arrow')
  }
  function render(focus=false) {
    const c=example(),s=current()
    shell.querySelectorAll('[data-case]').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)))
    const board=find('.rx-board')
    board.innerHTML='<div class="rx-side">'+left()+'</div><div class="rx-side">'+right()+'</div>'
    const progress=editing?0:({draft:1,work:3,review:4,done:4,archived:2})[s.stage]
    find('.rx-trail').innerHTML=['清单','现场','报告','整改',c.finish].map((step,i)=>progress===i?'<b>'+step+'</b>':step).join(icon('arrow'))
    update()
    if(focus){
      const target=find('.rx-edit select')||find('.rx-evidence input')||find('.rx-step input')||find('[data-act=next]')
      if(target)target.focus({preventScroll:true})
    }
  }
  function selectTemplate(i) {
    if(!Number.isInteger(i)||!cases[i])return
    index=i
    editing=false
    render()
    const board=find('.rx-board')
    board.classList.remove('rx-show')
    void board.offsetWidth
    board.classList.add('rx-show')
  }
  function log(text) {
    const at=new Date().toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})
    current().log.push({at,text})
  }
  shell.addEventListener('input',event=>{
    const t=event.target, key=t.dataset.field
    if(key==='value'||key==='test') {
      current()[key]=t.validity.valid&&Number.isFinite(t.valueAsNumber)?t.valueAsNumber:null
      update()
    }
  })
  shell.addEventListener('change',event=>{
    const t=event.target,key=t.dataset.field
    if(['area','rule','person'].includes(key)) {
      current()[key]=t.selectedIndex
      const c=example()
      find('.rx-title+.rx-hint').textContent=c.areas[current().area]+'　'+c.context
      update()
    }
    if(key==='proof'){current().proof=t.checked;update()}
  })
  shell.addEventListener('click',event=>{
    const b=event.target.closest('button')
    if(!b||b.disabled)return
    if(b.hasAttribute('data-case')){selectTemplate(Number(b.dataset.case));return}
    const c=example(),s=current()
    const a=b.dataset.act
    if(a==='plus'||a==='minus') {
      const key=s.stage==='review'?'test':'value'
      const n=s[key]??0
      s[key]=fmt(Math.min(c.max,Math.max(c.min??0,n+(a==='plus'?1:-1))))
      find('input[type=number]').value=s[key]
      update()
      return
    }
    if(a==='next'){selectTemplate((index+1)%cases.length);return}
    if(a==='reset'){records[index]=fresh(c);editing=false;render();return}
    if(a==='edit'||(a==='send'&&editing)){editing=!editing;render(event.detail===0);return}
    if(a==='send'&&s.stage==='draft'&&s.value!==null) {
      const ok=c.loss(s.value,s.rule)===0
      s.stage=ok?'archived':'work'
      log(ok?'检查通过，报告归档':'已派给'+c.assignees[s.person]+' · '+c.work)
    }else if(a==='submit'&&s.stage==='work'&&s.proof) {
      log(c.assignees[s.person]+'完成处理，提交'+c.finish)
      s.stage='review'
    }else if(a==='decide'&&s.stage==='review'&&s.test!==null) {
      const ok=c.loss(s.test,s.rule)===0
      log(c.approver+c.finish+' '+s.test+' '+c.unit+'，'+(ok?'验收通过':c.fail))
      s.stage=ok?'done':'work'
      s.test=c.retry
      s.proof=false
    }else return
    render(event.detail===0)
  })
  window.showReuse=selectTemplate
  selectTemplate(0)
})()
