/* My Day's page: the time of day, the hour bar, the weather and the reminders.
   Everything here is extra: the page reads the same without it. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = () => window.Peary;

  // What time it is where you are.
  const hello = document.querySelector('.hello'), t = new Date(), hr = t.getHours();
  hello.textContent = `Good ${hr < 5 || hr >= 18 ? 'evening' : hr < 12 ? 'morning' : 'afternoon'}. It's ${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`;
  hello.hidden = false;

  // Things come in as you reach them.
  const seen = new IntersectionObserver(list => list.forEach(i => { if (i.isIntersecting) { i.target.classList.add('in'); seen.unobserve(i.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.hour, .reveal').forEach(s => { if (!s.closest('.hour') || s.matches('.hour')) seen.observe(s); });

  // The hour bar follows the page, and Peary follows the hour bar.
  const hours = [...document.querySelectorAll('.hour')], bar = document.querySelector('.day-bar');
  const tab = id => bar.querySelector(`[href="#${id}"]`);
  const middle = node => { const b = node.getBoundingClientRect(); return (b.left + b.right) / 2; };
  const told = new Set();
  let current = null, settle;
  function follow() {
    const line = innerHeight * 0.55;
    const at = hours.find(h => { const b = h.getBoundingClientRect(); return b.top <= line && b.bottom > line; }) || null;
    if (at === current) return;
    // Out of the weather, he puts the umbrella away.
    if (current && current.id === 'h7' && P()) P().wear('plain');
    current = at;
    bar.querySelectorAll('[aria-current]').forEach(a => a.removeAttribute('aria-current'));
    if (!at) return;
    tab(at.id).setAttribute('aria-current', 'true');
    clearTimeout(settle); settle = setTimeout(() => visit(at), 350);
  }
  function visit(at) {
    if (at !== current || !P() || P().isBusy) return;
    const stage = at.querySelector('[data-perch="stage"]');
    const talk = () => { if (at === current && !told.has(at)) { told.add(at); P().say(at.dataset.say, 3200); } };
    const b = stage && stage.getBoundingClientRect();
    if (b && b.top > 200 && b.top < innerHeight - 100) P().go(stage, () => middle(stage), talk);
    else P().home(() => middle(tab(at.id))), setTimeout(talk, still ? 0 : 900);
  }
  addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow);
  addEventListener('load', follow);

  // Weather.
  const sky = document.querySelector('.sky'), canvas = sky.querySelector('canvas'), ctx = canvas.getContext('2d');
  const words = { sunny: 'Sunny', hot: 'Hot', rain: 'Rain', cold: 'Cold', snow: 'Snow' };
  const lines = { sunny: 'Shades on!', hot: 'Phew, hat weather!', rain: 'Good thing I packed this!', cold: 'Bit chilly, bring a layer!', snow: 'Snow day!' };
  let falling = null, drops = [], visible = false, ticking = false, then = 0;
  function weather(kind) {
    sky.dataset.sky = kind; sky.querySelector('.sky-word').textContent = words[kind];
    document.querySelectorAll('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sky === kind));
    falling = kind === 'rain' || kind === 'snow' ? kind : null;
    drops = falling ? Array.from({ length: falling === 'rain' ? 90 : 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.5 + Math.random() * 0.5 })) : [];
    draw(0); start();
  }
  function draw(dt) {
    const w = sky.clientWidth, h = sky.clientHeight, s = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.round(w * s)) { canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); }
    ctx.setTransform(s, 0, 0, s, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(225,240,255,.75)'; ctx.fillStyle = '#fff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const d of drops) {
      d.y += dt * d.z * (falling === 'rain' ? 1.9 : 0.2); if (d.y > 1) { d.y = -0.05; d.x = Math.random(); }
      const px = d.x * w, py = d.y * h;
      ctx.beginPath();
      if (falling === 'rain') { ctx.moveTo(px, py); ctx.lineTo(px - 3, py + 15 * d.z); ctx.stroke(); }
      else { ctx.arc(px + Math.sin(d.y * 9 + d.z * 20) * 9, py, 3.6 * d.z, 0, 7); ctx.fill(); }
    }
  }
  function tick(time) {
    if (!falling || !visible || still) { ticking = false; return; }
    draw(Math.min(0.05, (time - then) / 1000)); then = time; requestAnimationFrame(tick);
  }
  function start() { if (!ticking && falling && visible && !still) { ticking = true; then = performance.now(); requestAnimationFrame(tick); } }
  new IntersectionObserver(([i]) => { visible = i.isIntersecting; start(); }).observe(sky);
  document.querySelector('.chips').addEventListener('click', ev => {
    const kind = ev.target.dataset.sky; if (!kind) return;
    weather(kind);
    if (!P()) return;
    const stage = sky.querySelector('[data-perch]');
    P().wear(kind);
    const there = () => P().say(lines[kind]);
    if (P().perch === stage || P().isBusy) there(); else P().go(stage, () => middle(stage), there);
  });

  // Reminders.
  const todo = document.querySelector('.todo');
  let all = 0;
  todo.addEventListener('change', ev => {
    clearTimeout(all);
    if (!ev.target.checked || !P()) return;
    const act = () => P().perform(ev.target.dataset.chore);
    if (P().perch === todo) act(); else P().go(todo, () => { const b = todo.getBoundingClientRect(); return b.left + b.width * 0.62; }, act);
    if (!todo.querySelector('input:not(:checked)')) all = setTimeout(() => P().dance(), still ? 200 : 6200);
  });

  // A dance.
  const ask = document.querySelector('[data-dance]');
  ask.hidden = false;
  ask.addEventListener('click', () => P() && P().dance());
})();
