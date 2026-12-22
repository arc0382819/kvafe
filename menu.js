const frog = document.querySelector('.heroPic .frog');
const motionControl = document.querySelector('.motion-control');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionKey = 'kvafe.motion';
let motionEnabled = !reducedMotion.matches;
try {
  const saved = sessionStorage.getItem(motionKey);
  if (saved === 'on' || saved === 'off') motionEnabled = saved === 'on';
} catch { /* Local files may have storage disabled. */ }

function syncMotion() {
  document.documentElement.classList.toggle('motion-on', motionEnabled);
  motionControl.hidden = false;
  motionControl.textContent = motionEnabled ? 'Выключить анимацию' : 'Включить анимацию';
  frog.disabled = !motionEnabled;
  frog.title = motionEnabled ? 'Ква!' : '';
  if (frog.disabled) frog.classList.remove('jumping');
}
motionControl.addEventListener('click', () => {
  motionEnabled = !motionEnabled;
  try {
    sessionStorage.setItem(motionKey, motionEnabled ? 'on' : 'off');
  } catch { /* Keep the choice for this page view. */ }
  syncMotion();
});
reducedMotion.addEventListener('change', () => {
  motionEnabled = !reducedMotion.matches;
  try { sessionStorage.removeItem(motionKey); } catch { /* Storage unavailable. */ }
  syncMotion();
});
syncMotion();
frog.classList.add('arrive');
frog.addEventListener('click', () => {
  frog.classList.remove('arrive');
  frog.classList.add('jumping');
});
frog.addEventListener('animationend', event => {
  if (event.animationName === 'leap') frog.classList.remove('jumping');
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      entries[0].target.classList.add('reveal');
      observer.disconnect();
    }
  }, { threshold: 0.25 });
  observer.observe(document.querySelector('.pictures'));
}
const byId = id => document.getElementById(id);
const tabs = document.querySelector('.tabs');
const drawer = byId('drawer'), content = byId('content'), basket = byId('basket');
const money = n => n.toLocaleString('ru-RU') + ' ₽';
let data, active, view, returnTo;
let cart = {};
try { cart = JSON.parse(localStorage.getItem('kvafe.cart')) || {}; } catch {}
const variants = new Map(), selected = new Map();
const keyOf = (item,v) => item.id + ':' + v.id;
function lines() {
  return Object.entries(cart).map(([key,count]) => ({key,count,...variants.get(key)}));
}
function subtotal() {
  return lines().reduce((s,l) => s+l.price*l.count,0);
}
function syncCart() {
  try { localStorage.setItem('kvafe.cart', JSON.stringify(cart)); } catch {}
  const count = Object.values(cart).reduce((a,b) => a+b,0);
  basket.hidden = !count;
  basket.replaceChildren(node('span','Корзина · '+count),node('strong',money(subtotal())));
  document.body.classList.toggle('has-cart',!!count);
  document.querySelectorAll('[data-counter]').forEach(box => counter(box,box.dataset.counter));
}
function counter(box,key) {
  box.dataset.counter = key;
  const count = cart[key] || 0;
  const change = delta => {
    const next = count+delta;
    if (next) cart[key]=next; else delete cart[key];
    syncCart();
    if (drawer.open) showCart();
    const area = drawer.open ? content : tabs.parentNode;
    const target = Array.from(area.querySelectorAll('[data-counter]')).find(el=>el.dataset.counter===key);
    (target?.querySelector(delta>0?'button:last-child':'button') || byId('heading')).focus({preventScroll:true});
  };
  box.replaceChildren();
  const name = variants.get(key).name;
  if (count) box.append(action('−',()=>change(-1),'','Уменьшить — '+name),node('b',count));
  box.append(action('+',()=>change(1),'','Добавить — '+name));
}
function renderMenu() {
  tabs.replaceChildren();
  tabs.hidden = false;
  tabs.parentNode.querySelectorAll('article').forEach(el=>el.remove());
  if (!data.menu.some(s=>s.id===active)) active=data.menu[0]?.id;
  for (const section of data.menu) {
    const tab = action(section.name,()=>{
      active=section.id;
      for(const button of tabs.children) button.setAttribute('aria-pressed',String(tab===button));
      for(const panel of tabs.parentNode.querySelectorAll('article')) panel.hidden=panel!==article;
    });
    tab.setAttribute('aria-pressed',String(active===section.id));
    tabs.append(tab);
    const article=node('article',null,'split'), list=node('div');
    article.hidden=active!==section.id;
    if(section.photo){
      const img=node('img',null,'photo'+(section.id==='s2'?' pastries':''));
      img.src=section.photo; img.alt=section.alt||section.name; img.loading='lazy';
      article.append(img);
    }
    list.append(node('h3',section.name));
    for (const item of section.items) {
      if(item.group) list.append(node('h4',item.group));
      const row=node('div',null,'item'), info=node('div',item.name,'info');
      if(item.photo) row.append(Object.assign(node('img',null,'thumb'),{src:item.photo,alt:''}));
      if(item.description) info.append(node('small',item.description));
      const tools=node('div',null,'tools');
      row.append(info,tools);
      if(!item.available) tools.append(node('span','Закончилось'));
      else if(!item.variants.length){
        tools.append(node('strong',item.priceRange));
        info.append(node('small','Объём и цену уточните у бариста'));
      } else {
        const refresh = () => {
          tools.replaceChildren();
          const v=item.variants.length===1 ? item.variants[0] : item.variants.find(x=>x.id===selected.get(item.id));
          if(!v) return;
          const box=node('div',null,'counter');
          tools.append(node('strong',money(v.price)),box);
          counter(box,keyOf(item,v));
        };
        if(item.variants.length>1){
          const pick=node('select');
          pick.setAttribute('aria-label','Вариант — '+item.name);
          pick.add(new Option('Выберите вариант',''));
          for(const v of item.variants) pick.add(new Option(v.label+' · '+money(v.price),v.id));
          pick.value=selected.get(item.id)||'';
          pick.onchange=()=>{selected.set(item.id,pick.value);refresh();};
          info.append(pick);
        } else if(item.variants[0].label) info.append(node('small',item.variants[0].label));
        refresh();
      }
      list.append(row);
    }
    article.append(list);
    tabs.parentNode.append(article);
  }
  const {photos,promo}=data.settings;
  document.querySelectorAll('.heroPic > .photo,.pictures img,#visit .photo').forEach((img,i)=>{
    if(img.getAttribute('src')!==photos[i]){img.removeAttribute('srcset');img.src=photos[i];}
  });
  byId('promo').hidden=!promo.on;
  byId('promo').replaceChildren(node('h3',promo.title),node('div',promo.text));
}
let requestId=0;
const demoNotice=byId('demoNotice');
byId('clearDemo').onclick=async event=>{
  const button=event.currentTarget;
  button.disabled=true;
  try {
    await clearDemoCatalog();
    if(!await loadCatalog()) demoNotice.querySelector('span').textContent='Меню не загрузилось. Обновите страницу.';
  } catch(error){ demoNotice.querySelector('span').textContent=error.message; }
  finally {button.disabled=false;}
};
async function loadCatalog(){
  const request=++requestId;
  try {
    const current=await catalog();
    if(request!==requestId) return false;
    if(!Array.isArray(current.menu)||!current.settings) throw Error();
    data=current;
    demoNotice.hidden=!current.fromDemo;
    variants.clear();
    for(const section of data.menu) for(const item of section.items) if(item.available){
      for(const v of item.variants) variants.set(keyOf(item,v),{name:[item.name,v.label].filter(Boolean).join(' · '),price:v.price});
    }
    let removed=false;
    for(const [key,n] of Object.entries(cart)) if(!variants.has(key)||!Number.isSafeInteger(n)||n<=0){
      delete cart[key]; removed=true;
    }
    if(!removed && !byId('notice').textContent.startsWith('Некоторые')) byId('notice').textContent='';
    if(removed) byId('notice').textContent='Некоторые позиции закончились или исчезли из меню. Мы убрали их из корзины.';
    if(!data.menu.length) byId('notice').textContent='Меню обновляется.';
    renderMenu();
    syncCart();
    return true;
  } catch {
    byId('notice').replaceChildren('Не удалось загрузить меню. Позвоните в Квафе ',document.querySelector('#visit a[href^="tel"]').cloneNode(true));
    return false;
  }
}
function page(name,title) {
  view=name;
  byId('heading').textContent=title;
  content.replaceChildren();
  drawer.scrollTop=0;
  byId('heading').focus({preventScroll:true});
}
function backToMenu(){
  drawer.close();
  location.hash='menu';
  tabs.querySelector('[aria-pressed=true]')?.focus();
}
function pair(label,value,cls='row'){
  const el=node('div',null,cls);
  el.append(node('span',label),node('strong',value));
  return el;
}
function showCart(){
  page('cart','Корзина');
  if(byId('notice').textContent) content.append(node('p',byId('notice').textContent));
  if(!lines().length){
    content.append(node('p','Без пончика кофе грустит. Что добавим?'),action('В меню',backToMenu,'btn'));
    return;
  }
  for(const l of lines()){
    const item=node('div',null,'cartline'), box=node('div',null,'counter');
    counter(box,l.key);
    const row=node('div',null,'row');
    row.append(box,action('Удалить',()=>{delete cart[l.key];syncCart();showCart();},'plain','Удалить — '+l.name));
    item.append(pair(l.name,money(l.price*l.count)),row);
    content.append(item);
  }
  content.append(pair('Товары',money(subtotal()),'row total'));
  const s=data.settings;
  if(s.delivery||s.pickup) content.append(action('Оформить',checkout,'btn wide'));
  else content.append(node('p','Приём заказов отключён.'));
}
basket.onclick=async()=>{
  returnTo=basket;
  if(!await loadCatalog()){byId('notice').scrollIntoView();return;}
  drawer.showModal();
  showCart();
};
byId('closeCart').onclick=()=>drawer.close();
drawer.onclose=()=>{
  content.replaceChildren();
  (returnTo.hidden ? tabs.querySelector('[aria-pressed=true]') : returnTo)?.focus({preventScroll:true});
};
loadCatalog();
window.addEventListener('focus',()=>{if(!drawer.open) loadCatalog();});

function checkout(){
  page('checkout','Оформление');
  const s=data.settings;
  let pickup=!s.delivery;
  const form=node('form'), fields={}, errors={};
  form.autocomplete='off';
  form.noValidate=true;
  const mode=node('div',null,'switch');
  for(const [name,enabled,flag] of [['Доставка',s.delivery,false],['Самовывоз',s.pickup,true]]){
    if(enabled) mode.append(action(name,()=>{pickup=flag;update();}));
  }
  const terms=node('div',null,'terms'), address=node('div',null,'grid'), summary=node('div');
  const point=node('div','7-я Красноармейская ул., 3Б, вход со двора','terms');
  const map=document.querySelector('#visit .btn').cloneNode(true);
  map.className='map'; map.target='_blank'; map.rel='noopener noreferrer';
  point.append(map);
  function field(parent,id,title,type='text'){
    const label=node('label',title);
    const input=node(type==='textarea'||type==='select'?type:'input');
    if(input.tagName==='INPUT') input.type=type;
    input.id='order-'+id;
    input.maxLength=id==='comment'?600:120;
    const err=node('small','','error');
    err.id='error-'+id;
    input.setAttribute('aria-describedby',err.id);
    input.oninput=()=>{err.textContent='';input.removeAttribute('aria-invalid');};
    fields[id]=input; errors[id]=err;
    label.append(input,err); parent.append(label);
  }
  form.append(action('← К корзине',showCart,'plain'),mode,terms,point);
  field(form,'name','Имя');
  field(form,'phone','Телефон','tel');
  form.append(address);
  for(const [id,title] of Object.entries({street:'Улица',house:'Дом',flat:'Квартира',entrance:'Подъезд',floor:'Этаж',intercom:'Домофон'})) field(address,id,title);
  field(form,'time','Время по Москве','select');
  const setTimes=()=>fields.time.replaceChildren(...moscowSlots(s).map(t=>new Option(t,t)));
  setTimes();
  field(form,'comment','Комментарий','textarea');
  const send=node('button','Оформить демо-заказ','btn wide');
  form.append(node('p','Оплата при получении'),summary,send);
  content.append(form);
  function update(){
    const a=amounts(subtotal(),pickup,s);
    point.hidden=!pickup; address.hidden=pickup;
    for(const btn of mode.children) btn.setAttribute('aria-pressed',String((btn.textContent==='Самовывоз')===pickup));
    terms.replaceChildren();
    if(s.isExample) terms.append(node('b','Пример условий'));
    terms.append(node('div','Приём заказов '+s.start+'–'+s.end+' МСК'));
    if(!pickup) terms.append(node('div','Зона доставки: '+s.zone),node('div','От '+money(s.minimum)+' · доставка '+money(s.fee)+' · бесплатно от '+money(s.freeFrom)));
    summary.replaceChildren(pair('Товары',money(a.sum)),pair('Доставка',money(a.fee)),pair('Итого',money(a.total),'row total'));
    if(a.missing) summary.append(node('p','До минимальной суммы ещё '+money(a.missing),'error'));
    if(a.fee) summary.append(node('p','До бесплатной доставки ещё '+money(s.freeFrom-a.sum)));
    send.disabled=!!a.missing;
  }
  update();
  form.onsubmit=async event=>{
    event.preventDefault();
    let first;
    const values={};
    for(const id of Object.keys(fields)){
      if(pickup&&address.contains(fields[id])) continue;
      values[id]=fields[id].value.trim();
      errors[id].textContent='';
    }
    function invalid(id,message){
      first ||= fields[id];
      fields[id].setAttribute('aria-invalid','true');
      errors[id].textContent=message;
    }
    if(!values.name) invalid('name','Укажите имя');
    if(!/^(?:\+7|7|8)?\d{10}$/.test(values.phone.replace(/[\s()–-]/g,''))) invalid('phone','Укажите телефон, например +7 (999) 123-45-67');
    if(!pickup){
      if(!values.street) invalid('street','Укажите улицу');
      if(!values.house) invalid('house','Укажите дом');
    }
    if(!moscowSlots(s).includes(values.time)){setTimes();invalid('time','Это время уже прошло. Выберите другое.');}
    if(first){first.focus();return;}
    const prices=amounts(subtotal(),pickup,s);
    if(prices.missing) return;
    send.disabled=true;
    const order=await submitOrder({...values,...prices,pickup,items:lines()});
    cart={}; syncCart(); receipt(order);
  };
}
function receipt(order){
  page('receipt','Это демо: заказ никуда не отправлен');
  const items=()=>order.items.map(l=>pair(l.name+' × '+l.count,money(l.price*l.count)));
  const total=()=>pair('Итого',money(order.total),'row total');
  content.append(...items(),total(),node('h4','Так заказ увидит кофейня'));
  const chat=node('div',null,'chat');
  const clock=new Date().toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'});
  chat.append(node('b','Заказ №'+order.number+' · '+clock+' МСК'),
    node('div',(order.pickup?'Самовывоз':'Доставка')+' · '+order.time),
    node('div',order.name+' · '+order.phone));
  const parts=[order.street,order.house];
  for(const [key,label] of Object.entries({flat:'кв.',entrance:'подъезд',floor:'этаж',intercom:'домофон'})){
    if(order[key]) parts.push(label+' '+order[key]);
  }
  chat.append(node('div',order.pickup?'7-я Красноармейская ул., 3Б, вход со двора':parts.join(', ')),
    ...items(),pair('Доставка',money(order.fee)),total(),node('div','Оплата при получении'),node('div','Комментарий: '+(order.comment||'—')));
  const progress=node('div','Статус: новый'), buttons=node('div',null,'switch');
  progress.setAttribute('role','status');
  for(const status of ['Принят','Готов',order.pickup?'Выдан':'Отдан курьеру']){
    const button=action(status,()=>{
      progress.textContent='Статус: '+status;
      for(const b of buttons.children) b.setAttribute('aria-pressed',String(b===button));
    });
    buttons.append(button);
  }
  chat.append(progress,buttons);
  content.append(chat,action('Вернуться в меню',backToMenu,'btn wide'));
}


// Keep keyboard navigation inside the open sheet, including at the first Tab.
drawer.addEventListener('keydown',event=>{
  if(event.key!=='Tab') return;
  const controls=[...drawer.querySelectorAll('button:not(:disabled),input,select,textarea,a[href]')]
    .filter(el=>el.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey && [first,byId('heading')].includes(document.activeElement)){
    event.preventDefault();
    last.focus();
  } else if(!event.shiftKey && document.activeElement===last){
    event.preventDefault();
    first.focus();
  }
});


