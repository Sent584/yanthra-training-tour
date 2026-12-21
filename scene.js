/* Realistic 3D model of the training institute, revised option A. Units: feet. Plan x -> x, plan y -> z, height -> y. */
{
const CAP = /[?&]cap/.test(location.search);
const box = document.getElementById('view');
const cap = document.getElementById('cap');
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(CAP ? 1 : Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.78;
box.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.2, 600);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; }

/* ---------- procedural textures ---------- */
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
};
const oak = canvasTex(1024, 1024, (g, w, h) => {
  const tones = ['#b98c5e', '#c49a6a', '#ae8152', '#c9a273', '#b48757', '#bf9463'];
  const ph = 128;
  for (let r = 0; r < h / ph; r++) {
    let x = -rnd() * 400;
    while (x < w) {
      const len = 380 + rnd() * 420; g.fillStyle = tones[Math.floor(rnd() * tones.length)]; g.fillRect(x, r * ph, len, ph);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${70 + rnd() * 30},${40 + rnd() * 20},15,${0.05 + rnd() * 0.09})`; g.lineWidth = 1 + rnd() * 2; const y = r * ph + rnd() * ph; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + (rnd() - 0.5) * 14, x + len * 0.7, y + (rnd() - 0.5) * 14, x + len, y + (rnd() - 0.5) * 6); g.stroke(); }
      if (rnd() < 0.3) { g.fillStyle = 'rgba(80,45,15,.25)'; g.beginPath(); g.ellipse(x + rnd() * len, r * ph + rnd() * ph, 8 + rnd() * 6, 4, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(60,35,15,.55)'; g.fillRect(x, r * ph, 2, ph); x += len;
    }
    g.fillStyle = 'rgba(60,35,15,.5)'; g.fillRect(0, r * ph, w, 2);
  }
});
const marble = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#ece7df'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(150,140,128,${0.05 + rnd() * 0.12})`; g.lineWidth = 0.5 + rnd() * 2.5; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd() - 0.3) * 160; y += (rnd() - 0.5) * 160; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(120,110,100,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.strokeStyle = 'rgba(120,112,100,.6)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2);
});
const tileTex = (base, grout, n, size = 512) => canvasTex(size, size, (g, w, h) => {
  const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (rnd() - 0.5) * 10; g.fillStyle = base; g.fillRect(i * s, j * s, s, s); g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 100})` : `rgba(0,0,0,${-v / 100})`; g.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = grout; g.lineWidth = 4; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
});
const wetFloor = tileTex('#8f9aa1', '#6f7a80', 4);
const wcWall = tileTex('#e9eef0', '#c3ccd0', 4);
const paint = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.025})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); } });
const ceilTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.04})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); } g.strokeStyle = '#d8d8d4'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
const rugTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); } g.strokeStyle = '#c9b48a'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); });
const fabric = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.04})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { g.fillStyle = 'rgba(0,0,0,.03)'; g.fillRect(x, 0, 1, h); } }, 4, 4);
const meshT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#20242a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a414b'; for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 * 2; x < w; x += 4) g.fillRect(x, y, 2, 2); }, 6, 6);
const codeTex = (seed) => canvasTex(512, 300, (g, w, h) => {
  g.fillStyle = '#1e2530'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b3442'; g.fillRect(0, 0, w, 22); g.fillRect(0, 22, 90, h);
  const cols = ['#61afef', '#98c379', '#e5c07b', '#c678dd', '#abb2bf', '#e06c75', '#56b6c2'];
  let s = seed * 977 + 13; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let y = 34; y < h - 8; y += 13) { let x = 100 + Math.floor(r() * 4) * 16; const n = 1 + Math.floor(r() * 4); for (let k = 0; k < n; k++) { const len = 20 + r() * 90; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, len, 6); x += len + 8; if (x > w - 40) break; } }
  for (let y = 34; y < h - 8; y += 18) { g.fillStyle = '#5c6677'; g.fillRect(12, y, 50 + r() * 20, 5); }
});
/* Yanthra Labs crystal pyramid mark with gold Y (from the Town Hall deck), drawn in a 200x190 box */
const drawLogo = (g, x, y, size) => {
  const k = size / 200; g.save(); g.translate(x, y); g.scale(k, k);
  const lg = (x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fillStyle = fill; g.fill(); };
  poly([[100, 4], [142, 92], [100, 113], [58, 92]], lg(0, 4, 0, 113, [[0, '#eafaff'], [0.5, '#9fe0fb'], [1, '#3fb6e8']]));
  poly([[50, 103], [95, 126], [95, 181], [8, 181]], lg(8, 103, 95, 181, [[0, '#46c1ef'], [0.5, '#2394cc'], [1, '#156fa6']]));
  poly([[150, 103], [192, 181], [105, 181], [105, 126]], lg(105, 103, 192, 181, [[0, '#1a7fb5'], [0.5, '#0f4f86'], [1, '#082c55']]));
  const Y = () => { g.beginPath(); g.moveTo(54, 97.5); g.lineTo(100, 119.5); g.lineTo(146, 97.5); g.moveTo(100, 119.5); g.lineTo(100, 181); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  Y(); g.strokeStyle = '#5e4307'; g.lineWidth = 8; g.stroke();
  Y(); g.strokeStyle = lg(54, 97, 146, 181, [[0, '#fff4c8'], [0.3, '#f1d06a'], [0.55, '#c9a227'], [0.8, '#f6dc84'], [1, '#9c7414']]); g.lineWidth = 6; g.stroke();
  g.restore();
};
const SANS = '"Poppins", "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
const drawWordmark = (g, x, y, px, light = true, align = 'left') => {
  g.font = `700 ${px}px ${SANS}`; const a = 'Yanthra '; const wa = g.measureText(a).width; g.font = `500 ${px}px ${SANS}`; const wb = g.measureText('Labs').width;
  const x0 = align === 'center' ? x - (wa + wb) / 2 : x; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = `700 ${px}px ${SANS}`; g.fillStyle = light ? '#ffffff' : '#0f2557'; g.fillText(a, x0, y);
  g.font = `500 ${px}px ${SANS}`; g.fillStyle = '#29abe2'; g.fillText('Labs', x0 + wa, y); return wa + wb;
};
const drawTagline = (g, x, y, px, align = 'left', color = '#e2bf55') => { g.font = `500 ${px}px ${SANS}`; g.fillStyle = color; g.textAlign = align; if ('letterSpacing' in g) g.letterSpacing = `${px * 0.28}px`; g.fillText('SMARTER SOLUTIONS FOR SMARTER WORLD', x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; };
const brandPanel = (w, h, sub) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const gr = g.createRadialGradient(w * 0.35, h * 0.4, 10, w * 0.5, h * 0.5, w * 0.7); gr.addColorStop(0, '#1b3a80'); gr.addColorStop(0.6, '#0f2557'); gr.addColorStop(1, '#081638'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const ls = h * 0.62; drawLogo(g, w * 0.06, (h - ls * 0.95) / 2, ls);
  const tx = w * 0.06 + ls * 1.12; const avail = w - tx - w * 0.06; g.font = `700 100px ${SANS}`; const wm = g.measureText('Yanthra Labs').width / 100; drawWordmark(g, tx, h * 0.5, Math.min(h * 0.26, avail / wm));
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(tx, h * 0.58, w - tx - w * 0.06, 2);
  drawTagline(g, tx, h * 0.71, Math.min(h * 0.075, (w - tx - w * 0.06) / 30));
  if (sub) { g.font = `600 ${h * 0.085}px ${SANS}`; g.fillStyle = '#7fd3f5'; g.textAlign = 'left'; g.fillText(sub, tx, h * 0.86); }
  g.fillStyle = '#c9a227'; g.fillRect(0, h - 6, w, 6);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const slideTex = canvasTex(1024, 576, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1b3a80'); gr.addColorStop(1, '#0f2557'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  drawLogo(g, 70, 40, 86); drawWordmark(g, 170, 100, 40); g.fillStyle = '#ffffff'; g.font = `700 60px ${SANS}`; g.fillText('Welcome to batch 01', 70, 205);
  g.font = `400 32px ${SANS}`; g.fillStyle = '#7fd3f5'; g.fillText('Full-stack development · Week 1', 70, 255);
  g.fillStyle = '#c9a227'; g.fillRect(70, 290, 120, 8);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `400 28px ${SANS}`; ['Setting up your workstation', 'Git, editors and the command line', 'Your first project brief'].forEach((t, i) => g.fillText('•  ' + t, 70, 370 + i * 50));
});
const boardTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#0f2557'; g.lineWidth = 5; g.lineCap = 'round';
  [[80, 120], [80, 260], [80, 400]].forEach(([x, y]) => g.strokeRect(x, y - 35, 220, 70));
  g.beginPath(); g.moveTo(190, 155); g.lineTo(190, 225); g.moveTo(190, 295); g.lineTo(190, 365); g.stroke();
  g.fillStyle = '#0f2557'; g.font = 'italic 34px Georgia, serif'; g.fillText('client', 145, 132); g.fillText('API', 165, 272); g.fillText('database', 125, 412);
  g.strokeStyle = '#29abe2'; g.beginPath(); g.moveTo(800, 90); g.lineTo(950, 90); g.moveTo(800, 140); g.lineTo(920, 140); g.stroke();
});
const sky = canvasTex(2048, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb2df'); gr.addColorStop(0.55, '#cfe4f3'); gr.addColorStop(0.62, '#e9eef0'); gr.addColorStop(1, '#c7cfc4'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.55)'; const x = rnd() * w, y = 40 + rnd() * 120; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 28, y + (rnd() - 0.5) * 10, 40 + rnd() * 30, 14 + rnd() * 8, 0, 0, 7); g.fill(); } }
  for (let x = 0; x < w;) { const bw = 60 + rnd() * 140, bh = 60 + rnd() * 150, tone = 170 + rnd() * 50; g.fillStyle = `rgb(${tone},${tone + 4},${tone + 10})`; g.fillRect(x, h * 0.62 - bh, bw, bh + 20);
    g.fillStyle = 'rgba(90,110,130,.35)'; for (let yy = h * 0.62 - bh + 10; yy < h * 0.62; yy += 16) for (let xx = x + 8; xx < x + bw - 10; xx += 18) g.fillRect(xx, yy, 9, 8); x += bw + rnd() * 20; }
  for (let x = 0; x < w; x += 18 + rnd() * 30) { g.fillStyle = `rgb(${60 + rnd() * 30},${100 + rnd() * 40},${60 + rnd() * 20})`; g.beginPath(); g.arc(x, h * 0.64, 18 + rnd() * 22, 0, 7); g.fill(); }
  g.fillStyle = '#9aa39a'; g.fillRect(0, h * 0.66, w, h * 0.34);
});
sky.wrapT = THREE.ClampToEdgeWrapping;

/* ---------- materials ---------- */
const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color, roughness: 0.7, metalness: 0, envMapIntensity: 0.6}, o));
const withMap = (t, rx, ry, o = {}) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return M('#ffffff', Object.assign({map: c}, o)); };
const mat = {
  wall: M('#ece5da', {map: paint, roughness: 0.92, envMapIntensity: 0.3}), pass: M('#cfdde7', {map: paint, roughness: 0.92, envMapIntensity: 0.3}),
  accent: M('#0f2557', {roughness: 0.85}), skirt: M('#4a4f57', {roughness: 0.5}),
  glass: new THREE.MeshPhysicalMaterial({color: '#dff1fa', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.18, envMapIntensity: 1.2, depthWrite: false}),
  frame: M('#2a2e34', {roughness: 0.35, metalness: 0.8}), white: M('#f8f8f6', {roughness: 0.35}), board: M('#ffffff', {map: boardTex, roughness: 0.15}),
  top: M('#f3f1ec', {roughness: 0.35}), leg: M('#2f343b', {roughness: 0.3, metalness: 0.85}), chrome: M('#c9ced4', {roughness: 0.15, metalness: 1}),
  chair: M('#0f2557', {map: fabric, roughness: 0.95}), chairMesh: M('#ffffff', {map: meshT, roughness: 0.8}), chairRed: M('#29abe2', {map: fabric, roughness: 0.9}),
  screen: M('#0c0e11', {roughness: 0.25, metalness: 0.4}), wood: M('#9c7148', {roughness: 0.55}), walnut: M('#6b4a2e', {roughness: 0.5}),
  sofa: M('#0f4f86', {map: fabric, roughness: 0.95}), cabinet: M('#ebe6de', {roughness: 0.45}), ceramic: M('#ffffff', {roughness: 0.08, envMapIntensity: 1}),
  dark: M('#3b4048', {roughness: 0.6}), ceiling: M('#ffffff', {roughness: 1}), panel: M('#ffffff', {emissive: '#fff6e6', emissiveIntensity: 1.2}),
  leaf: M('#3f7d45', {roughness: 0.8, side: THREE.DoubleSide}), leaf2: M('#5b9a55', {roughness: 0.8, side: THREE.DoubleSide}), pot: M('#d9d2c5', {roughness: 0.6}), soil: M('#3a2a1c', {roughness: 1}),
  locker: M('#e2d3b5', {roughness: 0.5}), stair: M('#cbc6bd', {roughness: 0.8}), lift: M('#aeb5bd', {roughness: 0.25, metalness: 0.9}),
  blind: M('#efeae0', {roughness: 0.9, side: THREE.DoubleSide}), mirror: M('#e6f1f6', {roughness: 0.02, metalness: 1, envMapIntensity: 1.4}),
  sky: new THREE.MeshBasicMaterial({map: sky, side: THREE.BackSide, toneMapped: false}), ground: M('#8b938a', {roughness: 1})
};
mat.wc = withMap(wcWall, 0.5, 0.5, {roughness: 0.25});

const add = (geo, m, x, y, z, cast = true, rec = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = rec; scene.add(o); return o; };
const blk = (x, z, w, d, y0, y1, m, cast = true) => add(new THREE.BoxGeometry(w, y1 - y0, d), m, x + w / 2, (y0 + y1) / 2, z + d / 2, cast);
const rbox = (x, z, w, d, y0, y1, r, m) => add(new THREE.RoundedBoxGeometry(w, y1 - y0, d, 3, r), m, x + w / 2, (y0 + y1) / 2, z + d / 2);
const H = 10;

/* ---------- outside ---------- */
add(new THREE.CylinderGeometry(150, 150, 120, 48, 1, true), mat.sky, 10, 25, 29, false, false);
{ const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat.ground); p.rotation.x = -Math.PI / 2; p.position.set(10, -0.6, 29); p.receiveShadow = true; scene.add(p); }

/* ---------- floors ---------- */
const floor = (x, z, w, d, m, y = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x + w / 2, y, z + d / 2); p.receiveShadow = true; scene.add(p); return p; };
blk(-6, -1, 31.75, 59.5, -0.6, -0.01, M('#b9b4aa'), false);
floor(4.5, 0, 20.25, 31.6, withMap(oak, 20.25 / 9, 31.6 / 9, {roughness: 0.45, envMapIntensity: 0.5}));
floor(-5, 31.75, 19.25, 25.75, withMap(marble, 19.25 / 4, 25.75 / 4, {roughness: 0.2, envMapIntensity: 0.9}));
floor(14.25, 51.75, 4.75, 5.75, withMap(marble, 4.75 / 4, 5.75 / 4, {roughness: 0.2}));
floor(0, 0, 7.75, 6, withMap(wetFloor, 7.75 / 4, 6 / 4, {roughness: 0.3}), 0.012);
floor(0, 6.3, 4.5, 25.3, withMap(wetFloor, 4.5 / 4, 25.3 / 4, {roughness: 0.3}), 0.012);
floor(4.25, 6.3, 3.5, 2.5, withMap(wetFloor, 3.5 / 4, 2.5 / 4, {roughness: 0.3}), 0.012);
floor(14.75, 31.75, 10, 25.75, mat.stair);
floor(7.6, 36, 5.4, 7.6, M('#ffffff', {map: rugTex, roughness: 1}), 0.015);
floor(-4.5, 48.5, 7.2, 8.6, M('#6b7280', {map: fabric, roughness: 1}), 0.015);

/* ---------- walls ---------- */
const SILL = 2.8, HEAD = 7.8;
const skirt = (x, z, w, d) => blk(x - 0.03, z - 0.03, w + 0.06, d + 0.06, 0, 0.35, mat.skirt, false);
const wall = (x, z, w, d, wins = [], m = mat.wall, sk = true) => {
  const along = w >= d ? 'x' : 'z', a0 = along === 'x' ? x : z, len = along === 'x' ? w : d;
  const seg = (s, e, y0, y1) => along === 'x' ? blk(s, z, e - s, d, y0, y1, m) : blk(x, s, w, e - s, y0, y1, m);
  const sks = (s, e) => { if (!sk) return; along === 'x' ? skirt(s, z, e - s, d) : skirt(x, s, w, e - s); };
  let cur = a0;
  wins.slice().sort((p, q) => p[0] - q[0]).forEach(([s, e]) => {
    if (s > cur) { seg(cur, s, 0, H); sks(cur, s); }
    seg(s, e, 0, SILL); seg(s, e, HEAD, H); sks(s, e);
    const gw = e - s, t = 0.06, fr = 0.12, n = Math.max(1, Math.round(gw / 3.5));
    if (along === 'x') {
      blk(s, z + d / 2 - t / 2, gw, t, SILL, HEAD, mat.glass, false);
      blk(s, z - 0.05, gw, d + 0.1, SILL - 0.06, SILL, mat.white); blk(s, z, gw, d, HEAD, HEAD + fr, mat.frame); blk(s, z, gw, d, SILL, SILL + fr, mat.frame);
      blk(s, z, fr, d, SILL, HEAD, mat.frame); blk(e - fr, z, fr, d, SILL, HEAD, mat.frame);
      for (let k = 1; k < n; k++) blk(s + k * gw / n - fr / 2, z, fr, d, SILL, HEAD, mat.frame);
    } else {
      blk(x + w / 2 - t / 2, s, t, gw, SILL, HEAD, mat.glass, false);
      blk(x - 0.05, s, w + 0.1, gw, SILL - 0.06, SILL, mat.white); blk(x, s, w, gw, HEAD, HEAD + fr, mat.frame); blk(x, s, w, gw, SILL, SILL + fr, mat.frame);
      blk(x, s, w, fr, SILL, HEAD, mat.frame); blk(x, e - fr, w, fr, SILL, HEAD, mat.frame);
      for (let k = 1; k < n; k++) blk(x, s + k * gw / n - fr / 2, w, fr, SILL, HEAD, mat.frame);
    }
    cur = e;
  });
  if (cur < a0 + len) { seg(cur, a0 + len, 0, H); sks(cur, a0 + len); }
};
const winTop = [[1, 5], [9, 13], [16, 24]], winRight = [[3, 11], [13, 22], [24, 30.5], [33, 41]];
wall(-0.75, -0.75, 26.25, 0.75, winTop);
wall(24.75, -0.75, 0.75, 59, winRight);
wall(-0.75, -0.75, 0.75, 32.5);
wall(-5.75, 31, 5.75, 0.75);
wall(-5.75, 31, 0.75, 27.25, [[33, 41], [42, 47], [49, 56.5]]);
wall(-5.75, 57.5, 31.25, 0.75, [[-4, 2.5], [3.5, 10], [11, 17.5]]);
/* roller blinds, a third down, on the classroom windows */
winTop.forEach(([s, e]) => { if (s > 7) blk(s + 0.1, 0.02, e - s - 0.2, 0.05, 6.1, HEAD, mat.blind, false); });
winRight.slice(0, 3).forEach(([s, e]) => blk(24.62, s + 0.1, 0.05, e - s - 0.2, 6.1, HEAD, mat.blind, false));
/* stair core, lobby, lift */
wall(14.25, 31.75, 0.5, 15.25); wall(14.25, 51, 0.5, 1.25); wall(14.25, 51.75, 5.25, 0.5); wall(19, 51.75, 0.5, 5.75); wall(19, 51.75, 5.75, 0.5);
blk(14.25, 47, 0.5, 4, 7.5, H, mat.wall);
/* toilets: Ladies and Gents WCs off a wash lobby */
[[7.75, 0, 0.3, 9.1], [3.75, 0, 0.3, 6.3], [0, 6, 0.5, 0.3], [2.75, 6, 1.85, 0.3], [6.85, 6, 0.9, 0.3], [4.25, 8.8, 3.8, 0.3], [4.25, 8.8, 0.5, 5.95]].forEach(a => wall(...a, [], mat.pass));
blk(0.5, 6, 2.25, 0.3, 7.2, H, mat.pass); blk(4.6, 6, 2.25, 0.3, 7.2, H, mat.pass);
[[0.01, 0, 0.04, 6], [0, 0.01, 3.75, 0.04], [3.7, 0, 0.04, 6], [4.06, 0, 0.04, 6], [4.05, 0.01, 3.7, 0.04], [7.7, 0, 0.04, 6]].forEach(([x, z, w, d]) => blk(x, z, w, d, 0, 7, mat.wc, false));
wall(4.5, 14.75, 0.3, 16.85, [], mat.pass);
/* partition: solid blue behind screen, glass, hall door, corridor opening */
blk(10.5, 31.35, 3.75, 0.5, 0, H, mat.accent);
blk(8.2, 31.55, 2.3, 0.08, 0, H, mat.glass, false);
blk(8.2, 31.45, 2.3, 0.3, 0, 0.25, mat.frame); blk(8.2, 31.45, 2.3, 0.3, 9.75, H, mat.frame);
blk(4.8, 31.45, 3.4, 0.3, 7.2, H, mat.wall); blk(0, 31.45, 4.5, 0.3, 7.2, H, mat.wall);
blk(4.9, 31.45, 0.14, 0.3, 0, 7.2, mat.frame); blk(8.1, 31.45, 0.14, 0.3, 0, 7.2, mat.frame); blk(4.9, 31.45, 3.3, 0.3, 7.1, 7.25, mat.frame);
blk(8.2, 31.5, 2.3, 0.1, 4, 4.8, M('#ffffff', {transparent: true, opacity: 0.55, roughness: 0.6}), false);
{ const g = new THREE.Group(); const lf = new THREE.Mesh(new THREE.BoxGeometry(3.1, 7, 0.1), mat.glass); lf.position.set(1.55, 3.5, 0); g.add(lf);
  const fr = (w, h, x, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), mat.frame); o.position.set(x, y, 0); g.add(o); }; fr(3.1, 0.12, 1.55, 0.06); fr(3.1, 0.12, 1.55, 6.94); fr(0.12, 7, 0.06, 3.5); fr(0.12, 7, 3.04, 3.5);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10), mat.chrome); hd.position.set(2.8, 3.6, 0.15); g.add(hd);
  g.position.set(5.0, 0, 31.6); g.rotation.y = 1.05; scene.add(g); }
/* cabin glass */
const glassWall = (x, z, w, d) => { blk(x, z, w, d, 0, H, mat.glass, false); blk(x, z, w, d, 0, 0.25, mat.frame); blk(x, z, w, d, 9.75, H, mat.frame); };
glassWall(-5, 47.95, 5.75, 0.08); glassWall(2.96, 48, 0.08, 9.5); glassWall(2.8, 47.95, 0.2, 0.08);
blk(0.75, 47.9, 2.05, 0.2, 7.2, H, mat.wall);
blk(-5, 47.92, 5.75, 0.12, 4, 4.8, M('#ffffff', {transparent: true, opacity: 0.55}), false);
blk(2.93, 48, 0.12, 9.5, 4, 4.8, M('#ffffff', {transparent: true, opacity: 0.55}), false);

/* ---------- ceiling with recessed lights, AC cassettes ---------- */
const ceil = new THREE.Group(); scene.add(ceil);
{ const cm = withMap(ceilTex, 31.5 / 2, 59.5 / 2, {roughness: 1});
  const c = new THREE.Mesh(new THREE.PlaneGeometry(31.5, 59.5), cm); c.rotation.x = Math.PI / 2; c.position.set(9.75, H, 28.75); ceil.add(c);
  const pan = (x, z, w = 2, d = 2) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat.panel); p.position.set(x, H - 0.03, z); ceil.add(p); const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.03, d + 0.12), mat.frame); f.position.set(x, H - 0.012, z); ceil.add(f); };
  [10.25, 14.75, 19.25].forEach(x => [4, 10, 16, 22, 28].forEach(z => pan(x, z)));
  [[2.25, 29], [2.25, 24], [2.25, 19], [2.1, 11], [1.9, 3], [5.9, 3], [6, 7.5]].forEach(([x, z]) => pan(x, z, 1.2, 1.2));
  [[-1, 52.5], [8, 54], [17, 54.5], [10, 40], [5, 45], [10, 46]].forEach(p => pan(...p));
  const ac = (x, z) => { const a = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 2.6), mat.white); a.position.set(x, H - 0.12, z); ceil.add(a); const gr = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 1.6), mat.dark); gr.position.set(x, H - 0.25, z); ceil.add(gr); };
  ac(14.75, 13); ac(14.75, 25); ac(4, 41); }

/* ---------- furniture ---------- */
const chair = (x, z, rot = 0, seatM = mat.chair, arms = true) => {
  const g = new THREE.Group(); const P = (geo, m, px, py, pz, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.x = rx; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  P(new THREE.RoundedBoxGeometry(1.55, 0.32, 1.5, 3, 0.12), seatM, 0, 1.55, 0.02);
  P(new THREE.RoundedBoxGeometry(1.45, 1.75, 0.14, 3, 0.06), mat.chairMesh, 0, 2.65, -0.72, -0.12);
  P(new THREE.BoxGeometry(1.5, 0.08, 0.16), mat.leg, 0, 1.8, -0.7);
  if (arms) [-0.78, 0.78].forEach(sx => { P(new THREE.BoxGeometry(0.1, 0.7, 0.12), mat.leg, sx, 1.95, -0.1); P(new THREE.RoundedBoxGeometry(0.18, 0.08, 0.8, 2, 0.03), mat.dark, sx, 2.3, 0); });
  P(new THREE.CylinderGeometry(0.07, 0.09, 1.1, 10), mat.chrome, 0, 0.85, 0);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const lg = P(new THREE.BoxGeometry(0.09, 0.07, 0.95), mat.leg, Math.sin(a) * 0.45, 0.24, Math.cos(a) * 0.45); lg.rotation.y = a; P(new THREE.SphereGeometry(0.09, 8, 6), mat.dark, Math.sin(a) * 0.9, 0.09, Math.cos(a) * 0.9); }
  g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); return g;
};
const table = (x, z, w, d, h = 2.5, topM = mat.top, legs = 'frame') => {
  rbox(x, z, w, d, h - 0.1, h, 0.03, topM);
  if (legs === 'frame') { [x + 0.1, x + w - 0.2].forEach(a => { blk(a, z + 0.1, 0.1, d - 0.2, 0, 0.08, mat.leg); blk(a, z + d / 2 - 0.06, 0.1, 0.12, 0, h - 0.1, mat.leg); }); blk(x + 0.15, z + d / 2 - 0.05, w - 0.3, 0.1, h - 0.35, h - 0.1, mat.leg); }
  else [[x + 0.15, z + 0.15], [x + w - 0.3, z + 0.15], [x + 0.15, z + d - 0.3], [x + w - 0.3, z + d - 0.3]].forEach(([a, b]) => blk(a, b, 0.12, 0.12, 0, h - 0.1, mat.leg));
};
let seed = 3;
const monitor = (cx, z, facing = 1) => { /* facing 1: screen faces -z */
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.1, 0.08), mat.screen); body.position.set(0, 3.62, 0); body.castShadow = true; g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.0), new THREE.MeshBasicMaterial({map: codeTex(seed++), toneMapped: false})); scr.position.set(0, 3.62, -0.045); scr.rotation.y = Math.PI; g.add(scr);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.06), mat.chrome); st.position.set(0, 2.85, 0.05); g.add(st);
  const ft = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.45), mat.chrome); ft.position.set(0, 2.52, 0); g.add(ft);
  const kb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.42), mat.dark); kb.position.set(-0.1, 2.53, -0.85); g.add(kb);
  const ms = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.28), mat.dark); ms.position.set(0.85, 2.53, -0.85); g.add(ms);
  g.position.set(cx, 0, z); if (facing === -1) g.rotation.y = Math.PI; scene.add(g);
};
const round = (x, z, r, h = 2.5) => { add(new THREE.CylinderGeometry(r, r, 0.08, 40), mat.top, x, h - 0.04, z); add(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.03, 40), mat.walnut, x, h - 0.09, z); add(new THREE.CylinderGeometry(0.1, 0.1, h - 0.1, 12), mat.leg, x, (h - 0.1) / 2, z); add(new THREE.CylinderGeometry(0.75, 0.8, 0.06, 28), mat.leg, x, 0.03, z); };
const plant = (x, z, s = 1, tall = false) => {
  add(new THREE.CylinderGeometry(0.62 * s, 0.48 * s, 1.5 * s, 24), mat.pot, x, 0.75 * s, z); add(new THREE.CylinderGeometry(0.56 * s, 0.56 * s, 0.05, 20), mat.soil, x, 1.45 * s, z);
  const n = tall ? 26 : 18;
  for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, tilt = 0.25 + rnd() * 0.75, len = (tall ? 2.6 : 1.6) * s * (0.6 + rnd() * 0.5);
    const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * s, len), rnd() > 0.5 ? mat.leaf : mat.leaf2); lf.castShadow = true;
    const g = new THREE.Group(); lf.position.y = len / 2; g.add(lf); g.position.set(x, 1.45 * s, z); g.rotation.set(0, a, tilt); scene.add(g); }
};
const pendant = (x, z, y = 7.2) => { add(new THREE.CylinderGeometry(0.01, 0.01, H - y, 4), mat.leg, x, (H + y) / 2, z, false); add(new THREE.CylinderGeometry(0.35, 0.9, 0.8, 24, 1, true), M('#1f2329', {roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide}), x, y, z, false); add(new THREE.SphereGeometry(0.25, 12, 8), mat.panel, x, y - 0.2, z, false); };
const frameArt = (x, y, z, w, h, rotY, colors) => { const c = canvasTex(256, Math.round(256 * h / w), (g, W, Hh) => { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, W, Hh); colors.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(W * (0.3 + 0.2 * i), Hh * (0.35 + 0.15 * (i % 2)), W * (0.22 - i * 0.04), 0, 7); g.fill(); }); });
  const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.08), mat.frame); f.position.set(x, y, z); f.rotation.y = rotY; scene.add(f);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M('#ffffff', {map: c, roughness: 0.6})); p.position.set(x, y, z); p.rotation.y = rotY; p.translateZ(0.05); scene.add(p); };
const label = (text, x, y, z, rotY, w = 5.2, h = 1, color = '#ffffff', size = 54, bg = null) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = color; g.font = `600 ${size}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t, transparent: !bg})); s.position.set(x, y, z); s.rotation.y = rotY; scene.add(s); };

/* classroom: 4 rows x 4 seats, trainees face +z */
[23.1, 17.35, 11.6, 5.85].forEach(dz => {
  table(8.75, dz, 12, 2.5);
  blk(8.8, dz + 2.32, 11.9, 0.06, 0.9, 2.38, M('#dfe3e8', {roughness: 0.6}));
  for (let i = 0; i < 4; i++) { const cx = 10.25 + 3 * i; monitor(cx, dz + 1.95, 1); chair(cx, dz - 1.15, 0); blk(cx + 0.55, dz + 0.5, 0.65, 1.5, 0, 1.55, mat.dark); }
});
/* screen wall */
blk(10.75, 31.15, 8, 0.12, 3, 7, mat.board);
blk(10.65, 31.1, 8.2, 0.2, 2.92, 3.02, mat.chrome); blk(10.65, 31.1, 8.2, 0.2, 7, 7.08, mat.chrome);
blk(12.55, 30.98, 4.4, 0.12, 3.6, 6.1, mat.screen);
{ const s = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.36), new THREE.MeshBasicMaterial({map: slideTex, toneMapped: false})); s.position.set(14.75, 4.85, 30.91); s.rotation.y = Math.PI; scene.add(s); }
/* trainer */
table(20.9, 27.6, 3.4, 2.3); monitor(22.6, 28.55, 1); chair(22.6, 26.6, 0);
blk(23.2, 30.3, 1.2, 0.9, 0, 2.6, mat.cabinet);
/* bag lockers, two tiers, on the wash lobby wall */
blk(4.75, 9.3, 1.2, 5.3, 0, 6, mat.locker);
for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { blk(5.95, 9.38 + i * 1.3, 0.03, 1.22, 0.25 + r * 2.9, 2.95 + r * 2.9, M('#d6c4a0', {roughness: 0.5}), false); blk(5.97, 9.5 + i * 1.3, 0.04, 0.06, 1.3 + r * 2.9, 1.9 + r * 2.9, mat.chrome, false); }
plant(23.9, 31, 0.9, true); plant(23.8, 1.2, 0.8, true); plant(8.2, 1.1, 0.7);
frameArt(24.68, 5.5, 23, 3, 2, -Math.PI / 2, ['#0f2557', '#29abe2', '#c9a227']);

/* toilets: fixtures */
const wcPan = x => { rbox(x - 0.75, 0.15, 1.5, 0.6, 1.4, 3.1, 0.1, mat.ceramic); add(new THREE.CylinderGeometry(0.62, 0.48, 1.4, 24), mat.ceramic, x, 0.7, 1.35); add(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 24), mat.white, x, 1.43, 1.35); };
wcPan(1.9); wcPan(5.9);
blk(0, 9.6, 1.5, 3.8, 2.65, 2.85, M('#2f3338', {roughness: 0.2, metalness: 0.1})); blk(0, 9.6, 1.35, 3.8, 0.6, 2.65, mat.walnut);
[10.55, 12.45].forEach(z => { add(new THREE.CylinderGeometry(0.48, 0.34, 0.32, 24), mat.ceramic, 0.75, 2.98, z); add(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), mat.chrome, 0.25, 3.2, z); });
blk(0.02, 9.6, 0.04, 3.8, 3.6, 6.8, mat.mirror);
if (THREE.Reflector) { const rf = new THREE.Reflector(new THREE.PlaneGeometry(3.7, 3.1), {textureWidth: 1024, textureHeight: 1024, color: 0xb8c4c8}); rf.position.set(0.07, 5.2, 11.5); rf.rotation.y = Math.PI / 2; scene.add(rf); } blk(0.06, 9.6, 0.04, 3.8, 6.8, 6.95, mat.panel);
blk(0.02, 9.6, 0.03, 3.8, 0, 3.6, mat.wc, false);
[[0.5, 'Ladies'], [4.6, 'Gents']].forEach(([x, t]) => { blk(x, 6.1, 2.25, 0.1, 0, 7.1, mat.walnut); add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), mat.chrome, x + 2, 3.6, 6.4).rotation.z = Math.PI / 2; label(t, x + 1.125, 5.2, 6.4, 0, 1.5, 0.5, '#ffffff', 80, '#0f2557'); });
label('Toilets', 2.25, 8.2, 31.25, Math.PI, 2.6, 0.6, '#ffffff', 90, '#0b4f8a');
frameArt(4.48, 5.2, 24, 2.4, 3, -Math.PI / 2, ['#5b9a55', '#0b4f8a']);
frameArt(0.06, 5.2, 21, 2.4, 3, Math.PI / 2, ['#2394cc', '#c9a227']);

/* front office: waiting sofa against stair wall */
rbox(12.15, 36.5, 2.1, 6.5, 0.4, 1.6, 0.15, mat.sofa); rbox(13.55, 36.5, 0.7, 6.5, 1.5, 3.1, 0.18, mat.sofa);
rbox(12.15, 36.4, 2.1, 0.5, 1.4, 2.3, 0.15, mat.sofa); rbox(12.15, 42.6, 2.1, 0.5, 1.4, 2.3, 0.15, mat.sofa);
[37.2, 39.6, 41.9].forEach(z => rbox(12.3, z - 1, 1.3, 2, 1.55, 1.9, 0.12, mat.sofa));
[[12.3, 36.6], [12.3, 42.9], [14, 36.6], [14, 42.9]].forEach(([x, z]) => blk(x, z, 0.12, 0.12, 0, 0.4, mat.leg));
table(10.1, 38.5, 1.5, 2.5, 1.4, mat.walnut, 'legs');
label('Batch 02 admissions open', 14.2, 6.4, 39.7, -Math.PI / 2, 5, 0.6, '#0b4f8a', 40, '#ffffff');
plant(13.2, 44.8, 0.8, true);
/* tea point */
blk(-5, 33, 2, 8, 0.3, 3, mat.cabinet); blk(-5, 33, 2, 8, 0, 0.3, mat.skirt); blk(-5, 32.95, 2.05, 8.05, 3, 3.12, M('#2d3137', {roughness: 0.25}));
blk(-4.7, 34, 1.1, 1.1, 3.12, 4.6, mat.chrome); blk(-4.8, 38.4, 1.3, 1.1, 3.12, 4.1, mat.dark);
blk(-5, 33, 1.2, 8, 5.6, 7.6, mat.walnut);
[[0.5, 37.2], [0.5, 43.2]].forEach(([x, z]) => { round(x, z, 1.5); pendant(x, z); [[0, -2.1, 0], [0, 2.1, Math.PI], [-2.1, 0, Math.PI / 2], [2.1, 0, -Math.PI / 2]].forEach(([a, b, r]) => chair(x + a, z + b, r, mat.chairRed, false)); });
frameArt(-4.9, 6, 45, 2.2, 3, Math.PI / 2, ['#c9a227', '#0f2557', '#29abe2']);
/* reception */
rbox(4.5, 51.3, 6, 1.6, 0, 3.6, 0.06, mat.white);
for (let i = 0; i < 20; i++) blk(4.55 + i * 0.3, 51.22, 0.16, 0.08, 0.3, 3.3, mat.wood);
rbox(4.4, 51.2, 6.2, 1.85, 3.6, 3.75, 0.04, mat.walnut);
monitor(6.5, 52.45, -1); chair(7.5, 54.3, Math.PI);
blk(4.5, 56.2, 6, 1.3, 0, 2.6, mat.cabinet);
blk(4.3, 57.2, 6.4, 0.15, 2.6, 8.2, mat.walnut); for (let i = 0; i < 21; i++) blk(4.4 + i * 0.3, 57.12, 0.14, 0.08, 2.6, 8.2, mat.wood);
const brandBoard = (x, y, z, rotY, w, h, sub) => { const t = brandPanel(1024, Math.round(1024 * h / w), sub); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.15, roughness: 0.45})); s.material.name = 'brand'; s.position.set(x, y, z); s.rotation.y = rotY; scene.add(s); return s; };
brandBoard(7.5, 6.1, 56.94, Math.PI, 5.6, 2.8, 'TRAINING CENTRE');
brandBoard(12.375, 6.2, 31.87, 0, 3.4, 1.7, 'TRAINING CENTRE');
brandBoard(8.07, 5.6, 4.55, Math.PI / 2, 7.4, 3.0, 'Learn · Build · Get hired');
plant(3.6, 56.6, 0.8, true);
/* cabin */
table(-3.5, 52, 5, 2.5, 2.5, mat.walnut); monitor(-1, 52.7, -1);
chair(-1, 55.7, Math.PI); chair(-2.4, 50.8, 0, mat.chair, false); chair(0.4, 50.8, 0, mat.chair, false);
blk(-4.95, 54, 1, 3.4, 0, 6.5, mat.cabinet); plant(2.2, 56.6, 0.6);
frameArt(-1, 6, 57.42, 3, 2, Math.PI, ['#0b4f8a', '#5b9a55']);
/* store + printer nook */
blk(14.75, 55.9, 4.25, 1.6, 0, 7.5, mat.cabinet); [15.8, 16.85, 17.9].forEach(x => blk(x, 55.88, 0.02, 0.04, 0.3, 7.2, mat.dark, false));
blk(15.2, 52.7, 1.8, 1.4, 0, 2.2, mat.cabinet); rbox(15.3, 52.8, 1.6, 1.2, 2.2, 3.1, 0.06, mat.white);
/* stair: two flights */
for (let i = 0; i < 10; i++) blk(19.75, 46.5 - (i + 1) * 0.975, 5, 0.975, 0, 0.6 * (i + 1), mat.stair);
blk(14.75, 31.75, 10, 5, 0, 6.3, mat.stair);
for (let i = 0; i < 10; i++) blk(14.75, 36.75 + i * 0.975, 5, 0.975, 0, 6.3 + 0.6 * (i + 1), mat.stair);
blk(19.6, 36.75, 0.15, 9.75, 0, 9.5, mat.wall);
blk(20.6, 52.2, 3, 0.1, 0, 7, mat.lift); blk(22.08, 52.18, 0.04, 0.12, 0, 7, mat.dark);
blk(14.3, 47, 0.08, 1.6, 0, 7.5, mat.glass, false); blk(14.3, 49.4, 0.08, 1.6, 0, 7.5, mat.glass, false);

/* ---------- lights ---------- */
scene.add(new THREE.HemisphereLight('#eef4ff', '#a08a6c', 0.18));
const sun = new THREE.DirectionalLight('#fff0d4', 1.6);
sun.position.set(60, 55, -35); sun.target.position.set(10, 0, 26); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(CAP ? 4096 : 2048, CAP ? 4096 : 2048);
Object.assign(sun.shadow.camera, {left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220}); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun);
const sun2 = new THREE.DirectionalLight('#fff4e2', 0.45); sun2.position.set(-40, 50, 90); scene.add(sun2);
[[14.75, 6], [14.75, 16], [14.75, 26], [2, 38], [8, 42], [2, 45], [8, 54], [-1, 53], [17, 54], [2.25, 26], [2.25, 18], [2.2, 10], [4, 3]].forEach(([x, z]) => { const l = new THREE.PointLight('#ffe6c8', 0.24, 20, 2); l.position.set(x, 9.3, z); scene.add(l); });

/* ---------- views ---------- */
const V = (n, p, t, ceiling = true, fov = 60) => ({n, p: new THREE.Vector3(...p), t: new THREE.Vector3(...t), ceiling, fov});
const views = [
  V('Overview', [-24, 50, 74], [10, 0, 27], false, 45),
  V('Entry and reception', [13.6, 5.3, 48.2], [4, 3.8, 56]),
  V('Break-out and tea point', [9.5, 5.3, 47], [-3, 3, 36], true, 66),
  V('Waiting area', [3.5, 5.3, 41], [13.5, 2.8, 40]),
  V('Counselling cabin', [2.2, 5.3, 49], [-2.5, 3, 55]),
  V('Classroom from the back', [22.8, 6, 1.6], [13.5, 3.2, 30], true, 64),
  V('Classroom from the trainer', [19.4, 5.8, 30.8], [12.5, 3, 4], true, 64),
  V('Classroom side aisle', [7.4, 5.5, 27.6], [13, 3, 2], true, 70),
  V('Toilet corridor', [2.25, 5.3, 34.5], [2.25, 3.8, 8], true, 70),
  V('Wash lobby and WCs', [6, 26, 15.5], [3.8, 0, 7.5], false, 45)
];

/* walkthrough: keyframes [time, pos, target, caption] */
const K = [
  [0, [-30, 58, 82], [10, 0, 27], 'Yanthra Labs training centre · 1,258 sq ft'],
  [6, [-6, 34, 66], [9, 0, 30], 'Front office, classroom and toilets'],
  [10.5, [21, 6, 49], [5, 4.4, 50], 'Entering from the lift and stair lobby'],
  [15, [13, 5.3, 49.2], [5, 3.8, 56], 'Reception faces the entry'],
  [19, [9, 5.3, 47.5], [-2, 3.2, 53], 'Counselling cabin in the corner'],
  [23, [7.5, 5.3, 45.5], [-3, 3.2, 38], 'Tea point and break-out tables by the windows'],
  [27, [6.5, 5.3, 39], [13, 3, 40], 'Waiting sofa on the stair wall'],
  [31, [6.6, 5.3, 34.5], [6.6, 5, 25], 'Glass partition and hall door'],
  [35, [6.8, 5.5, 27.5], [16, 3.5, 15], 'Training hall: 16 seats in 4 rows of 4'],
  [39, [6.9, 5.5, 15.5], [18, 3.4, 20], "4' aisles on both sides of the rows"],
  [43, [8.6, 5.5, 2.5], [20, 3.2, 4], 'Clear walkway along the back windows'],
  [47, [22.8, 5.6, 2.2], [14, 3.4, 22], 'Back corner, looking towards the screen'],
  [51, [22.8, 5.5, 16], [12, 3.4, 24], "Right aisle, 4' wide"],
  [55, [19.4, 5.8, 30.6], [13, 3, 6], "Trainer's view of the class"],
  [59, [7.6, 5.3, 29], [3, 4.5, 34], 'Out through the hall door'],
  [63, [2.25, 5.3, 34.5], [2.25, 4.2, 10], "Toilet corridor, 4'6\" wide"],
  [67.5, [3.7, 5.3, 16.5], [0.6, 4.2, 11.2], 'Wash lobby with a shared 2-basin vanity'],
  [71.5, [1.8, 5.0, 9.9], [4.9, 3.7, 6.2], 'Separate Ladies and Gents WCs, each with its own door'],
  [74, [2.4, 13, 10.5], [3.2, 0, 7.5], 'Separate Ladies and Gents WCs, each with its own door'],
  [78, [6, 26, 15.5], [3.8, 0, 7.5], 'Wash block from above: 2 WCs + wash lobby off the corridor'],
  [81, [6.3, 25.5, 15.8], [3.8, 0, 7.5], '']
];
const DUR = K[K.length - 1][0];
const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
const ease = t => t * t * (3 - 2 * t);
function walkAt(time) {
  time = Math.max(0, Math.min(DUR - 0.0001, time));
  let i = 0; while (K[i + 1][0] <= time) i++;
  const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
  const u = (time - b[0]) / (c[0] - b[0]);
  const pos = [0, 1, 2].map(j => cr(a[1][j], b[1][j], c[1][j], d[1][j], u));
  const e = ease(u); const tgt = [0, 1, 2].map(j => b[2][j] + (c[2][j] - b[2][j]) * e);
  camera.fov = pos[1] > 9 ? 45 + 20 * Math.max(0, Math.min(1, (40 - pos[1]) / 34)) : 66; camera.updateProjectionMatrix();
  camera.position.set(...pos); camera.lookAt(...tgt); ceil.visible = pos[1] < 9.5;
  if (cap) cap.textContent = b[3] || '';
  renderer.render(scene, camera);
}
function viewAt(i) {
  const v = views[i]; camera.fov = v.fov; camera.updateProjectionMatrix();
  camera.position.copy(v.p); camera.lookAt(v.t); ceil.visible = v.ceiling;
  if (cap) cap.textContent = v.n; renderer.render(scene, camera);
}

/* ---------- sizing ---------- */
function size() { const w = box.clientWidth, h = CAP ? box.clientHeight : Math.round(w * 9 / 16); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
const ro = new ResizeObserver(() => { size(); redraw(); }); ro.observe(box);

/* ---------- interaction (page mode) ---------- */
let mode = 'view', cur = 0, t0 = 0, playing = false, yaw = 0, pitch = 0, drag = null;
function redraw() { if (mode === 'walk') walkAt(t0); else { viewAt(cur); if (yaw || pitch) look(); } }
function look() { const v = views[cur]; const dir = new THREE.Vector3().subVectors(v.t, v.p); const r = dir.length();
  const sph = new THREE.Spherical().setFromVector3(dir); sph.theta += yaw; sph.phi = Math.min(3, Math.max(0.15, sph.phi + pitch));
  if (cur === 0) { const off = new THREE.Vector3().setFromSpherical(new THREE.Spherical(r, Math.min(1.45, Math.max(0.3, Math.PI - sph.phi)), sph.theta + Math.PI)); camera.position.copy(v.t).add(off); camera.lookAt(v.t); }
  else { const tgt = new THREE.Vector3().setFromSpherical(sph).add(v.p); camera.position.copy(v.p); camera.lookAt(tgt); }
  renderer.render(scene, camera); }
Object.entries(mat).forEach(([k, m]) => { m.name = k; });
window.inst = {views, DUR, walkAt, viewAt, size, scene};
if (!CAP) {
  const btns = document.getElementById('views'), play = document.getElementById('play'), bar = document.getElementById('scrub');
  btns.innerHTML = views.map((v, i) => `<button data-i="${i}" aria-pressed="${i === 0}">${v.n}</button>`).join('');
  const setView = i => { mode = 'view'; cur = i; yaw = pitch = 0; playing = false; play.textContent = 'Play walkthrough'; btns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); cap.textContent = views[i].n; redraw(); };
  btns.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(+b.dataset.i); });
  let last = 0;
  const tick = ts => { if (!playing) return; const dt = last ? (ts - last) / 1000 : 0; last = ts; t0 += dt; if (t0 >= DUR) { t0 = DUR; playing = false; play.textContent = 'Replay walkthrough'; } bar.value = t0 / DUR * 1000; walkAt(t0); if (playing) requestAnimationFrame(tick); };
  play.addEventListener('click', () => { mode = 'walk'; btns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', false)); if (playing) { playing = false; play.textContent = 'Play walkthrough'; return; } if (t0 >= DUR) t0 = 0; playing = true; last = 0; play.textContent = 'Pause'; requestAnimationFrame(tick); });
  bar.addEventListener('input', () => { mode = 'walk'; playing = false; play.textContent = 'Play walkthrough'; t0 = bar.value / 1000 * DUR; walkAt(t0); });
  const c = renderer.domElement; c.style.touchAction = 'none'; c.style.cursor = 'grab';
  c.addEventListener('pointerdown', e => { if (mode !== 'view') return; drag = [e.clientX, e.clientY, yaw, pitch]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!drag) return; yaw = drag[2] - (e.clientX - drag[0]) * 0.005; pitch = drag[3] + (e.clientY - drag[1]) * 0.004 * (cur === 0 ? -1 : 1); look(); });
  c.addEventListener('pointerup', () => drag = null);
  size(); setView(0);
} else { size(); viewAt(0); window.capReady = true; }
}
