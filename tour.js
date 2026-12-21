/* 360° virtual tour: photo-real panoramas rendered in Cycles. Plan units are feet: x across, z down the plan. */
{
const N = [
  {id: 'entry', name: 'Entry from the lift lobby', x: 12.8, z: 49.2, look: [6, 52], to: ['reception', 'waiting', 'breakout', 'halldoor']},
  {id: 'reception', name: 'Reception', x: 7.5, z: 47.8, look: [7.5, 56], to: ['entry', 'cabin', 'breakout', 'waiting']},
  {id: 'cabin', name: 'Counselling cabin', x: 1.6, z: 50.6, look: [-3, 54], to: ['reception', 'breakout']},
  {id: 'breakout', name: 'Break-out and tea point', x: 3.2, z: 40.2, look: [-3, 40], to: ['reception', 'cabin', 'waiting', 'halldoor', 'corridor']},
  {id: 'waiting', name: 'Waiting area', x: 9.3, z: 39.8, look: [14, 40], to: ['entry', 'reception', 'breakout', 'halldoor']},
  {id: 'halldoor', name: 'Classroom entrance', x: 6.9, z: 29.4, look: [14, 15], to: ['waiting', 'breakout', 'front', 'leftaisle', 'corridor']},
  {id: 'front', name: "Classroom, trainer's area", x: 15.5, z: 28.2, look: [15, 5], to: ['halldoor', 'leftaisle', 'back']},
  {id: 'leftaisle', name: 'Classroom, left aisle', x: 7.2, z: 18, look: [18, 22], to: ['halldoor', 'front', 'back']},
  {id: 'back', name: 'Classroom, back corner', x: 22.7, z: 3.4, look: [14, 28], to: ['front', 'leftaisle']},
  {id: 'corridor', name: 'Toilet corridor', x: 2.25, z: 24, look: [2.25, 8], to: ['breakout', 'halldoor', 'wash']},
  {id: 'wash', name: 'Wash lobby and WCs', x: 2.6, z: 10.8, look: [0.5, 8.5], to: ['corridor']}
];
const byId = Object.fromEntries(N.map(n => [n.id, n]));
const EYE = 5.2;
const box = document.getElementById('tour');
if (box) {
const stage = box.querySelector('.tview'), hot = box.querySelector('.hots'), title = box.querySelector('.tname'), map = box.querySelector('.tmap'), list = box.querySelector('.tlist'), load = box.querySelector('.tload');
const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
stage.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 1000);
const geo = new THREE.SphereGeometry(500, 96, 64); geo.scale(-1, 1, 1);
const mk = () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({transparent: true, opacity: 1, depthWrite: false})); scene.add(m); return m; };
let front = mk(), back = mk(); back.visible = false;
const loader = new THREE.TextureLoader(), cache = {};
const tex = id => cache[id] || (cache[id] = new Promise((res, rej) => loader.load(`pano/${id}.jpg`, t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; res(t); }, undefined, rej)));
/* plan direction -> longitude on the panorama (radians, three.js convention) */
const lonOf = (dx, dz) => Math.PI + Math.atan2(dx, -dz);
let lon = 0, lat = -4, fov = 72, cur = null, busy = false, idle = 0, swept = 0, last = performance.now();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let play = !reduce; const SPIN = Math.PI * 2 / 18; /* one full turn in 18 s */
const size = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
new ResizeObserver(size).observe(stage);
const dirV = (lo, la) => { const p = THREE.MathUtils.degToRad(90 - la); return new THREE.Vector3(Math.sin(p) * Math.cos(lo), Math.cos(p), Math.sin(p) * Math.sin(lo)); };
function hotspots(n) {
  hot.innerHTML = '';
  n.to.forEach(id => { const m = byId[id], dx = m.x - n.x, dz = m.z - n.z, d = Math.hypot(dx, dz);
    const b = document.createElement('button'); b.className = 'hot'; b.type = 'button'; b.innerHTML = `<i></i><span>${m.name}</span>`;
    b.setAttribute('aria-label', 'Go to ' + m.name); b.onclick = () => go(id, false, true);
    b._p = dirV(lonOf(dx, dz), -THREE.MathUtils.radToDeg(Math.atan2(EYE - 0.3, Math.min(d, 16)))).multiplyScalar(100); hot.appendChild(b); });
}
function place() {
  const w = stage.clientWidth, h = stage.clientHeight;
  for (const b of hot.children) { const v = b._p.clone().project(camera), vis = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
    b.style.display = vis ? '' : 'none'; if (vis) b.style.transform = `translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`; }
  const hd = lon - Math.PI, el = map.querySelector('.me'); if (el && cur) el.setAttribute('transform', `translate(${cur.x} ${cur.z}) rotate(${THREE.MathUtils.radToDeg(hd)})`);
}
async function go(id, first, travel) {
  if (busy || (cur && cur.id === id)) return; busy = true; load.hidden = false;
  const n = byId[id]; let t; try { t = await tex(id); } catch (e) { delete cache[id]; load.textContent = 'Could not load this view. Try again.'; busy = false; return; }
  load.hidden = true;
  if (travel && cur) { const dx = n.x - cur.x, dz = n.z - cur.z; lon = lonOf(dx, dz); }
  else lon = lonOf(n.look[0] - n.x, n.look[1] - n.z);
  back.material.map = t; back.material.needsUpdate = true; back.material.opacity = 0; back.visible = true; back.renderOrder = 2; front.renderOrder = 1;
  cur = n; swept = 0; title.textContent = n.name; hotspots(n); mapMark(); listMark();
  const t0 = performance.now(), f0 = fov, D = first ? 1 : 650;
  await new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / D); back.material.opacity = k; if (!first) fov = f0 - 10 * Math.sin(k * Math.PI) ; if (k < 1) requestAnimationFrame(step); else res(); }; step(); });
  fov = f0; [front, back] = [back, front]; back.visible = false; front.material.opacity = 1; busy = false;
  N.forEach(m => { if (n.to.includes(m.id)) tex(m.id).catch(() => { delete cache[m.id]; }); });
}
/* minimap */
const S = 'http://www.w3.org/2000/svg';
function mapMark() { map.querySelectorAll('.dot').forEach(d => d.classList.toggle('on', d.dataset.id === cur.id)); }
function listMark() { list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === cur.id)); }
map.innerHTML = `<svg viewBox="-7 -2 34 62" aria-label="Plan with tour points"><g class="pl">
<path d="M0 0H24.75V57.5H-5V31H0Z" class="out"/><rect x="0" y="0" width="7.75" height="6" class="wet"/><rect x="0" y="6.3" width="4.5" height="25.2" class="wet"/>
<rect x="4.5" y="0" width="20.25" height="31.4" class="cls"/><rect x="0" y="0" width="7.75" height="9" class="wet"/><rect x="14.25" y="31.75" width="10.5" height="25.75" class="core"/><rect x="-5" y="48" width="7.96" height="9.5" class="cab"/>
<line x1="0" y1="31.5" x2="14.25" y2="31.5" class="part"/></g><g class="dots"></g><path class="me" d="M0 0L-4 -9A9.8 9.8 0 0 1 4 -9Z"/></svg>`;
const dots = map.querySelector('.dots');
N.forEach(n => { const c = document.createElementNS(S, 'circle'); c.setAttribute('cx', n.x); c.setAttribute('cy', n.z); c.setAttribute('r', 1.3); c.setAttribute('class', 'dot'); c.dataset.id = n.id;
  const tt = document.createElementNS(S, 'title'); tt.textContent = n.name; c.appendChild(tt); c.addEventListener('click', () => go(n.id)); dots.appendChild(c); });
N.forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = n.id; b.textContent = n.name; b.onclick = () => go(n.id); list.appendChild(b); });
/* look around */
let drag = null;
stage.addEventListener('pointerdown', e => { if (e.target.closest('.hot,.tmap')) return; setPlay(false); drag = {x: e.clientX, y: e.clientY, lon, lat}; stage.setPointerCapture(e.pointerId); idle = performance.now(); });
stage.addEventListener('pointermove', e => { if (!drag) return; const k = fov / stage.clientHeight; lon = drag.lon + THREE.MathUtils.degToRad((drag.x - e.clientX) * k * -1) * -1; lat = Math.max(-80, Math.min(80, drag.lat + (e.clientY - drag.y) * k)); });
stage.addEventListener('pointerup', () => { drag = null; idle = performance.now(); });
stage.addEventListener('wheel', e => { e.preventDefault(); fov = Math.max(35, Math.min(95, fov + e.deltaY * 0.04)); }, {passive: false});
stage.tabIndex = 0;
stage.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) setPlay(false); const s = 0.06; if (e.key === 'ArrowLeft') lon -= s; else if (e.key === 'ArrowRight') lon += s; else if (e.key === 'ArrowUp') lat = Math.min(80, lat + 3); else if (e.key === 'ArrowDown') lat = Math.max(-80, lat - 3); else return; e.preventDefault(); });
const ab = box.querySelector('.tauto'), bar = box.querySelector('.tprog i');
const setPlay = v => { play = v; ab.setAttribute('aria-pressed', v); ab.textContent = v ? 'Pause tour' : 'Play tour'; };
ab.onclick = () => setPlay(!play); setPlay(play);
const fb = box.querySelector('.tfull'); fb.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else box.querySelector('.tstage').requestFullscreen?.(); };
const nb = box.querySelector('.tnext'), pb = box.querySelector('.tprev');
nb.onclick = () => go(N[(N.indexOf(cur) + 1) % N.length].id); pb.onclick = () => go(N[(N.indexOf(cur) + N.length - 1) % N.length].id);
(function loop() { requestAnimationFrame(loop); const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (play && !drag && !busy && cur) { lon += SPIN * dt; swept += SPIN * dt; lat += (-4 - lat) * dt;
    if (swept >= Math.PI * 2 * 0.9) go(N[(N.indexOf(cur) + 1) % N.length].id); }
  bar.style.width = (cur ? Math.min(100, swept / (Math.PI * 2 * 0.9) * 100) : 0) + '%';
  camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(dirV(lon, lat)); renderer.render(scene, camera); place(); })();
size(); go('entry', true);
}
}
