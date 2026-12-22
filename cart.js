'use strict';
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function action(text, handler, cls, label) {
  const el = node('button', text, cls);
  el.type = 'button';
  el.onclick = handler;
  if (label) el.setAttribute('aria-label', label);
  return el;
}

// Only the owner's demo catalog lives in IndexedDB.
function demoStore(value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('kvafe-catalog', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('demo');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('demo', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('demo');
      const request = value === undefined ? store.get('catalog') :
        value === null ? store.delete('catalog') : store.put(value, 'catalog');
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
async function clearDemoCatalog(){
  try { await demoStore(null); }
  catch { throw Error('Не удалось удалить демо-правки. Проверьте доступ к хранилищу браузера и повторите сброс.'); }
}
async function catalog(prefix = '') {
  const demo = await demoStore().catch(() => null);
  if (demo) return {...demo, fromDemo:true};
  const [menu, settings] = await Promise.all(['menu','settings'].map(async name => {
    const response = await fetch(prefix + name + '.json', {cache:'no-store'});
    if (!response.ok) throw Error('Не удалось загрузить ' + name + '.json');
    return response.json();
  }));
  return {menu, settings};
}
async function submitOrder(order) {
  return { ...order, number: Math.floor(1000 + Math.random()*9000) };
}

function moscowSlots(settings, now = new Date()) {
  const clock = new Intl.DateTimeFormat('ru-RU', {
    timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).format(now);
  const minutes = value => Number(value.slice(0,2))*60 + Number(value.slice(3));
  const start = minutes(settings.start), end = minutes(settings.end), current = minutes(clock);
  const slots = [];
  if (current >= start && current < end) slots.push('Как можно скорее');
  const tomorrow = current >= end;
  const first = tomorrow || current < start ? start : start + 15*(Math.floor((current-start)/15)+1);
  for (let t=first; t<=end; t+=15) {
    slots.push((tomorrow ? 'Завтра, ' : 'Сегодня, ') +
      String(Math.floor(t/60)).padStart(2,'0') + ':' + String(t%60).padStart(2,'0'));
  }
  return slots;
}
function amounts(sum, pickup, settings) {
  const fee = pickup || sum >= settings.freeFrom ? 0 : settings.fee;
  return {sum, fee, total:sum+fee, missing:pickup ? 0 : Math.max(0, settings.minimum-sum)};
}

