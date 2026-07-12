const state = {
  device: 'desktop',
  selected: null,
  sections: [
    {id:'contact', type:'contact', label:'Contact', locked:true},
    {id:'express', type:'express', label:'Express checkout', locked:false},
    {id:'shipping', type:'shipping', label:'Shipping address', locked:true},
    {id:'delivery', type:'delivery', label:'Delivery method', locked:true},
    {id:'payment', type:'payment', label:'Payment', locked:true},
    {id:'summary', type:'summary', label:'Order summary', locked:true},
  ],
  branding: { logoText:'im8', accent:'#14151A', badges:false },
  payments: { card:true, applepay:false, googlepay:false, paypal:false, klarna:false, crypto:false },
  upsell: { enabled:false, name:'Travel packets (10ct)', price:'$18.00' },
  returns: { heading:'Check your order status', helper:'Enter your receipt number and email to check order status, return eligibility, or start a return — no account required.', windowDays:30, requireEmail:true },
  layout: 'accordion',
  activeStep: 0,
  activeAccordion: 'contact',
  device: 'desktop',
  theme: 'minimal'
};
let sectionCounter = 1;

function el(html){ const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstChild; }

/* ---------- AGENT SCORING ---------- */
function computeScore(){
  let score = 58;
  const idx = state.sections.findIndex(s=>s.type==='express');
  if(idx === 0 || idx === 1) score += 5;
  if(state.branding.badges) score += 5;
  if(state.upsell.enabled) score += 6;
  if(state.sections.some(s=>s.type==='returns')) score += 4;
  const sectionCount = state.sections.length;
  if(state.layout === 'full' && state.device === 'mobile' && sectionCount >= 5) score -= 5;
  if(state.layout === 'accordion' || state.layout === 'steps') score += 3;
  if(state.layout === 'split' && state.device === 'desktop') score += 4;
  const payCount = Object.values(state.payments).filter((v,idx)=>v && Object.keys(state.payments)[idx] !== 'crypto').length;
  score += (payCount-1) * 3;
  if(payCount <= 1) score -= 4;
  return Math.max(0, Math.min(99, Math.round(score)));
}

function computeApprovalRate(){
  const payCount = Object.values(state.payments).filter(Boolean).length;
  let rate = 89 + (payCount - 1) * 1.8;
  return Math.max(80, Math.min(97, Math.round(rate * 10) / 10));
}

let lastScore = null;
let lastApproval = null;
function renderAgent(){
  const score = computeScore();
  document.getElementById('score-num').textContent = score;
  document.getElementById('score-bar-fill').style.width = score + '%';
  const deltaEl = document.getElementById('score-delta');
  if(lastScore !== null && score !== lastScore){
    const diff = score - lastScore;
    deltaEl.textContent = (diff > 0 ? '+' : '') + diff;
    deltaEl.style.color = diff > 0 ? 'var(--good)' : 'var(--danger)';
  } else if (lastScore === null) {
    deltaEl.textContent = '';
  }
  lastScore = score;
  renderSuggestions();

  const approval = computeApprovalRate();
  document.getElementById('approval-num').textContent = approval + '%';
  const approvalDeltaEl = document.getElementById('approval-delta');
  if(lastApproval !== null && approval !== lastApproval){
    const diff = Math.round((approval - lastApproval) * 10) / 10;
    approvalDeltaEl.textContent = (diff > 0 ? '+' : '') + diff + '%';
    approvalDeltaEl.style.color = diff > 0 ? 'var(--good)' : 'var(--danger)';
  } else if (lastApproval === null) {
    approvalDeltaEl.textContent = '';
  }
  lastApproval = approval;
}

function renderSuggestions(){
  const box = document.getElementById('suggestions');
  const suggestions = [];
  const expressIdx = state.sections.findIndex(s=>s.type==='express');
  if(expressIdx > 1){
    suggestions.push({
      text: 'Move Express checkout above the contact step',
      lift: '+5 pts',
      tag: 'Conversion',
      apply: () => {
        const i = state.sections.findIndex(s=>s.type==='express');
        state.sections.splice(i,1);
        state.sections.splice(1,0,{id:'express',type:'express',label:'Express checkout',locked:false});
        flashSection('express');
      }
    });
  }
  if(!state.branding.badges){
    suggestions.push({
      text: 'Turn on trust badges near payment',
      lift: '+5 pts',
      tag: 'Retention & LTV',
      apply: () => { state.branding.badges = true; flashSection('payment'); }
    });
  }
  if(!state.upsell.enabled){
    suggestions.push({
      text: 'Add a one-click upsell to order summary',
      lift: '+6 pts',
      tag: 'Revenue',
      apply: () => { state.upsell.enabled = true; flashSection('summary'); }
    });
  }
  if(!state.payments.applepay){
    suggestions.push({
      text: 'Enable Apple Pay — top method for mobile buyers',
      lift: '+3 pts',
      tag: 'Conversion',
      apply: () => { state.payments.applepay = true; flashSection('payment'); }
    });
  }
  if(!state.payments.klarna){
    suggestions.push({
      text: 'Enable Klarna for higher AOV carts',
      lift: '+3 pts',
      tag: 'Conversion',
      apply: () => { state.payments.klarna = true; flashSection('payment'); }
    });
  }
  if(!state.sections.some(s=>s.type==='returns')){
    suggestions.push({
      text: 'Add a self-service order lookup & returns block — reduces support tickets and builds pre-purchase trust',
      lift: '+4 pts',
      tag: 'Retention & LTV',
      apply: () => { addReturnsSection(); }
    });
  }
  if(!state.payments.crypto){
    suggestions.push({
      text: 'Consider crypto payments if your audience skews Gen Z / international — adoption is growing but still niche, so no guaranteed lift',
      lift: 'situational',
      tag: 'Situational',
      apply: () => { state.payments.crypto = true; flashSection('payment'); }
    });
  }
  const sectionCountForLayout = state.sections.length;
  if(state.layout === 'full' && state.device === 'mobile' && sectionCountForLayout >= 5){
    suggestions.push({
      text: 'Switch off Full layout on mobile — showing every section at once on a small screen increases hesitation. Try Accordion instead.',
      lift: '+5 pts',
      tag: 'Conversion',
      apply: () => {
        state.layout = 'accordion';
        state.activeAccordion = state.sections[0].id;
        document.getElementById('layout-picker').value = 'accordion';
        updateFrameClasses();
      }
    });
  }
  if(state.layout !== 'split' && state.device === 'desktop'){
    suggestions.push({
      text: 'Try Split view on desktop — a sticky order summary keeps the total visible and reduces cart-total confusion',
      lift: '+4 pts',
      tag: 'Conversion',
      apply: () => {
        state.layout = 'split';
        document.getElementById('layout-picker').value = 'split';
        updateFrameClasses();
      }
    });
  }

  if(suggestions.length === 0){
    box.innerHTML = `<div class="all-clear">Nice — no open suggestions right now. The agent keeps watching as you edit.</div>`;
    return;
  }

  box.innerHTML = '';
  suggestions.slice(0,3).forEach(sug=>{
    const card = el(`
      <div class="suggestion">
        <div class="sug-top">
          <div class="sug-text">${sug.text}</div>
          <div class="sug-lift">${sug.lift}</div>
        </div>
        <div class="sug-tag tag-${sug.tag.replace(/[^a-zA-Z]/g,'').toLowerCase()}">${sug.tag}</div>
        <button class="sug-apply">Apply</button>
      </div>
    `);
    card.querySelector('.sug-apply').addEventListener('click', ()=>{
      sug.apply();
      renderAll();
    });
    box.appendChild(card);
  });
}

function flashSection(type){
  setTimeout(()=>{
    const items = document.querySelectorAll('.section-item');
    items.forEach(it=>{
      const s = state.sections.find(x=>x.id===it.dataset.id);
      if(s && s.type===type){ it.classList.add('flash'); setTimeout(()=>it.classList.remove('flash'), 900); }
    });
  }, 30);
}

function addReturnsSection(){
  if(state.sections.some(s=>s.type==='returns')) { state.selected='returns'; renderAll(); return; }
  sectionCounter++;
  state.sections.push({id:'returns', type:'returns', label:'Order lookup & returns', locked:false});
  state.selected = 'returns';
  renderAll();
  flashSection('returns');
}

/* ---------- SECTIONS ---------- */
function renderSections(){
  const list = document.getElementById('section-list');
  list.innerHTML = '';
  state.sections.forEach((s, i) => {
    const item = el(`
      <div class="section-item ${state.selected===s.id?'selected':''}" data-id="${s.id}">
        <span class="grip">⠿</span>
        <div style="flex:1">
          <span class="label">${s.label}</span>
          ${s.locked ? '<span class="type">Fixed position</span>' : '<span class="type">Reorderable</span>'}
        </div>
        ${s.locked ? '<span class="locked">🔒</span>' : `
        <div class="arrows">
          <button data-act="up" ${i===0?'disabled':''}>▲</button>
          <button data-act="down" ${i===state.sections.length-1?'disabled':''}>▼</button>
        </div>`}
      </div>
    `);
    item.addEventListener('click', (e) => {
      if(e.target.dataset.act) return;
      state.selected = s.id;
      renderSections(); renderConfig();
    });
    item.querySelectorAll('[data-act]').forEach(btn=>{
      btn.addEventListener('click', (e)=>{
        e.stopPropagation();
        const idx = state.sections.findIndex(x=>x.id===s.id);
        const dir = btn.dataset.act === 'up' ? -1 : 1;
        const swapWith = idx+dir;
        if(state.sections[swapWith]){
          [state.sections[idx], state.sections[swapWith]] = [state.sections[swapWith], state.sections[idx]];
          renderAll();
        }
      });
    });
    list.appendChild(item);
  });
}

function renderConfig(){
  const panel = document.getElementById('config-panel');
  const s = state.sections.find(x=>x.id===state.selected);
  if(!s){ panel.innerHTML = '<div class="empty-config">Select a section on the left to edit its settings.</div>'; return; }

  let body = `<div class="panel-title" style="padding:0 16px 10px;">${s.label}</div>`;
  if(['express','summary','contact','shipping','delivery'].includes(s.type)){
    body += `
      <div class="field">
        <label>Logo text</label>
        <input type="text" id="cfg-logo" value="${state.branding.logoText}">
      </div>
      <div class="field">
        <label>Accent color</label>
        <div class="color-row">
          <input type="color" id="cfg-accent" value="${state.branding.accent}">
          <span>${state.branding.accent}</span>
        </div>
      </div>`;
    body += `<div class="toggle-row">
        <div><div class="name">Trust badges</div><div class="desc">Security badges near payment</div></div>
        <label class="switch"><input type="checkbox" id="cfg-badges" ${state.branding.badges?'checked':''}><span class="slider"></span></label>
      </div>`;
  }
  if(s.type==='payment'){
    body += `<div class="panel-title" style="padding:14px 16px 8px;">Accepted methods</div>`;
    Object.entries({card:'Credit card',applepay:'Apple Pay',googlepay:'Google Pay',paypal:'PayPal',klarna:'Klarna',crypto:'Crypto (BTC, USDC)'}).forEach(([k,label])=>{
      body += `<div class="toggle-row">
        <div class="name">${label}</div>
        <label class="switch"><input type="checkbox" class="cfg-pay" data-key="${k}" ${state.payments[k]?'checked':''}><span class="slider"></span></label>
      </div>`;
    });
  }
  if(s.type==='summary'){
    body += `<div class="panel-title" style="padding:14px 16px 8px;">Post-purchase upsell</div>
      <div class="toggle-row">
        <div><div class="name">Show upsell offer</div><div class="desc">One-click add-on before payment</div></div>
        <label class="switch"><input type="checkbox" id="cfg-upsell" ${state.upsell.enabled?'checked':''}><span class="slider"></span></label>
      </div>`;
    if(state.upsell.enabled){
      body += `<div class="field" style="margin-top:12px">
        <label>Offer product</label>
        <input type="text" id="cfg-upsell-name" value="${state.upsell.name}">
      </div>
      <div class="field">
        <label>Price</label>
        <input type="text" id="cfg-upsell-price" value="${state.upsell.price}">
      </div>`;
    }
  }
  if(s.type==='returns'){
    body += `
      <div class="field">
        <label>Heading</label>
        <input type="text" id="cfg-returns-heading" value="${state.returns.heading}">
      </div>
      <div class="field">
        <label>Helper text</label>
        <input type="text" id="cfg-returns-helper" value="${state.returns.helper}">
      </div>
      <div class="field">
        <label>Return window (days)</label>
        <input type="text" id="cfg-returns-window" value="${state.returns.windowDays}">
      </div>
      <div class="toggle-row" style="padding-left:0;padding-right:0;">
        <div><div class="name">Require email match</div><div class="desc">Verify receipt number against order email</div></div>
        <label class="switch"><input type="checkbox" id="cfg-returns-email" ${state.returns.requireEmail?'checked':''}><span class="slider"></span></label>
      </div>`;
  }

  panel.innerHTML = body;

  const logo = document.getElementById('cfg-logo');
  if(logo) logo.addEventListener('input', e=>{ state.branding.logoText = e.target.value; renderPreview(); });
  const accent = document.getElementById('cfg-accent');
  if(accent) accent.addEventListener('input', e=>{ state.branding.accent = e.target.value; renderConfig(); renderPreview(); });
  const badges = document.getElementById('cfg-badges');
  if(badges) badges.addEventListener('change', e=>{ state.branding.badges = e.target.checked; renderAll(); });
  document.querySelectorAll('.cfg-pay').forEach(cb=>{
    cb.addEventListener('change', e=>{ state.payments[e.target.dataset.key] = e.target.checked; renderAll(); });
  });
  const upsellToggle = document.getElementById('cfg-upsell');
  if(upsellToggle) upsellToggle.addEventListener('change', e=>{ state.upsell.enabled = e.target.checked; renderConfig(); renderAll(); });
  const upsellName = document.getElementById('cfg-upsell-name');
  if(upsellName) upsellName.addEventListener('input', e=>{ state.upsell.name = e.target.value; renderPreview(); });
  const upsellPrice = document.getElementById('cfg-upsell-price');
  if(upsellPrice) upsellPrice.addEventListener('input', e=>{ state.upsell.price = e.target.value; renderPreview(); });
  const rHeading = document.getElementById('cfg-returns-heading');
  if(rHeading) rHeading.addEventListener('input', e=>{ state.returns.heading = e.target.value; renderPreview(); });
  const rHelper = document.getElementById('cfg-returns-helper');
  if(rHelper) rHelper.addEventListener('input', e=>{ state.returns.helper = e.target.value; renderPreview(); });
  const rWindow = document.getElementById('cfg-returns-window');
  if(rWindow) rWindow.addEventListener('input', e=>{ state.returns.windowDays = e.target.value; renderPreview(); });
  const rEmail = document.getElementById('cfg-returns-email');
  if(rEmail) rEmail.addEventListener('change', e=>{ state.returns.requireEmail = e.target.checked; renderPreview(); });
}

/* ---------- PREVIEW ---------- */
function sectionContentHTML(s){
  const accent = state.branding.accent;
  if(s.type==='express'){
    return `<div class="checkout-section">
      <div class="express-row">
        <div class="express-btn" style="background:#ffc439;color:#003087;">PayPal</div>
        <div class="express-btn" style="background:#000;">Shop Pay</div>
        <div class="express-btn" style="background:#000;">G Pay</div>
      </div>
    </div>`;
  }
  if(s.type==='contact'){
    return `<div class="checkout-section"><h4>Contact</h4><div class="fake-input">Email address</div></div>`;
  }
  if(s.type==='shipping'){
    return `<div class="checkout-section"><h4>Delivery</h4><div class="fake-input">Country / region</div><div class="fake-input">Address</div></div>`;
  }
  if(s.type==='delivery'){
    return `<div class="checkout-section"><h4>Shipping method</h4><div class="fake-input">Standard — Free</div></div>`;
  }
  if(s.type==='payment'){
    const active = Object.entries(state.payments).filter(([k,v])=>v).map(([k])=>({card:'Card',applepay:'Apple Pay',googlepay:'Google Pay',paypal:'PayPal',klarna:'Klarna',crypto:'Crypto'}[k]));
    return `<div class="checkout-section">
      <h4>Payment</h4>
      <div class="fake-input">Card number</div>
      <div class="pay-methods">${active.map(a=>`<span class="pay-chip">${a}</span>`).join('')}</div>
      ${state.branding.badges ? `<div class="badges-row"><span class="badge-chip">🔒 Secure</span><span class="badge-chip">SSL</span><span class="badge-chip">Money-back</span></div>` : ''}
    </div>`;
  }
  if(s.type==='summary'){
    let html = `<div class="checkout-section"><h4>Order summary</h4>`;
    if(state.upsell.enabled){
      html += `<div class="upsell-card">
        <div class="thumb"></div>
        <div class="info"><div class="name">${state.upsell.name}</div><div class="price">${state.upsell.price}</div></div>
        <div class="upsell-add">Add</div>
      </div><div style="height:10px"></div>`;
    }
    html += `
      <div class="summary-row"><span>Subtotal</span><span>$64.00</span></div>
      <div class="summary-row"><span>Shipping</span><span>Free</span></div>
      <div class="summary-row total"><span>Total</span><span>$64.00</span></div>
      <button class="pay-btn" style="background:${accent}">Pay now</button>
    </div>`;
    return html;
  }
  if(s.type==='returns'){
    return `<div class="checkout-section">
      <div class="returns-card">
        <div class="returns-icon">↺</div>
        <h4 style="margin:10px 0 4px;font-size:14px;color:#14151A;text-transform:none;letter-spacing:0;">${state.returns.heading}</h4>
        <div class="returns-helper">${state.returns.helper}</div>
        <div class="fake-input" style="margin-top:12px;">Receipt or order number</div>
        ${state.returns.requireEmail ? `<div class="fake-input">Email used at purchase</div>` : ''}
        <button class="returns-check-btn" style="border-color:${accent};color:${accent}">Check status</button>
        <div class="returns-window">Eligible for return within ${state.returns.windowDays} days of delivery</div>
      </div>
    </div>`;
  }
  return '';
}

const STEP_GROUPS = [
  { label:'Info', types:['contact','express'] },
  { label:'Shipping', types:['shipping','delivery'] },
  { label:'Payment', types:['payment','summary','returns'] }
];

function renderPreview(){
  const body = document.getElementById('preview-body');
  let html = `<div class="preview-logo"><span class="placeholder">${state.branding.logoText || 'Logo'}</span></div>`;

  if(state.layout === 'split' && state.device === 'desktop'){
    const summarySection = state.sections.find(s=>s.type==='summary');
    const leftSections = state.sections.filter(s=>s.type!=='summary');
    let left = '', right = '';
    leftSections.forEach(s=>{ left += sectionContentHTML(s); });
    if(summarySection) right = sectionContentHTML(summarySection);
    html += `<div class="split-wrap">
      <div class="split-left">${left}</div>
      <div class="split-right"><div class="split-sticky">${right}</div></div>
    </div>`;
    body.innerHTML = html;
    return;
  }

  if(state.layout === 'steps'){
    html += `<div class="step-bar">`;
    STEP_GROUPS.forEach((g,i)=>{
      const status = i < state.activeStep ? 'done' : (i === state.activeStep ? 'active' : '');
      html += `<div class="step-chip ${status}" data-step="${i}">
        <span class="step-dot">${i < state.activeStep ? '✓' : i+1}</span>
        <span class="step-name">${g.label}</span>
      </div>${i < STEP_GROUPS.length-1 ? '<div class="step-line"></div>' : ''}`;
    });
    html += `</div>`;
    const currentTypes = STEP_GROUPS[state.activeStep].types;
    state.sections.filter(s=>currentTypes.includes(s.type)).forEach(s=>{ html += sectionContentHTML(s); });
    html += `<div class="step-nav">
      ${state.activeStep > 0 ? `<button class="step-nav-btn back" data-nav="back">Back</button>` : '<div></div>'}
      ${state.activeStep < STEP_GROUPS.length-1 ? `<button class="step-nav-btn next" style="background:${state.branding.accent}" data-nav="next">Continue</button>` : ''}
    </div>`;
    body.innerHTML = html;
    body.querySelectorAll('[data-step]').forEach(chip=>{
      chip.addEventListener('click', ()=>{ state.activeStep = parseInt(chip.dataset.step); renderPreview(); });
    });
    const nav = body.querySelector('[data-nav="next"]');
    if(nav) nav.addEventListener('click', ()=>{ state.activeStep++; renderPreview(); });
    const back = body.querySelector('[data-nav="back"]');
    if(back) back.addEventListener('click', ()=>{ state.activeStep--; renderPreview(); });
    return;
  }

  if(state.layout === 'accordion'){
    const activeIdx = state.sections.findIndex(s=>s.id === state.activeAccordion);
    state.sections.forEach((s, i)=>{
      const isOpen = s.id === state.activeAccordion;
      html += `<div class="accordion-item ${isOpen?'open':''}" data-id="${s.id}">
        <div class="accordion-head">
          <span class="accordion-check">${i < activeIdx ? '✓' : (i+1)}</span>
          <span class="accordion-label">${s.label}</span>
          <span class="accordion-chevron" style="display:inline-block;transform:rotate(${isOpen?45:0}deg);transition:transform .15s;">+</span>
        </div>
        ${isOpen ? `<div class="accordion-body">${sectionContentHTML(s)}</div>` : ''}
      </div>`;
    });
    body.innerHTML = html;
    body.querySelectorAll('.accordion-head').forEach(head=>{
      head.addEventListener('click', ()=>{
        state.activeAccordion = head.parentElement.dataset.id;
        renderPreview();
      });
    });
    return;
  }

  // full layout (default)
  state.sections.forEach(s=>{ html += sectionContentHTML(s); });
  body.innerHTML = html;
}

function renderAll(){
  renderSections();
  renderConfig();
  renderPreview();
  renderAgent();
}

function updateFrameClasses(){
  const frame = document.getElementById('device-frame');
  frame.className = `device-frame ${state.device} theme-${state.theme}`;
  if(state.layout === 'split' && state.device === 'desktop'){
    frame.style.width = '720px';
  } else {
    frame.style.width = '';
  }
}

document.getElementById('layout-picker').addEventListener('change', (e)=>{
  state.layout = e.target.value;
  state.activeStep = 0;
  state.activeAccordion = state.sections[0].id;
  updateFrameClasses();
  renderPreview();
});

document.getElementById('theme-picker').addEventListener('change', (e)=>{
  state.theme = e.target.value;
  updateFrameClasses();
});

document.getElementById('dev-desktop').addEventListener('click', ()=>{
  state.device = 'desktop';
  document.getElementById('dev-desktop').classList.add('active');
  document.getElementById('dev-mobile').classList.remove('active');
  updateFrameClasses();
  renderPreview();
});
document.getElementById('dev-mobile').addEventListener('click', ()=>{
  state.device = 'mobile';
  document.getElementById('dev-mobile').classList.add('active');
  document.getElementById('dev-desktop').classList.remove('active');
  updateFrameClasses();
  renderPreview();
});

document.getElementById('add-section').addEventListener('click', ()=>{
  addReturnsSection();
});

updateFrameClasses();
renderAll();
