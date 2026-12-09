(() => {
const C = CONFIG, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(pointer:fine)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

/* ---------- config binding ---------- */
for (const k in C.theme) document.documentElement.style.setProperty('--' + k, C.theme[k]);
document.title = C.siteTitle;
$$('[data-t]').forEach(e => e.textContent = C.text[e.dataset.t]);
$$('[data-name]').forEach(e => e.textContent = C[e.dataset.name]);
$('#hero').innerHTML = [...C.text.welcomeTitle].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');

/* ---------- particle engine (hearts, sparkles, petals, confetti) ---------- */
const cv = $('#fx'), cx = cv.getContext('2d'), P = [];
let W, H, D, mult = 1, ac = 0, raf, last = 0, tm = 0, first = true;
const COL = ['#ff8fb8', '#ffc8dd', '#cdb4db', '#a78bfa', '#ffd6a5', '#bde0fe', '#ffffff'];
function size() { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; cx.setTransform(D, 0, 0, D, 0, 0); }
function amb(t) {
  const p = { t, c: pick(COL), s: rnd(12, 26), r: rnd(0, 6.28), vr: rnd(-1, 1), a: rnd(.35, .8), ph: rnd(0, 6), amb: 1, x: rnd(0, W) };
  if (t === 'h') { p.y = first ? rnd(0, H) : H + 30; p.vx = 0; p.vy = rnd(-60, -25); }
  else if (t === 'p') { p.y = first ? rnd(0, H) : -20; p.vx = rnd(10, 35); p.vy = rnd(25, 55); p.s = rnd(7, 13); }
  else { p.y = rnd(0, H); p.vx = p.vy = 0; p.s = rnd(8, 18); p.life = rnd(2, 5); p.age = 0; }
  return p;
}
function burst(x, y, t, n, sp = 340) {
  n = Math.min(n, 400 - P.length);
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.3, 1) * sp;
    P.push({ t, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .4, g: t === 'c' ? 420 : 120, s: t === 'c' ? rnd(6, 11) : rnd(14, 30), c: pick(COL), r: rnd(0, 6.28), vr: rnd(-8, 8), a: 1, life: rnd(1.4, 2.8), age: 0 }); }
}
function loop(ts) {
  const dt = Math.min((ts - last) / 1000 || 0, .05); last = ts; tm += dt;
  cx.clearRect(0, 0, W, H);
  const N = Math.round((W < 700 ? 20 : 38) * mult * (reduce ? .4 : 1));
  while (ac < N) { P.push(amb(pick(['h', 'h', 'p', 's', 's']))); ac++; }
  first = false;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; let a = p.a;
    if (p.life !== undefined) { p.age += dt; if (p.age > p.life) { P.splice(i, 1); if (p.amb) ac--; continue; } a = p.amb ? p.a * Math.sin(Math.PI * p.age / p.life) : 1 - p.age / p.life; }
    if (p.g) { p.vy += p.g * dt; p.vx *= .99; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    if (p.amb && p.t !== 's') { p.x += Math.sin(tm * 1.5 + p.ph) * 20 * dt; if (p.y < -40 || p.y > H + 40) { P.splice(i, 1); ac--; continue; } }
    cx.globalAlpha = Math.max(0, a); cx.fillStyle = p.c;
    if (p.t === 'c') { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
    else if (p.t === 'p') { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.beginPath(); cx.ellipse(0, 0, p.s, p.s / 2, 0, 0, 6.28); cx.fill(); cx.restore(); }
    else { cx.font = p.s + 'px serif'; cx.textAlign = 'center'; cx.fillText(p.t === 'h' ? '♥' : '✦', p.x, p.y); }
  }
  raf = requestAnimationFrame(loop);
}
addEventListener('resize', size); size(); raf = requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } });
let lastSp = 0;
if (fine && !reduce) addEventListener('pointermove', e => {
  const n = performance.now(); if (n - lastSp < 60 || P.length > 300) return; lastSp = n;
  P.push({ t: 's', x: e.clientX, y: e.clientY, vx: rnd(-20, 20), vy: rnd(10, 40), s: rnd(8, 16), c: pick(COL), r: 0, vr: 0, a: 1, life: .8, age: 0 });
});
function chime() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), t = a.currentTime;
    [784, 988, 1319].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .12); g.gain.linearRampToValueAtTime(.12, t + i * .12 + .03); g.gain.exponentialRampToValueAtTime(.001, t + i * .12 + .7); o.connect(g).connect(a.destination); o.start(t + i * .12); o.stop(t + i * .12 + .8); });
    setTimeout(() => a.close(), 1500); } catch (e) {}
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- stages ---------- */
const stages = $$('.stage'); let cur = 0;
function go(n) {
  if (n === cur || n < 0 || n > 3) return;
  const dir = n > cur ? 1 : -1, from = stages[cur], to = stages[n];
  from.style.setProperty('--d', dir); from.classList.remove('active');
  to.style.setProperty('--d', -dir); void to.offsetWidth; to.classList.add('active'); to.scrollTop = 0;
  cur = n; $('#prog').textContent = '0' + (n + 1) + '/04'; $('#barfill').style.width = (n + 1) * 25 + '%'; $('#back').hidden = n === 0;
  if (n === 1) revealPhotos();
  if (n === 3) askSequence();
}
$('#back').onclick = () => go(cur - 1);
$('#next2').onclick = () => go(2); $('#next3').onclick = () => go(3);
function startSurprise() {
  chime(); burst(W / 2, H / 2, 'h', 30); tryMusic();
  $('#s1').classList.add('opening'); setTimeout(() => { go(1); $('#s1').classList.remove('opening'); }, reduce ? 50 : 900);
}
$('#open').onclick = startSurprise; $('#scrollHint').onclick = startSurprise;

/* ---------- gallery + lightbox ---------- */
const stickers = ['🌸', '💌', '✨', '🧸', '🎀'], grid = $('#grid');
C.gallery.forEach((g, i) => {
  const f = document.createElement('figure'); f.className = 'pol'; f.tabIndex = 0;
  f.style.cssText = `--i:${i};--r:${(i % 2 ? 1 : -1) * (1 + (i % 3) * 1.3)}deg`;
  f.innerHTML = `<span class="tape"></span><div class="ph"><img src="${esc(g.image)}" alt="${esc(g.caption)}" loading="lazy"></div><figcaption>${esc(g.caption)}</figcaption><span class="stk" aria-hidden="true">${stickers[i % 5]}</span>`;
  $('img', f).onerror = e => { e.target.remove(); $('.ph', f).textContent = '🌸'; f.dataset.broken = 1; };
  f.onclick = () => openLb(i); f.onkeydown = e => { if (e.key === 'Enter') openLb(i); };
  if (fine && !reduce) {
    f.onpointermove = e => { const r = f.getBoundingClientRect(); f.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg'); f.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 14 + 'deg'); };
    f.onpointerleave = () => { f.style.setProperty('--rx', '0deg'); f.style.setProperty('--ry', '0deg'); };
  }
  grid.appendChild(f);
});
function revealPhotos() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in2'); io.unobserve(e.target); } }), { root: $('#s2'), threshold: .1 });
  $$('.pol').forEach(p => io.observe(p));
}
const lb = $('#lb'); let li = 0;
function showLb() { const g = C.gallery[li], im = $('img', lb); im.style.display = ''; im.src = g.image; im.onerror = () => im.style.display = 'none'; $('figcaption', lb).textContent = g.caption; }
function openLb(i) { li = i; showLb(); lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); }
function closeLb() { lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); }
$('.x', lb).onclick = closeLb; lb.onclick = e => { if (e.target === lb) closeLb(); };
$('.pv', lb).onclick = () => { li = (li + C.gallery.length - 1) % C.gallery.length; showLb(); };
$('.nx', lb).onclick = () => { li = (li + 1) % C.gallery.length; showLb(); };
addEventListener('keydown', e => { if (e.key === 'Escape') closeLb(); if (lb.classList.contains('on')) { if (e.key === 'ArrowLeft') $('.pv', lb).click(); if (e.key === 'ArrowRight') $('.nx', lb).click(); } });

/* ---------- love letter ---------- */
let typing = 0;
async function typeLetter() {
  const el = $('#typed'), L = $('#letter'), id = ++typing, t = `Dear ${C.herName},\n\n${C.loveLetter}\n\n— ${C.myName}`;
  el.textContent = ''; L.classList.add('typing'); $('#after').classList.remove('show');
  for (let i = 1; i <= t.length; i++) { if (id !== typing) return; el.textContent = t.slice(0, i); if (!reduce) await sleep(/[.,!?\n]/.test(t[i - 1]) ? 160 : 34); if (i % 40 === 0) burst(rnd(W * .2, W * .8), H, 'h', 2, 120); }
  L.classList.remove('typing'); $('#after').classList.add('show'); $('#s3').scrollTo({ top: 9999, behavior: 'smooth' });
}
async function runOpen() {
  const env = $('#env'); $('#openLetter').hidden = true; $('#letterIntro').classList.add('gone');
  env.classList.add('open'); chime(); burst(W / 2, H * .4, 'h', 14, 220); mult = 1.8;
  await sleep(reduce ? 100 : 1900); env.classList.add('gone'); await sleep(reduce ? 50 : 600); env.classList.add('gone'); env.hidden = true;
  $('#letter').classList.add('show'); typeLetter();
}
$('#openLetter').onclick = runOpen;
$('#replay').onclick = async () => {
  typing++; $('#letter').classList.remove('show'); $('#after').classList.remove('show'); const env = $('#env');
  env.hidden = false; env.classList.remove('open', 'gone'); $('#s3').scrollTo({ top: 0 }); await sleep(500); runOpen();
};

/* ---------- the question ---------- */
function askSequence() {
  const ids = ['q1', 'q2', 'q3', 'q4'], gaps = reduce ? [0, 0, 0, 0] : [300, 2400, 3800, 4800];
  ids.forEach((id, i) => { const e = $('#' + id); e.classList.remove('on'); setTimeout(() => e.classList.add('on'), gaps[i]); });
}
function notif(kind) {
  const f = C.sounds && C.sounds[kind];
  if (f) { new Audio(f).play().catch(() => {}); return; }
  // yes = nada naik yang ceria, no = dua nada turun yang lembut
  const seq = kind === 'yes' ? [[784, 0], [988, .1], [1175, .2], [1568, .3], [2093, .45]] : [[659, 0], [523, .3]];
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)(), t = a.currentTime;
    seq.forEach(([fr, d]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = fr;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(kind === 'yes' ? .2 : .13, t + d + .03); g.gain.exponentialRampToValueAtTime(.001, t + d + (kind === 'yes' ? .6 : .9));
      o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + 1); });
    setTimeout(() => a.close(), 2000);
  } catch (e) {}
}
function answer(kind) {
  notif(kind);
  report(kind);
  $('#ask').classList.add('gone'); const box = $('#' + kind + 'Box'); box.hidden = false; void box.offsetWidth; box.classList.add('show');
  $('#s4').scrollTo({ top: 0 });
  if (kind === 'yes') {
    document.body.classList.add('yes'); mult = 2.4;
    burst(W / 2, H / 2, 'c', 120, 520); burst(W / 2, H / 2, 'h', 30, 420);
    let n = 0; const iv = setInterval(() => { burst(rnd(0, W), rnd(0, H * .6), 'c', 30, 300); burst(rnd(0, W), rnd(H * .3, H), 'h', 8, 260); if (++n > (reduce ? 1 : 7)) clearInterval(iv); }, 450);
  } else { document.body.classList.add('calm'); mult = .6; }
}
$('#yes').onclick = () => answer('yes'); $('#no').onclick = () => answer('no');
$$('[data-reset]').forEach(b => b.onclick = () => {
  document.body.classList.remove('yes', 'calm'); mult = 1; ['yesBox', 'noBox'].forEach(i => { $('#' + i).hidden = true; $('#' + i).classList.remove('show'); }); $('#ask').classList.remove('gone');
});

/* ---------- notifikasi ke pemilik website (ntfy.sh) ---------- */
async function report(kind, extra) {
  const N = C.notify, st = $('#' + (kind === 'no' ? 'no' : 'yes') + 'Status'), base = N[kind === 'no' ? 'no' : 'yes'];
  st.textContent = '...';
  const body = { title: base.title, message: base.message + '\n' + new Date().toLocaleString('id-ID'), tags: base.tags, priority: base.priority };
  try {
    if (!N.topic || /GANTI/i.test(N.topic)) throw new Error('topic belum diatur');
    const r = await fetch(N.server || 'https://ntfy.sh', { method: 'POST', body: JSON.stringify({ topic: N.topic, ...body }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    st.textContent = C.text.sentOk.replace('terkirim', 'terkirim ke ' + C.myName);
  } catch (e) {
    console.warn('Notifikasi gagal:', e);
    st.innerHTML = esc(C.text.sentFail) + ' <button class="link" type="button">Coba lagi</button>';
    $('button', st).onclick = () => report(kind, extra);
  }
}

/* ---------- music ---------- */
const au = $('#bgm'), mp = $('#mp'); au.src = C.music; au.loop = true; au.volume = .5;
function tryMusic() { au.play().catch(() => {}); }
$('#play').onclick = () => { if (au.paused) au.play().catch(() => toast('Musik belum bisa diputar. Cek assets/music/background.mp3')); else au.pause(); };
au.onplay = () => { mp.classList.add('playing'); $('#play').textContent = '❚❚'; };
au.onpause = () => { mp.classList.remove('playing'); $('#play').textContent = '▶'; };
$('#viz').onclick = () => mp.classList.toggle('vol');
// Start music on the very first touch/click/key anywhere (browsers block true autoplay)
['pointerdown','keydown'].forEach(ev => addEventListener(ev, tryMusic, { once: true }));
$('#vol').oninput = e => au.volume = e.target.value;

/* ---------- buttons: ripple + magnetic ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('.btn'); if (!b) return; const r = b.getBoundingClientRect(), s = document.createElement('span');
  s.className = 'rip'; s.style.cssText = `left:${e.clientX - r.left - 110}px;top:${e.clientY - r.top - 110}px`; b.appendChild(s); setTimeout(() => s.remove(), 700);
});
if (fine && !reduce) {
  document.addEventListener('pointermove', e => { const b = e.target.closest && e.target.closest('.btn'); if (!b) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; });
  document.addEventListener('pointerout', e => { const b = e.target.closest && e.target.closest('.btn'); if (b) b.style.transform = ''; });
}
})();
