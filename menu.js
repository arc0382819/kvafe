const tabs = document.querySelector('.tabs');
const panels = [...document.querySelectorAll('#menu article')];
function choose(index) {
  panels.forEach((panel, i) => {
    panel.hidden = i !== index;
    tabs.children[i].setAttribute('aria-pressed', String(i === index));
  });
}
panels.forEach((panel, i) => {
  const button = document.createElement('button');
  button.textContent = panel.querySelector('h3').textContent;
  button.onclick = () => choose(i);
  tabs.append(button);
});
choose(0);
tabs.hidden = false;

const frog = document.querySelector('.heroPic .frog');
const motionControl = document.querySelector('.motion-control');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionKey = 'kvafe.motion';
let motionEnabled = !reducedMotion.matches;
try {
  const saved = localStorage.getItem(motionKey);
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
    localStorage.setItem(motionKey, motionEnabled ? 'on' : 'off');
  } catch { /* Keep the choice for this page view. */ }
  syncMotion();
});
reducedMotion.addEventListener('change', () => {
  motionEnabled = !reducedMotion.matches;
  try { localStorage.removeItem(motionKey); } catch { /* Storage unavailable. */ }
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
