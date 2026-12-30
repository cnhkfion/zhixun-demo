;(() => {
  'use strict'
  const root = document.getElementById('gallery')
  if (!root || root.querySelector('#flow')) return
  const scenes = [
    [0, 'plan', '稽核计划', '两个团队，一份计划。', '按门店或项目组查看排期。'],
    [1, 'field', '现场查核', '到店，直接开查。', '对照预选样本，逐项记录异常。'],
    [3, 'single', '单店报告', '每一分，都有依据。', '从单店成绩回看扣分明细。'],
    [4, 'fix', '整改跟进', '整改，追到最后一步。', '核对回复和凭证，再决定是否验收。'],
    [2, 'report', '整体报告', '全国表现，一图看清。', '从门店热力图查看单店排名和失分项。'],
    [5, 'desk', '工作台', '今天，先做哪一件？', '从工作台接着处理待办。']
  ]
  const css = document.createElement('style')
  css.textContent = `
#gallery{--gal-edge:max(5%,(100% - 1160px)/2);padding:58px 0 0;background:#f5f5f7;color:#19191c}
#gallery .gal-head{max-width:1160px;width:90%;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:12px}
#gallery h2{font-weight:670;font-size:clamp(36px,3.55vw,54px);line-height:1.2;letter-spacing:-.045em;margin:0}
#gallery .arrows{display:flex;gap:10px}
#gallery .arrows button{width:40px;height:40px;border-radius:50%;background:#e0e0e4;display:grid;place-items:center;color:#242427}
#gallery .arrows button:disabled{opacity:.36;cursor:default}
#gallery .arrows svg{width:21px;height:21px}
#gallery svg{stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
#gallery #flow{display:flex;gap:21px;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;padding:32px var(--gal-edge) 58px;scroll-padding-inline:var(--gal-edge);scroll-snap-type:x mandatory}
#gallery #flow::-webkit-scrollbar{display:none}
#gallery #flow button{flex:0 0 clamp(350px,32.8vw,424px);height:clamp(366px,30vw,398px);position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;text-align:left;scroll-snap-align:start;background:white;color:#1a1a1e;padding:clamp(26px,2.15vw,31px);border-radius:27px;box-shadow:0 6px 26px #1f1b2505;transition:transform .3s ease,box-shadow .3s ease}
#gallery #flow button:nth-child(3n+2){background:#18181b;color:#fafafa}
#gallery #flow button:nth-child(3n){background:linear-gradient(155deg,#fff0e9,#f8c5c6);color:#481421}
#gallery #flow small{font-size:14px;color:inherit;font-weight:580;opacity:.76;line-height:1.4}
#gallery #flow strong{font-size:clamp(25px,2.13vw,31px);letter-spacing:-.044em;line-height:1.24;margin:12px 0 8px;font-weight:665}
#gallery #flow span{font-size:15px;opacity:.8;line-height:1.5}
#gallery #flow img{width:126%;height:auto;position:absolute;top:39%;left:7.3%;border-radius:13px;box-shadow:0 10px 34px #18182222;transition:transform .5s cubic-bezier(.22,.61,.36,1);transform-origin:10% 25%;user-select:none}
#gallery #flow b{position:absolute;bottom:18px;right:18px;width:38px;height:38px;background:#19191cf2;color:white;display:grid;place-items:center;border-radius:50%;box-shadow:0 1px 5px #12122518;transition:background-color .24s}
#gallery #flow b svg{width:19px;height:19px}
@media(hover:hover){
  #gallery .arrows button:enabled:hover{background:#d5d5da}
  #gallery #flow button:hover{transform:translateY(-4px);box-shadow:0 15px 38px #21192510}
  #gallery #flow button:hover img{transform:scale(1.048)}
  #gallery #flow button:hover b{background:#cc1536}
}
@media(max-width:740px){
  #gallery{padding-top:43px}
  #gallery h2{font-size:clamp(24px,6.8vw,32px);line-height:1.26}
  #gallery #flow{gap:15px;padding-block:25px 45px}
  #gallery #flow button{flex-basis:min(80vw,354px);height:345px;border-radius:23px;padding:24px}
  #gallery #flow strong{font-size:clamp(21px,6.15vw,25px)}
  #gallery #flow span{font-size:14px}
  #gallery #flow img{left:24px;width:142%;top:39%}
  #gallery #flow b{right:14px;bottom:14px;width:36px;height:36px}
  #gallery .arrows{gap:7px}
  #gallery .arrows button{width:35px;height:35px}
}
@media(max-width:560px){#gallery h2 span{display:block}}
@media(max-width:370px){
  #gallery #flow button{height:328px;padding:18px}
  #gallery #flow img{left:18px;top:41%;width:148%}
  #gallery #flow strong{font-size:20px;margin:10px 0 7px}
  #gallery #flow span{font-size:13px}
}
@media(prefers-reduced-motion:reduce){#gallery #flow button,#gallery #flow img{transition:none!important;transform:none!important}}
`
  document.head.append(css)
  root.setAttribute('aria-labelledby', 'galleryTitle')
  root.innerHTML = `
    <div class="gal-head">
      <h2 id="galleryTitle">跟着一次查核，<span>看懂智巡。</span></h2>
      <div class="arrows">
        <button type="button" aria-label="上一个场景" aria-controls="flow" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg></button>
        <button type="button" aria-label="下一个场景" aria-controls="flow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg></button>
      </div>
    </div>
    <div id="flow" role="group" aria-label="六个业务场景，选择卡片进入系统体验">
      ${scenes.map(([index, image, label, title, subtitle]) => `
      <button type="button" data-step="${index}" aria-controls="try">
        <small>${label}</small>
        <strong>${title}</strong>
        <span>${subtitle}</span>
        <img loading="lazy" src="/zhixun-demo/shots/${image}.png?v=0ad2dcd05f" alt="" draggable="false">
        <b aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19 19 5M5 5h14v14"/></svg></b>
      </button>`).join('')}
    </div>`
  const rail = root.querySelector('#flow')
  const [left, right] = root.querySelectorAll('.arrows button')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const cards = [...rail.children]
  function update() {
    left.disabled = rail.scrollLeft <= 1
    right.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1
  }
  function scroll(direction) {
    // Last card can stop partway through a normal step on wide screens.
    const stride = cards[1].offsetLeft - cards[0].offsetLeft
    const ratio = rail.scrollLeft / stride
    const index = direction > 0 ? Math.floor(ratio + .01) + 1 : Math.ceil(ratio - .01) - 1
    rail.scrollTo({ left: index * stride, behavior: motion.matches ? 'instant' : 'smooth' })
  }
  left.onclick = () => scroll(-1)
  right.onclick = () => scroll(1)
  rail.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update, { passive: true })
  cards.forEach((card, idx) => {
    card.onclick = () => Number(card.dataset.step)===2 ? window.visitHeat() : window.jump(Number(card.dataset.step))
    card.onkeydown = event => {
      const to = { ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: cards.length - 1 }[event.key]
      if (to === undefined || !cards[to]) return
      event.preventDefault()
      cards[to].focus({ preventScroll: true })
      rail.scrollTo({ left: cards[to].offsetLeft - cards[0].offsetLeft, behavior: motion.matches ? 'instant' : 'smooth' })
    }
  })
  update()
  if (location.hash === '#gallery') requestAnimationFrame(() => {
    if (location.hash === '#gallery') root.scrollIntoView({behavior: 'instant'})
  })
})()
