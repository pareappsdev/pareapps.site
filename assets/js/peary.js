/* Peary, the pear from My Day, loose on the page.
 *
 * He stands on "perches": any element with data-perch, plus the floor of the
 * window. data-perch="home" marks the one he goes back to (the hour bar).
 * data-inset keeps him off an element's rounded corners.
 *
 * Pages can use window.Peary: say, go, wear, perform, dance, home.
 */
(() => {
  const ART = window.PEARY_ART;
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const HIDDEN = 'peary-hidden';
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stored = { get() { try { return localStorage.getItem(HIDDEN) === '1'; } catch { return false; } },
                   set(v) { try { v ? localStorage.setItem(HIDDEN, '1') : localStorage.removeItem(HIDDEN); } catch {} } };

  // ── What he is made of ───────────────────────────────────────────────────
  const el = document.createElement('div');
  el.className = 'peary';
  el.innerHTML = `
    <div class="peary-body"><svg viewBox="-70 -90 140 96" aria-hidden="true" focusable="false"></svg></div>
    <button class="peary-hit" type="button" aria-label="Peary the pear. Say hello."></button>`;
  const bubble = document.createElement('div');
  bubble.className = 'peary-bubble';
  bubble.setAttribute('role', 'status');
  const floor = document.createElement('div');
  floor.className = 'peary-floor';
  const body = el.querySelector('.peary-body'), svg = el.querySelector('svg'), hit = el.querySelector('.peary-hit');

  let size = 1.5;                       // pixels for each unit of the drawing
  let x = 0, y = -120, vx = 0, vy = 0;  // where his feet are, in the window
  let on = floor, mode = 'fall', along = 0;
  let plan = null, hop = null, busy = 0, side = 1;
  let outfit = 'plain', pointer = null, scrolledAt = 0, scrollWay = 0;
  let eyes = [], gaze = { x: 0, y: 0 }, quiet, last = 0, nextIdle = 0, nextBlink = 0, spoke = 0;
  const now = () => performance.now();
  const height = () => 62 * size;

  function draw() {
    svg.innerHTML = ART.outfits[outfit];
    eyes = [...svg.querySelectorAll('.pupil')];
  }

  function measure() {
    size = innerWidth < 700 ? 1.2 : 1.55;
    el.style.setProperty('--u', size + 'px');
  }

  // ── Where he can stand ───────────────────────────────────────────────────
  function edge(perch) {
    const box = perch.getBoundingClientRect();
    if (perch === floor) return { l: 24 * size, r: innerWidth - 24 * size, y: box.top };
    const inset = +(perch.dataset.inset || 14);
    const l = Math.max(box.left + inset, 20 * size), r = Math.min(box.right - inset, innerWidth - 20 * size);
    return { l, r: Math.max(l, r), y: box.top };
  }
  const perches = () => [...document.querySelectorAll('[data-perch]')];
  const homePerch = () => {
    const bar = document.querySelector('[data-perch="home"]');
    return bar && bar.offsetParent !== null || bar && getComputedStyle(bar).position === 'fixed' ? bar : floor;
  };
  function inView(perch) {
    if (perch === floor || perch === homePerch()) return true;
    const e = edge(perch);
    return e.r - e.l > 20 && e.y > 64 + height() * 0.8 && e.y < innerHeight - 90;
  }

  // ── Moving ───────────────────────────────────────────────────────────────
  const gait = name => { for (const c of ['walk', 'run', 'air', 'held']) el.classList.toggle(c, c === name); };
  const anim = (node, frames, ms, more) => still.matches || !node ? null : node.animate(frames, { duration: ms, easing: 'ease-in-out', ...more });

  /** To `where` (pixels across, or a function giving them) on `perch`. */
  function go(perch, where, then) {
    if (mode === 'held') return;
    plan = { perch, at: typeof where === 'function' ? where : () => where, then };
    if (still.matches) {
      on = perch; const e = edge(perch);
      x = clamp(plan.at(), e.l, e.r); along = x - e.l; mode = 'stand';
      const done = plan.then; plan = null; done && done();
    }
  }
  const home = where => go(homePerch(), where ?? (() => { const e = edge(homePerch()); return (e.l + e.r) / 2; }));

  function arrive() {
    const then = plan && plan.then;
    plan = null; mode = 'stand'; gait('');
    anim(svg.querySelector('.leaf'), { transform: ['rotate(0)', 'rotate(14deg)', 'rotate(-10deg)', 'rotate(5deg)', 'rotate(0)'] }, 800);
    nextIdle = now() + 2500 + Math.random() * 3500;
    then && then();
  }

  function takeOff(target) {
    mode = 'crouch'; gait('');
    anim(body, { transform: ['scale(1,1)', 'scale(1.1,.8)', 'scale(.94,1.1)'] }, 260);
    setTimeout(() => {
      if (mode !== 'crouch') return;
      if (!plan) { mode = 'stand'; return; }
      const e = edge(target), tx = clamp(plan.at(), e.l, e.r);
      hop = { from: { x, y }, t: 0, at: plan.at, for: clamp(0.5 + Math.hypot(tx - x, e.y - y) / 1500, 0.55, 1.05), target };
      mode = 'hop'; gait('air');
    }, 170);
  }

  function land(perch, hard) {
    on = perch; const e = edge(perch);
    x = clamp(x, e.l, e.r); along = x - e.l; y = e.y; mode = 'stand'; gait('');
    anim(body, { transform: hard ? ['scale(1.25,.6)', 'scale(.9,1.14)', 'scale(1.05,.95)', 'scale(1,1)'] : ['scale(1.14,.8)', 'scale(.95,1.07)', 'scale(1,1)'] }, hard ? 560 : 400);
    // What he lands on feels it.
    if (perch !== floor) anim(perch, { translate: ['0 0', `0 ${hard ? 9 : 5}px`, '0 -2px', '0 0'] }, 420);
    nextIdle = now() + 2500 + Math.random() * 3000;
  }

  function step(dt) {
    if (mode === 'held') return;
    if (mode === 'fall') {
      const before = y;
      vy += 2600 * dt; x += vx * dt; y += vy * dt;
      const wall = 20 * size;
      if (x < wall || x > innerWidth - wall) { x = clamp(x, wall, innerWidth - wall); vx *= -0.55; }
      if (vy <= 0) return;
      const spots = [...perches().filter(inView), floor].map(p => [p, edge(p)])
        .filter(([, e]) => before <= e.y + 2 && y >= e.y && x >= e.l - 12 && x <= e.r + 12).sort((a, b) => a[1].y - b[1].y);
      if (spots.length) { const hard = vy > 1300; const told = vx || hard; vx = 0; vy = 0; land(spots[0][0], hard); fell && fell(told); }
      return;
    }
    if (mode === 'hop') {
      hop.t = Math.min(1, hop.t + dt / hop.for);
      const e = edge(hop.target), tx = clamp(hop.at(), e.l, e.r), t = hop.t;
      const rise = Math.max(54, 40 + Math.max(0, hop.from.y - e.y) * 0.16);
      x = hop.from.x + (tx - hop.from.x) * t;
      y = hop.from.y + (e.y - hop.from.y) * t - rise * 4 * t * (1 - t);
      if (t === 1) { land(hop.target); hop = null; }
      return;
    }
    const e = edge(on);
    y = e.y; x = clamp(e.l + along, e.l, e.r);
    if (mode === 'crouch') return;
    // Scrolled away from under him.
    if (!inView(on) && !plan && !busy) { home(); }
    if (!plan || busy) { if (mode === 'walk') { mode = 'stand'; gait(''); } return; }
    let goal = plan.at();
    if (on !== plan.perch) {
      const t = edge(plan.perch), near = clamp(goal, t.l, t.r);
      goal = clamp(near, e.l, e.r);
      if (Math.abs(goal - x) < 6 || Math.abs(near - x) < 300 || !inView(on)) { if (inView(plan.perch)) takeOff(plan.perch); else plan = null; return; }
    }
    goal = clamp(goal, e.l, e.r);
    const far = goal - x;
    if (Math.abs(far) < 2.5) { if (on === plan.perch) arrive(); return; }
    const way = Math.sign(far), fast = Math.abs(far) > 240 || (mode === 'walk' && el.classList.contains('run') && Math.abs(far) > 30);
    mode = 'walk'; gait(fast ? 'run' : 'walk'); el.classList.toggle('run', fast); el.classList.add('walk');
    el.style.setProperty('--way', way);
    x += way * Math.min(Math.abs(far), (fast ? 300 : 105) * dt * (size / 1.55)); along = x - e.l;
  }
  let fell = null;

  // ── Looking ──────────────────────────────────────────────────────────────
  function look(dt, time) {
    let tx = 0, ty = 0;
    const face = { x, y: y - 29 * size };
    if (mode === 'walk') tx = +el.style.getPropertyValue('--way') || 0;
    else if (busy) { tx = -side; ty = 0.3; }
    else if (time - scrolledAt < 700) { const dx = innerWidth / 2 - face.x, dy = innerHeight / 2 - face.y, d = Math.hypot(dx, dy) || 1; tx = dx / d; ty = dy / d; }
    else if (pointer && time - pointer.at < 6000) { const dx = pointer.x - face.x, dy = pointer.y - face.y, d = Math.max(60, Math.hypot(dx, dy)); tx = dx / d; ty = dy / d; }
    const k = Math.min(1, dt * 9);
    gaze.x += (tx - gaze.x) * k; gaze.y += (ty - gaze.y) * k;
    const at = `translate(${(gaze.x * 1.6).toFixed(2)}px,${(gaze.y * 2.5).toFixed(2)}px)`;
    for (const p of eyes) p.style.transform = at;
    if (time > nextBlink) {
      nextBlink = time + 1800 + Math.random() * 3600;
      svg.querySelectorAll('.eye').forEach(eye => anim(eye, { transform: ['scaleY(1)', 'scaleY(.08)', 'scaleY(1)'] }, 170));
    }
  }

  // ── Talking ──────────────────────────────────────────────────────────────
  function say(line, ms = 2600) {
    bubble.textContent = line; bubble.classList.add('on');
    spoke = now();
    clearTimeout(quiet); quiet = setTimeout(() => bubble.classList.remove('on'), ms);
    place();
  }
  function place() {
    if (!bubble.classList.contains('on')) return;
    // Nothing said from off the top of the window.
    if (y < 60 && mode !== 'held') { bubble.style.transform = 'translate(0,-200px)'; return; }
    const w = bubble.offsetWidth, h = bubble.offsetHeight, head = y - (outfit === 'rain' ? 88 : 64) * size;
    const left = clamp(x - w / 2, 10, innerWidth - w - 10);
    bubble.style.transform = `translate(${left}px,${Math.max(66, head - h - 8)}px)`;
    bubble.style.setProperty('--tip', clamp(x - left, 18, w - 18) + 'px');
  }

  // ── Things he does ───────────────────────────────────────────────────────
  const jig = () => anim(body, { transform: ['translateY(0)', `translateY(${-16 * size}px) scale(.96,1.05)`, 'translateY(0) scale(1.1,.85)', 'translateY(0)'] }, 520);
  const wiggle = () => anim(body, { transform: ['rotate(0)', 'rotate(-10deg)', 'rotate(10deg)', 'rotate(-7deg)', 'rotate(0)'] }, 700);
  const twirl = () => anim(body, { transform: ['translateY(0) scaleX(1)', `translateY(${-20 * size}px) scaleX(-1)`, `translateY(${-20 * size}px) scaleX(1)`, 'translateY(0) scaleX(1)'] }, 720);

  const LINES = ['Hi, I\'m Peary!', 'Having a good day?', 'That tickles!', 'Pick me up and throw me!', 'Looking good today!', 'You got this!'];
  let said = 0;
  function tap() {
    if (busy) return;
    pick([jig, wiggle, twirl])();
    say(LINES[said++ % LINES.length]);
  }

  function wear(name) {
    if (!ART.outfits[name] || name === outfit) return;
    outfit = name;
    const kit = svg.querySelector('.props'); draw(); if (kit) svg.querySelector('.rig').append(kit);
    twirl();
  }

  const CHORES = {
    plants: { ms: 3600, lines: ['Drink up!', 'Grow, grow, grow!', 'Happy plants!'] },
    dog: { ms: 3400, lines: ['Good dog!', 'Who\'s a good dog?', 'What a walk!'] },
    exercise: { ms: 3200, lines: ['So strong!', 'Feel the burn!', 'One more! Kidding.'] },
    reading: { ms: 3000, lines: ['Good read!', 'Big brain!', 'The end!'] },
    call: { ms: 3000, lines: ['Good chat!', 'Bye now!', 'Talk soon!'] },
  };
  let finish = null;
  function endChore() {
    clearTimeout(finish); busy = 0;
    svg.querySelector('.props')?.remove();
    for (const c of Object.keys(CHORES)) el.classList.remove('do-' + c);
  }
  function perform(name) {
    const chore = CHORES[name]; if (!chore) return;
    // Mid-jump, he lands first.
    if (mode !== 'stand' && mode !== 'walk') { setTimeout(() => perform(name), 250); return; }
    endChore(); plan = null; mode = 'stand'; gait('');
    bubble.classList.remove('on');
    side = x > 74 * size ? 1 : -1; busy = 1;
    el.style.setProperty('--side', side);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'props'); g.setAttribute('transform', `scale(${side} 1)`);
    g.innerHTML = ART.props[name];
    svg.querySelector('.rig').append(g);
    el.classList.add('do-' + name);
    finish = setTimeout(() => { endChore(); jig(); say(pick(chore.lines)); nextIdle = now() + 4000; }, chore.ms);
  }

  function confetti() {
    if (still.matches) return;
    const colors = ['#C5D65B', '#6FAE4A', '#41692B', '#D9604A', '#FFCC00'];
    for (let i = 0; i < 46; i++) {
      const bit = document.createElement('i');
      bit.className = 'peary-bit'; bit.style.background = colors[i % 5];
      if (i % 2) bit.style.borderRadius = '0 90% 0 90%';
      document.body.append(bit);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2, v = 170 + Math.random() * 240, px = x, py = y - 30 * size, r = Math.random() * 900 - 450;
      const frames = [0, 0.25, 0.5, 0.75, 1].map(t => ({
        transform: `translate(${px + Math.cos(a) * v * t * 1.3}px,${py + Math.sin(a) * v * t * 1.6 + 520 * t * t}px) rotate(${r * t}deg)`, opacity: t < 0.75 ? 1 : (1 - t) * 4 }));
      bit.animate(frames, { duration: 1700 + Math.random() * 700 }).onfinish = () => bit.remove();
    }
  }
  function dance() {
    if (busy || mode !== 'stand') return;
    busy = 1; confetti(); say('Woohoo!');
    const s = size, hopTo = (dx, r) => `translate(${dx * s}px,${-9 * s}px) rotate(${r}deg)`, dip = dx => `translate(${dx * s}px,0) scale(1.1,.86)`;
    anim(body, { transform: ['none', hopTo(-10, -12), dip(-18), hopTo(-8, 10), dip(0), hopTo(10, 12), dip(18), hopTo(8, -10), dip(0),
      `translateY(${-26 * s}px) scaleX(-1)`, `translateY(${-26 * s}px) scaleX(1)`, 'scale(1.2,.7)', 'none'] }, 3000);
    setTimeout(() => { busy = 0; }, still.matches ? 0 : 3000);
  }

  // Left to himself.
  function idle(time) {
    if (time < nextIdle || plan || busy || mode !== 'stand' || still.matches) return;
    nextIdle = time + 4500 + Math.random() * 5000;
    const e = edge(on), dice = Math.random(), base = homePerch();
    if (on === floor && base !== floor) return home();
    const spots = perches().filter(p => p !== on && p !== base && p.dataset.perch !== 'stage' && inView(p));
    if (on !== base && dice < 0.4) return home();
    if (dice < 0.3 && spots.length) { const p = pick(spots), share = Math.random(); return go(p, () => { const t = edge(p); return t.l + (t.r - t.l) * share; }); }
    if (dice < 0.75) { const to = clamp(x + (Math.random() - 0.5) * 340, e.l, e.r); return go(on, () => to); }
    pick([jig, wiggle])();
  }

  // ── Hands on ─────────────────────────────────────────────────────────────
  let grab = null;
  hit.addEventListener('pointerdown', ev => {
    if (ev.button) return;
    hit.setPointerCapture(ev.pointerId);
    grab = { x0: ev.clientX, y0: ev.clientY, dx: x - ev.clientX, dy: y - ev.clientY, moved: false, trail: [] };
  });
  hit.addEventListener('pointermove', ev => {
    if (!grab) return;
    if (!grab.moved && Math.hypot(ev.clientX - grab.x0, ev.clientY - grab.y0) < 6) return;
    if (!grab.moved) { grab.moved = true; endChore(); plan = null; hop = null; mode = 'held'; gait('held'); say(pick(['Whoa!', 'Up I go!', 'Hey!']), 1200); }
    x = ev.clientX + grab.dx; y = ev.clientY + grab.dy;
    grab.trail.push({ x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
    grab.trail = grab.trail.filter(p => ev.timeStamp - p.t < 90);
  });
  const drop = ev => {
    const g = grab; grab = null;
    if (!g) return;
    if (!g.moved) { if (ev.type === 'pointerup') tap(); return; }
    const a = g.trail[0], b = g.trail[g.trail.length - 1], dt = a && b ? Math.max(0.016, (b.t - a.t) / 1000) : 1;
    vx = a && b ? clamp((b.x - a.x) / dt, -1600, 1600) : 0; vy = a && b ? clamp((b.y - a.y) / dt, -1800, 1200) : 0;
    mode = 'fall'; gait('air');
    if (Math.hypot(vx, vy) > 500) say(pick(['Wheee!', 'Woohoo!', 'I can fly!']), 1400);
    fell = hard => { fell = null; if (hard) say(pick(['Again!', 'Oof!', 'Stuck the landing!']), 1600); nextIdle = now() + 1600; };
  };
  hit.addEventListener('pointerup', drop);
  hit.addEventListener('pointercancel', drop);
  hit.addEventListener('click', ev => { if (ev.detail === 0) tap(); });   // from the keyboard

  addEventListener('pointermove', ev => { pointer = { x: ev.clientX, y: ev.clientY, at: now() }; }, { passive: true });
  addEventListener('scroll', () => { scrolledAt = now(); }, { passive: true });
  addEventListener('resize', measure);

  // ── Running ──────────────────────────────────────────────────────────────
  let running = false;
  function frame(time) {
    if (!running) return;
    const dt = Math.min(0.06, (time - last) / 1000 || 0); last = time;
    step(dt); look(dt, time); idle(time);
    el.classList.toggle('daytime', on.dataset.perch === 'stage' && mode !== 'held' && mode !== 'fall');
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    place();
    requestAnimationFrame(frame);
  }
  function run(yes) {
    if (yes === running) return;
    running = yes; if (yes) { last = now(); requestAnimationFrame(frame); }
  }
  function show(yes) {
    root.classList.toggle('no-peary', !yes); run(yes && !document.hidden);
    document.querySelectorAll('[data-peary-toggle]').forEach(b => { b.hidden = false; b.textContent = yes ? 'Hide Peary' : 'Bring Peary back'; });
  }
  document.addEventListener('visibilitychange', () => run(!document.hidden && !stored.get()));
  document.addEventListener('click', ev => {
    if (!ev.target.closest('[data-peary-toggle]')) return;
    const hide = !stored.get(); stored.set(hide); show(!hide);
  });

  measure(); draw();
  document.body.append(floor, el, bubble);
  // He drops in, on to whatever is there.
  const first = perches().find(p => p.dataset.perch !== 'home' && inView(p));
  const e = edge(first || homePerch());
  x = (e.l + e.r) / 2;
  if (still.matches) { on = first || homePerch(); along = x - e.l; mode = 'stand'; } else gait('air');
  fell = () => { fell = null; say('Hi, I\'m Peary!', 3200); };
  nextBlink = now() + 2000;
  show(!stored.get());

  window.Peary = { say, go, home, wear, perform, dance, jig,
    get isBusy() { return !!busy || mode === 'held' || mode === 'fall'; },
    get perch() { return on; } };
})();
