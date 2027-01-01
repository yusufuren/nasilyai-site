/* Bütün modeller kodla çizilir; dışarıdan model, doku ya da logo kullanılmaz. Birim: metre. */
const T = THREE;
const rnd = (s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296)(1453);

/* Ortak gökyüzü: gök kubbe, sis ve su yansıması aynı renkleri kullanır. */
const U = {
  uSun: { value: new T.Vector3(0.1, 0.12, -1).normalize() },
  uDusk: { value: 0 }, uTime: { value: 0 }, uLight: { value: 0.5 },
};
const SKY = /* glsl */`
uniform vec3 uSun; uniform float uDusk;
vec3 skyBase(vec3 d){
  float h=max(d.y,0.), az=dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5;
  vec3 hor=mix(mix(vec3(.50,.25,.25),vec3(1.10,.44,.12),az*az), mix(vec3(.20,.14,.26),vec3(.95,.24,.10),az*az), uDusk);
  vec3 mid=mix(mix(vec3(.24,.17,.36),vec3(.62,.21,.20),az), mix(vec3(.10,.09,.22),vec3(.42,.14,.22),az), uDusk);
  vec3 zen=mix(vec3(.04,.085,.30), vec3(.014,.022,.085), uDusk);
  vec3 c=mix(hor,mid,smoothstep(0.,.17,h)); c=mix(c,zen,smoothstep(.10,.50,h));
  float s=max(dot(d,uSun),0.);
  c+=vec3(1.,.48,.16)*(pow(s,14.)*.24+pow(s,120.)*.5)*mix(1.,.55,uDusk);
  return c;
}`;
function hook(m, frag) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 vOff; varying vec3 vW;')
      .replace('#include <fog_vertex>', 'vGlow=glow; vOff=transpose(mat3(viewMatrix))*mvPosition.xyz; vW=vOff+cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying vec3 vOff; varying vec3 vW; uniform float uLight;' + SKY)
      .replace('#include <emissivemap_fragment>', frag || 'totalEmissiveRadiance+=diffuseColor.rgb*vGlow*uLight;')
      .replace('#include <fog_fragment>', 'float fd=length(vOff); float ff=1.-exp(-fd*fd*1.15e-7-fd*.9e-4); gl_FragColor.rgb=mix(gl_FragColor.rgb, skyBase(normalize(vOff*vec3(1.,.5,1.)))*mix(vec3(1.),vec3(.52,.47,.78),smoothstep(300.,1500.,fd)*(1.-uDusk*.6)), ff);');
  };
  return m;
}
const MAT = hook(new T.MeshLambertMaterial({ vertexColors: true }));
const MAT2 = hook(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
MAT2.customProgramCacheKey = () => 'iki';

class Kit {
  constructor() { this.g = []; this.at = new T.Matrix4(); }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], glow = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]))), new T.Vector3(...(Array.isArray(s) ? s : [s, s, s])));
    g.applyMatrix4(m.premultiply(this.at));
    const n = g.attributes.position.count, c = new T.Color(color), col = new Float32Array(n * 3), gl = new Float32Array(n).fill(glow);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('glow', new T.BufferAttribute(gl, 1));
    this.g.push(g); return this;
  }
  box(w, h, d, color, x, y, z, r, glow) { return this.add(new T.BoxGeometry(w, h, d), color, [x, y, z], r, 1, glow); }
  cyl(a, b, h, color, x, y, z, seg = 16, r, glow) { return this.add(new T.CylinderGeometry(a, b, h, seg), color, [x, y, z], r, 1, glow); }
  dome(rad, color, x, y, z, sy = 1, seg = 20) { return this.add(new T.SphereGeometry(rad, seg, 10, 0, Math.PI * 2, 0, Math.PI / 2), color, [x, y, z], undefined, [1, sy, 1]); }
  mesh(mat = MAT, shadow = true) { const m = new T.Mesh(T.mergeGeometries(this.g), mat); m.castShadow = shadow; m.receiveShadow = shadow; return m; }
}

/* z boyunca uzanan, iki ucu yuvarlak plan kesiti */
function plan(len, w, t) { // t: 0 kıç, 1 baş -> yarım genişlik
  const a = Math.min(1, t / .16), b = Math.min(1, (1 - t) / .34);
  return w / 2 * Math.sqrt(1 - (1 - a) ** 2.4) ** .9 * (1 - (1 - b) ** 2.1);
}
function loft(len, w, levels, n = 40, capTop = true) { // levels: [y(t), genişlik çarpanı]
  const P = [], tri = (a, b, c) => P.push(...a, ...b, ...c);
  const pt = (i, l, s) => { const t = i / n; return [s * plan(len, w, t) * l[1], typeof l[0] === 'function' ? l[0](t) : l[0], len / 2 - t * len]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < levels.length - 1; k++) for (const s of [1, -1]) {
      const a = pt(i, levels[k], s), b = pt(i + 1, levels[k], s), c = pt(i + 1, levels[k + 1], s), d = pt(i, levels[k + 1], s);
      if (s > 0) { tri(a, b, c); tri(a, c, d); } else { tri(a, c, b); tri(a, d, c); }
    }
    if (capTop) { const l = levels[levels.length - 1], a = pt(i, l, 1), b = pt(i + 1, l, 1), c = pt(i + 1, l, -1), d = pt(i, l, -1); tri(a, b, c); tri(a, c, d); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
function bayrak(k, x, y, z, s, ry = 0) {
  const w = 3 * s, h = 2 * s, g = new T.PlaneGeometry(w, h, 10, 1), p = g.attributes.position;
  const dal = X => Math.sin((X / w + .5) * 7) * .13 * w * (X / w + .5) * .6;
  for (let i = 0; i < p.count; i++) p.setZ(i, dal(p.getX(i)));
  g.computeVertexNormals(); k.add(g, '#d3101c', [x, y, z], [0, ry, 0], 1, .35);
  const ay = new T.Shape(); ay.absarc(0, 0, .5 * s, .55, Math.PI * 2 - .55, false); ay.absarc(.125 * s, 0, .4 * s, Math.PI * 2 - .72, .72, true);
  const yil = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = (i % 2 ? .1 : .25) * s; yil[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  for (const f of [1, -1]) for (const [sh, ox] of [[ay, -.5 * s], [yil, .17 * s]]) {
    const q = new T.ShapeGeometry(sh, 12); const a = q.attributes.position;
    for (let i = 0; i < a.count; i++) { a.setX(i, a.getX(i) + ox); a.setZ(i, dal(a.getX(i)) + f * .05 * s); }
    k.add(q, '#ffffff', [x, y, z], [0, ry, 0], 1, .4);
  }
}
function insan(k, x, y, z, c) {
  k.cyl(.24, .3, 1.25, c, x, y + .62, z, 7); k.add(new T.SphereGeometry(.2, 7, 6), '#c99370', [x, y + 1.46, z]);
  k.add(new T.SphereGeometry(.21, 7, 5, 0, 6.3, 0, 1.5), '#241a16', [x, y + 1.5, z]);
}

/* Klasik iki katlı şehir vapuru. Gerçek bir işletmenin adı, arması ya da renk düzeni değildir. */
function vapur() {
  const k = new Kit(), L = 58, W = 12.5, sheer = t => 2.5 + 1.5 * Math.max(0, (t - .55) / .45) ** 2 + .25 * Math.max(0, (.2 - t) / .2);
  k.add(loft(L, W, [[-1.4, .6], [.35, .9]], 40, false), '#7c2318');
  k.add(loft(L, W, [[.35, .9], [t => sheer(t) - .55, .985]], 40, false), '#1d1b1e');
  k.add(loft(L, W, [[t => sheer(t) - .55, 1.0], [t => sheer(t) + .55, 1.01]], 40, false), '#f3e9d6');
  k.add(loft(L * .985, W * .97, [[t => sheer(t) - .1, 1], [sheer, 1]]), '#9a6b42');
  k.add(loft(L * 1.006, W * 1.012, [[t => sheer(t) - .62, 1], [t => sheer(t) - .44, 1]], 40), '#e8692c');
  const kat = (z0, z1, w, y, h, c) => k.box(w, h, z0 - z1, c, 0, y + h / 2, (z0 + z1) / 2);
  const KREM = '#f5ecdb', AHS = '#8a5631', CAM = '#ffab4f';
  // birinci kat
  kat(15, -15, 9.6, 2.5, 3.1, KREM); k.cyl(4.8, 4.8, 3.1, KREM, 0, 4.05, -15, 24);
  kat(15.05, -15, 9.7, 2.5, .8, AHS); k.cyl(4.85, 4.85, .8, AHS, 0, 2.9, -15, 24);
  for (let i = 0; i < 15; i++) for (const s of [1, -1]) {
    const z = 13.4 - i * 2; k.box(.1, 1.35, 1.35, '#3b2a20', s * 4.82, 4.35, z); k.box(.14, 1.15, 1.15, CAM, s * 4.83, 4.35, z, 0, 1.25);
  }
  for (let i = -3; i <= 3; i++) { const a = i * .36; k.box(1.2, 1.15, .14, CAM, Math.sin(a) * 4.82, 4.35, -15 - Math.cos(a) * 4.82, [0, -a, 0], 1.25); }
  for (const x of [-2.6, 0, 2.6]) { k.box(1.5, x ? 1.2 : 2.3, .12, x ? CAM : '#5d3820', x, x ? 4.35 : 3.75, 15.06, 0, x ? 1.25 : 0); }
  // ikinci kat döşemesi: kıçta açık güverte
  const oval = (len, w, y, h, c, zc) => { const g = loft(len, w, [[0, 1], [h, 1]]); k.add(g, c, [0, y, zc]); k.add(loft(len, w, [[0, 0], [0, 1]], 40, false), c, [0, y, zc]); };
  oval(50, 11.6, 5.6, .28, '#fff7ea', 0); k.add(loft(49, 11.2, [[5.9, 1], [5.92, 1]]), '#a87850');
  kat(6, -12.5, 8.2, 5.9, 2.75, KREM); k.cyl(4.1, 4.1, 2.75, KREM, 0, 7.27, -12.5, 24);
  kat(6.05, -12.5, 8.3, 5.9, .7, AHS); k.cyl(4.15, 4.15, .7, AHS, 0, 6.25, -12.5, 24);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) {
    const z = 4.6 - i * 2; k.box(.1, 1.3, 1.5, '#3b2a20', s * 4.12, 7.55, z); k.box(.14, 1.1, 1.3, CAM, s * 4.13, 7.55, z, 0, 1.25);
  }
  for (let i = -3; i <= 3; i++) { const a = i * .38; k.box(1.1, 1.1, .14, CAM, Math.sin(a) * 4.12, 7.55, -12.5 - Math.cos(a) * 4.12, [0, -a, 0], 1.25); }
  for (const x of [-2.5, 2.5]) k.box(1.7, 1.15, .12, CAM, x, 7.5, 6.06, 0, 1.25);
  k.box(1.7, 2.1, .12, '#5d3820', 0, 7.0, 6.06);
  oval(43, 10.6, 8.7, .25, '#fff7ea', -1); // tente
  // direkler ve korkuluk
  const ray = (y, len, w, zc, n, h) => {
    for (let i = 0; i <= n; i++) { const t = i / n, x = plan(len, w, t), z = zc + len / 2 - t * len; for (const s of [1, -1]) k.box(.09, h, .09, '#fffaf0', s * x, y + h / 2, z); }
    for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const t = i / n, u = (i + 1) / n, x0 = s * plan(len, w, t), x1 = s * plan(len, w, u), z0 = zc + len / 2 - t * len, z1 = zc + len / 2 - u * len, d = Math.hypot(x1 - x0, z1 - z0);
      for (const f of [1, .66, .33]) k.box(f === 1 ? .12 : .05, f === 1 ? .1 : .05, d, f === 1 ? AHS : '#fffaf0', (x0 + x1) / 2, y + h * f, (z0 + z1) / 2, [0, Math.atan2(x1 - x0, z1 - z0), 0]);
    }
  };
  ray(5.9, 49, 11.1, 0, 30, 1.05);
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const z = 17.5 - i * 5; k.box(.14, 2.8, .14, '#fffaf0', s * plan(49, 11, (24.5 - z) / 49) * .97, 7.3, z); k.box(.14, 3.1, .14, '#fffaf0', s * plan(56, 12, (28 - z) / 56) * .95, 4.05, z); }
  // açık güverte: banklar ve yolcular
  for (const z of [8.5, 11, 13.5, 16, 18.3]) for (const s of [1, -1]) { k.box(2.9, .12, .75, AHS, s * 2.3, 6.4, z); k.box(2.9, .6, .1, AHS, s * 2.3, 6.75, z - .36); }
  const R = ['#c8452e', '#2f5d7c', '#e2b04a', '#44604a', '#7b4a6b', '#dbd2c3', '#2b2a30'];
  for (let i = 0; i < 26; i++) insan(k, (rnd() * 2 - 1) * 3.6, 5.95, 8 + rnd() * 12.5, R[i % 7]);
  for (let i = 0; i < 8; i++) insan(k, (rnd() * 2 - 1) * 3.2, 2.6, 17 + rnd() * 8, R[(i + 3) % 7]);
  for (const z of [18, 21, 24]) for (const s of [1, -1]) { k.box(2.4, .12, .8, '#6e4326', s * 2, 3.1, z); k.box(2.4, .55, .1, '#6e4326', s * 2, 3.4, z + .38); }
  for (let i = 0; i < 9; i++) k.box(.05, .03, 42, '#e4d5bd', -4 + i, 8.96, -1);
  for (let i = 0; i < 11; i++) k.box(10 - Math.max(0, i - 7) * 1.1, .05, .09, '#dccbb0', 0, 8.97, 12 - i * 3.2);
  // kaptan köşkü
  k.box(5.2, 2.5, 4.4, KREM, 0, 10.2, -12); k.box(5.3, .8, 4.5, AHS, 0, 9.35, -12); k.box(6.2, .22, 5.6, '#fff7ea', 0, 11.55, -12);
  for (const x of [-1.7, 0, 1.7]) { k.box(1.4, 1, .1, CAM, x, 10.6, -14.22, 0, 1); k.box(1.4, 1, .1, CAM, x, 10.6, -9.78, 0, 1); }
  for (const s of [1, -1]) for (const z of [-13.2, -11]) k.box(.1, 1, 1.6, CAM, s * 2.62, 10.6, z, 0, 1);
  // baca
  const bz = -2.5, br = [.1, 0, 0];
  const baca = (a, b, h, c, y) => k.add(new T.CylinderGeometry(a, b, h, 28), c, [0, y, bz + (y - 9) * .1], br, [1, 1, 1.45]);
  baca(1.62, 1.72, 4.2, '#e8692c', 11); baca(1.66, 1.68, .55, '#fff3df', 12.5); baca(1.6, 1.62, 1.15, '#1f1b18', 13.6); baca(1.72, 1.72, .18, '#1f1b18', 14.15);
  k.cyl(.12, .12, 4, '#c9b79a', 1.5, 11, bz + 2.1, 8); k.cyl(.35, .35, 1, '#f3e9d6', -2.6, 9.4, 1, 10); k.cyl(.35, .35, 1, '#f3e9d6', 2.6, 9.4, 1, 10);
  // filika ve can simitleri
  for (const s of [1, -1]) for (const z of [3.5, 9]) { k.add(loft(4.8, 1.7, [[-.5, .5], [.35, 1]], 14), '#e8692c', [s * 4.1, 9.65, z]); k.add(loft(4.5, 1.5, [[.35, 1], [.6, .8]], 12), '#fff3df', [s * 4.1, 9.65, z]); k.box(.1, 1.1, .1, '#fff', s * 4.1, 9.3, z - 1.6); k.box(.1, 1.1, .1, '#fff', s * 4.1, 9.3, z + 1.6); }
  for (const s of [1, -1]) for (const z of [20, 12, -18]) k.add(new T.TorusGeometry(.42, .13, 8, 16), '#ef6a2b', [s * plan(49, 11.3, (24.5 - z) / 49), 6.45, z], [0, Math.PI / 2, 0]);
  // direkler, fenerler
  k.cyl(.1, .16, 8.5, '#d9c9ac', 0, 13, -16, 8); k.box(3, .1, .1, '#d9c9ac', 0, 15.2, -16); k.cyl(.08, .12, 6, '#d9c9ac', 0, 11.8, 14, 8);
  k.add(new T.SphereGeometry(.22, 8, 8), '#fff2cf', [0, 17.3, -16], 0, 1, 3); k.add(new T.SphereGeometry(.2, 8, 8), '#fff2cf', [0, 14.9, 14], 0, 1, 3);
  for (const s of [1, -1]) k.add(new T.SphereGeometry(.24, 8, 8), s > 0 ? '#2bff8a' : '#ff3a2a', [s * 3.2, 11, -12], 0, 1, 3);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.add(new T.SphereGeometry(.13, 6, 6), '#ffd9a0', [s * plan(43, 10.4, (i + 1) / 10), 8.62, 20.5 - (i + 1) * 4.3], 0, 1, 2.6);
  k.cyl(.07, .07, 4.4, '#d9c9ac', 0, 7.9, 24.6, 8, [.25, 0, 0]);
  const body = k.mesh(MAT), f = new Kit(); bayrak(f, 0, 0, 0, 1.15, 0);
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 440; const q = tc.getContext('2d'); q.fillStyle = '#e8692c'; q.fillRect(0, 0, 512, 440); q.fillStyle = '#1f1b18'; q.font = '800 190px Inter,Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('NASIL', 256, 124, 480); q.fillText('YAI?', 256, 324, 480);
  const tx = new T.CanvasTexture(tc); tx.colorSpace = T.SRGBColorSpace; const lev = new T.Mesh(new T.PlaneGeometry(7.6, 6.6), new T.MeshLambertMaterial({ map: tx, fog: false })); lev.rotation.x = -Math.PI / 2; lev.position.set(0, 9.02, 15); lev.receiveShadow = true;
  const fl = f.mesh(MAT2); fl.position.set(.2, 9.1, 26.9); fl.rotation.y = -Math.PI / 2 + .25;
  const g = new T.Group(); g.add(body, fl, lev); g.bayrak = fl; return g;
}

/* Kız Kulesi: kule, alt yapı, duvarlı adacık */
function kizKulesi() {
  const k = new Kit(), TAS = '#d9c3a0', TAS2 = '#c4a983', KUR = '#4d535c', BEY = '#f0e4cf', CAM = '#ff9f45';
  // kayalık ve rıhtım
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 21 + rnd() * 3.5; k.add(new T.IcosahedronGeometry(1.6 + rnd() * 1.8, 0), ['#5b5148', '#6d6156', '#4a433d'][i % 3], [Math.cos(a) * r, .2 + rnd() * .5, Math.sin(a) * r * .8], [rnd() * 3, rnd() * 3, 0]); }
  k.add(new T.CylinderGeometry(20, 21, 3, 10), TAS2, [0, 1.6, 0], [0, .3, 0], [1, 1, .8]); k.add(new T.CylinderGeometry(20.3, 20.3, .4, 10), TAS, [0, 3.2, 0], [0, .3, 0], [1, 1, .8]);
  const pencere = (x, y, z, ry, w = 1, h = 2, g = 1.5) => {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
    k.add(new T.ShapeGeometry(s, 8), '#2c211b', [x - Math.sin(ry) * -.03, y - .15, z + Math.cos(ry) * .03], [0, ry, 0], [1.35, 1.16, 1]); k.add(new T.ShapeGeometry(s, 8), CAM, [x + Math.sin(ry) * .1, y, z + Math.cos(ry) * .1], [0, ry, 0], 1, g);
  };
  const duvar = (w, d, h, y, c, ox = 0, oz = 0) => k.box(w, h, d, c, ox, y + h / 2, oz);
  // alt bina
  duvar(21, 15, 6.4, 3.3, TAS, 2.5, 0); duvar(21.8, 15.8, .5, 9.5, BEY, 2.5, 0);
  for (let i = 0; i < 6; i++) { const x = -6 + i * 3.4; for (const s of [1, -1]) { pencere(x, 5, s * 7.52, s > 0 ? 0 : Math.PI, 1.3, 2.9); } }
  for (let i = 0; i < 4; i++) { const z = -4.8 + i * 3.2; pencere(13.02, 5, z, Math.PI / 2, 1.3, 2.9); pencere(-8.02, 5, z, -Math.PI / 2, 1.3, 2.9); }
  const cati = (w, d, h, y, ox, c) => { const g = new T.CylinderGeometry(.35, .7071, h, 4, 1); g.rotateY(Math.PI / 4); k.add(g, c, [ox, y + h / 2, 0], 0, [w, 1, d]); };
  cati(21.8, 15.8, 2, 10, 2.5, '#9c4a2c');
  // kule gövdesi
  duvar(9.2, 9.2, 21, 3.3, BEY, -2, 0); for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(.9, 21, .9, TAS, -2 + sx * 4.45, 13.8, sz * 4.45);
  for (const y of [13.2, 18.6]) { k.box(9.7, .35, 9.7, TAS, -2, y, 0); for (const o of [-2, 2]) { pencere(-2 + o, y + 1, 4.62, 0, 1.15, 2.7); pencere(-2 + o, y + 1, -4.62, Math.PI, 1.15, 2.7); pencere(2.62, y + 1, -o, Math.PI / 2, 1.15, 2.7); pencere(-6.62, y + 1, o, -Math.PI / 2, 1.15, 2.7); } }
  // şerefe (çıkmalı balkon)
  for (let i = 0; i < 4; i++) k.box(9.6 + i * .7, .35, 9.6 + i * .7, TAS, -2, 23.2 + i * .35, 0);
  k.box(12.4, .3, 12.4, BEY, -2, 24.7, 0);
  for (let i = 0; i <= 12; i++) for (const s of [1, -1]) { const o = -6 + i; k.box(.12, 1.2, .12, '#e9dcc4', -2 + o, 25.4, s * 6); k.box(.12, 1.2, .12, '#e9dcc4', -2 + s * 6, 25.4, o); }
  for (const s of [1, -1]) { k.box(12.2, .16, .2, BEY, -2, 26, s * 6); k.box(.2, .16, 12.2, BEY, -2 + s * 6, 26, 0); }
  // camlı köşk, kubbe, alem, bayrak
  k.cyl(4, 4, 5.2, BEY, -2, 27.4, 0, 8, [0, .3927, 0]);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; pencere(-2 + Math.sin(a) * 3.72, 25.7, Math.cos(a) * 3.72, a, 1.7, 3.5, 2.2); }
  k.cyl(4.7, 4.4, .45, TAS, -2, 30.1, 0, 8, [0, .3927, 0]);
  k.add(new T.LatheGeometry([[4.5, 0], [4.35, .9], [3.9, 2], [3, 3.1], [1.9, 3.9], [1, 4.6], [.62, 5.6], [.5, 7], [.18, 9.5], [0, 10]].map(p => new T.Vector2(...p)), 24), KUR, [-2, 30.3, 0]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.box(.1, .1, .1, KUR, -2 + Math.cos(a), 31, Math.sin(a)); }
  k.cyl(.07, .09, 7, '#d9b45a', -2, 42.8, 0, 8); k.add(new T.SphereGeometry(.34, 10, 8), '#e2b95b', [-2, 40.2, 0]);
  // iskele, fenerler, ağaç
  k.box(5, .5, 12, '#7a563a', 5, 1.9, 21); for (const x of [3, 7]) for (const z of [17, 22, 26]) k.cyl(.25, .25, 4, '#4d3828', x, 1, z, 8);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .5, x = Math.cos(a) * 18.5, z = Math.sin(a) * 14.6; k.cyl(.08, .1, 3, '#2a2724', x, 4.9, z, 6); k.add(new T.SphereGeometry(.34, 8, 8), '#ff9f42', [x, 6.5, z], 0, 1, 2.6); }
  const body = k.mesh(MAT), f = new Kit(); bayrak(f, 0, 0, 0, 1.5); const fl = f.mesh(MAT2); fl.position.set(.4, 44.8, 0);
  const g = new T.Group(); g.add(body, fl); g.bayrak = fl; return g;
}

/* ---- şehir ---- */
const tepe = (x, z) => { // arazi yüksekliği
  const b = (cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
  return b(-330, -1950, 230, 52) + b(-620, -1800, 260, 46) + b(40, -2260, 230, 70) + b(-120, -2150, 200, 40) + b(410, -1990, 190, 66) + b(820, -1800, 260, 80) + b(300, -2900, 400, 60);
};
function cami(k, x, z, s, min, c = '#cbb79a') {
  const y = tepe(x, z) - 2, K = '#565d68'; k.at.makeTranslation(x, y, z).multiply(new T.Matrix4().makeScale(s, s, s));
  k.box(40, 15, 40, c, 0, 7.5, 0); k.box(30, 8, 30, c, 0, 19, 0);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { k.cyl(3, 3.3, 9, c, a * 13.5, 20, b * 13.5, 8); k.dome(3.5, K, a * 13.5, 24.5, b * 13.5, 1.1, 10); k.dome(5, K, a * 15, 15, b * 15, .8, 10); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.dome(10.5, K, Math.sin(a) * 10, 19, Math.cos(a) * 10, .8, 14); }
  k.cyl(11, 11.4, 5, c, 0, 25, 0, 24); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; k.box(1.1, 2.6, .5, '#ff9a3c', Math.sin(a) * 11.2, 25.2, Math.cos(a) * 11.2, [0, a, 0], 1.6); }
  k.dome(11.4, K, 0, 27.4, 0, .86, 28); k.cyl(.12, .3, 5, '#e2b95b', 0, 39, 0, 6);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) k.box(1.6, 3, .4, '#ff9a3c', -15 + i * 4.3, 4 + j * 4.4, 20.1, 0, 1.1);
  for (const [mx, mz, h] of min) { k.cyl(1.5, 1.9, h, c, mx, h / 2, mz, 12); for (const f of [.62, .8]) { k.cyl(2.7, 1.6, 1.8, c, mx, h * f, mz, 12); k.cyl(2.75, 2.75, .7, '#ffdda2', mx, h * f + 1.2, mz, 12, 0, 1.3); } k.add(new T.ConeGeometry(1.75, 12, 12), K, [mx, h + 6, mz]); }
  k.at.identity();
}
function sehir() {
  const g = new T.Group(), k = new Kit();
  // arazi
  const arazi = (x0, x1, z0, z1, n, m, kiyi) => {
    const p = new T.PlaneGeometry(x1 - x0, z1 - z0, n, m); p.rotateX(-Math.PI / 2); p.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, kiyi(x, z) ? 2 + tepe(x, z) : -6); }
    p.computeVertexNormals(); k.add(p, '#4c4a34');
  };
  const SOL = (x, z) => z < -1600 - Math.max(0, (-x - 60) * -.18) - Math.max(0, x - 90) * 1.5 && x < 330, SAG = (x, z) => x > 330 - (z + 1700) * .12 && z < -1480 + (x < 420 ? -(420 - x) * 2 : 0);
  arazi(-1500, 330, -3000, -1560, 90, 60, SOL); arazi(300, 1900, -3000, -1300, 70, 60, SAG);
  // yapılar (tek çizimde)
  const list = [], dolu = [[-330, -1950, 75], [-620, -1850, 95], [70, -1735, 55], [40, -2260, 90], [410, -1990, 22], [0, -1640, 60], [-250, -1700, 110]];
  const koy = (x, z) => { for (const [a, b, r] of dolu) if (Math.hypot(x - a, z - b) < r) return; const w = 7 + rnd() * 9, h = 7 + rnd() ** 1.6 * 12; list.push([x, tepe(x, z), z, w, h, 9 + rnd() * 10, rnd()]); };
  for (let i = 0; i < 3600; i++) { const x = -1400 + rnd() * 1700, z = -1625 - rnd() ** 1.25 * 1000; if (SOL(x, z + 14)) koy(x, z); }
  for (let i = 0; i < 2200; i++) { const x = 330 + rnd() * 1300, z = -1500 - rnd() ** 1.2 * 1000; if (SAG(x, z + 14)) koy(x, z); }
  const bg = new T.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0); bg.setAttribute('glow', new T.BufferAttribute(new Float32Array(bg.attributes.position.count), 1));
  const bm = hook(new T.MeshLambertMaterial(), `
    vec3 an=abs(normalize(cross(dFdx(vW),dFdy(vW)))); float top=step(.6,an.y); vec2 q=vec2(an.x>an.z?vW.z:vW.x,vW.y)/vec2(2.5,2.9); vec2 c=floor(q), f=fract(q);
    float rr=fract(sin(dot(c,vec2(12.98,78.23))+floor(vW.x*.04)*3.1)*43758.5); float fw=clamp(1.-length(fwidth(q))*1.1,0.,1.);
    float w=step(.24,f.x)*step(f.x,.76)*step(.25,f.y)*step(f.y,.78)*(1.-top); float on=step(1.-.10-.30*uDusk,rr);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*w*fw),vec3(.34,.12,.06),top);
    totalEmissiveRadiance+=mix(vec3(1.,.36,.08),vec3(1.,.62,.28),fract(rr*7.))*(w*on*fw+.13*on*(1.-fw)*(1.-top))*uLight*(.35+.65*fract(rr*31.));`); bm.customProgramCacheKey = () => 'bina';
  const im = new T.InstancedMesh(bg, bm, list.length), m4 = new T.Matrix4(), RENK = ['#d8c4a4', '#c9a77f', '#b98f6c', '#dccdb4', '#a97e63', '#c7b79d', '#b56f4e'].map(c => new T.Color(c));
  list.forEach((b, i) => { m4.makeScale(b[3], b[4] + 6, b[5]).setPosition(b[0], b[1] - 4, b[2]); im.setMatrixAt(i, m4); im.setColorAt(i, RENK[b[6] * 7 | 0]); }); im.frustumCulled = false; g.add(im);
  // büyük camiler: konum ve silüet gerçeğe benzer, ayrıntı temsilîdir
  cami(k, -330, -1950, 1.5, [[-27, 24, 58], [27, 24, 58], [-27, -24, 58], [27, -24, 58]], '#c78f6c');
  cami(k, -620, -1850, 1.45, [[-24, 24, 66], [24, 24, 66], [-24, -24, 66], [24, -24, 66], [-24, 62, 58], [24, 62, 58]], '#c9c2b6');
  cami(k, 70, -1740, 1.05, [[-24, 20, 56], [24, 20, 56]], '#cbb694');
  cami(k, 40, -2260, 1.9, [[-25, 24, 66], [25, 24, 66], [-25, -24, 54], [25, -24, 54]], '#d2c3a6');
  // Galata Kulesi
  { const x = 410, z = -1990, y = tepe(x, z) - 2; k.cyl(11, 12, 62, '#cbb28b', x, y + 31, z, 24); k.cyl(13, 12, 3, '#b79d78', x, y + 62, z, 24); k.cyl(11, 11, 12, '#d8c19b', x, y + 69, z, 24);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.box(3, 6, 1, '#ff9a3c', x + Math.sin(a) * 10.8, y + 69, z + Math.cos(a) * 10.8, [0, a, 0], 1.8); }
    k.add(new T.ConeGeometry(13, 30, 24), '#4d545f', [x, y + 90, z]); k.cyl(.2, .5, 8, '#e2b95b', x, y + 108, z, 6); }
  // Galata Köprüsü
  k.box(330, 5, 22, '#8d8478', 290, 9, -2010, [0, -.1, 0]); for (let i = 0; i < 16; i++) { k.box(4, 10, 16, '#6d655b', 140 + i * 20, 3, -2026 + i * 2); k.add(new T.SphereGeometry(1.4, 6, 6), '#ff9a3c', [140 + i * 20, 17, -2014 + i * 2], 0, 1, 2.6); }
  // Sarayburnu ağaçları
  for (let i = 0; i < 420; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 150, x = -250 + Math.cos(a) * r * 1.5, z = -1715 + Math.sin(a) * r * .6; if (x > -75 || z > -1612) continue; k.add(new T.IcosahedronGeometry(6 + rnd() * 5, 0), ['#39422a', '#46502f', '#2f3a29'][i % 3], [x, tepe(x, z) + 5, z], [rnd() * 3, 0, 0], [1, 1.25, 1]); }
  for (let i = 0; i < 5; i++) { k.box(16, 14, 14, '#cdbb9a', -330 + i * 36, tepe(-330 + i * 36, -1740) + 14, -1740); k.dome(7, '#565d68', -330 + i * 36, tepe(-330 + i * 36, -1740) + 21, -1740, .8, 12); }
  k.box(9, 34, 9, '#d8c8a8', -235, tepe(-235, -1745) + 20, -1745); k.add(new T.ConeGeometry(6.4, 18, 8), '#565d68', [-235, tepe(-235, -1745) + 46, -1745]);
  // rıhtım boyunca lambalar
  for (let i = 0; i < 60; i++) k.add(new T.SphereGeometry(1.1, 6, 6), '#ff9a3c', [-700 + i * 13.5, 8, -1603], 0, 1, 2.6);
  g.add(k.mesh(MAT, false));
  // 15 Temmuz Şehitler Köprüsü yerine genel bir Boğaz asma köprüsü silüeti (kuzeyde)
  const b = new Kit(); for (const x of [0, 1070]) for (const s of [1, -1]) { b.box(6, 165, 8, '#8c8f98', x, 82, s * 16); for (const y of [60, 110, 160]) b.box(5, 5, 32, '#8c8f98', x, y, 0); }
  b.box(1700, 4, 34, '#7b7e88', 535, 64, 0);
  for (const s of [1, -1]) for (let i = 0; i < 48; i++) { const f = t => 68 + 95 * (2 * t - 1) ** 2, t = i / 48, u = (i + 1) / 48, a = [t * 1070, f(t)], c = [u * 1070, f(u)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); b.box(d, 1.3, 1.3, '#a9acb6', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, s * 16, [0, 0, Math.atan2(c[1] - a[1], c[0] - a[0])]); b.box(.5, f(t) - 64, .5, '#8c8f98', a[0], (f(t) + 64) / 2, s * 16); b.add(new T.SphereGeometry(1.5, 5, 4), '#7fb4ff', [a[0], f(t) + 1, s * 16], 0, 1, 2.6); }
  const br = b.mesh(MAT, false); br.position.set(1500, 0, -1500); br.rotation.y = -1.15; g.add(br);
  return g;
}
function iskele() {
  const k = new Kit(), A = '#8a5631', KR = '#f5ecdb';
  k.box(120, 4, 46, '#8f8273', 0, .8, -1622); k.box(44, .5, 20, '#7a563a', 0, 2.9, -1594); for (let i = 0; i < 8; i++) for (const z of [-1586, -1600]) k.cyl(.5, .5, 7, '#3c2c20', -20 + i * 5.7, .5, z, 8);
  k.box(38, 8, 14, KR, 0, 6.8, -1616); k.box(38.4, 1.4, 14.4, A, 0, 3.6, -1616); k.box(42, .6, 18, '#fff7ea', 0, 11, -1616);
  const c = new T.CylinderGeometry(.3, .7071, 4.5, 4, 1); c.rotateY(Math.PI / 4); k.add(c, '#9c4a2c', [0, 13.5, -1616], 0, [42, 1, 18]);
  for (let i = 0; i < 9; i++) k.box(2.6, i === 4 ? 5.4 : 3.6, .3, i === 4 ? '#5d3820' : '#ffab4f', -16 + i * 4, i === 4 ? 5.6 : 6.6, -1608.9, 0, i === 4 ? 0 : 1.4);
  for (const s of [1, -1]) { k.cyl(3, 3.2, 14, KR, s * 21, 9.500, -1616, 12); k.dome(3.6, '#565d68', s * 21, 16.500, -1616, 1.1, 16); k.cyl(.1, .15, 4, '#e2b95b', s * 21, 22, -1616, 6); }
  for (let i = 0; i < 10; i++) { const x = -52 + i * 11.5; k.cyl(.14, .2, 6, '#2a2724', x, 5.6, -1602, 6); k.add(new T.SphereGeometry(.7, 8, 8), '#ff9f42', [x, 9, -1602], 0, 1, 2.6); }
  for (let i = 0; i < 40; i++) insan(k, (rnd() * 2 - 1) * 40, 2.9, -1600 - rnd() * 4, ['#c8452e', '#2f5d7c', '#e2b04a', '#44604a', '#2b2a30'][i % 5]);
  return k.mesh(MAT);
}

/* ---- denizdekiler ---- */
function yukGemisi() {
  const k = new Kit(), L = 120, W = 19, R = ['#a8452c', '#2f5d7c', '#c98d2f', '#4d6b52', '#8d8478', '#6b3f4f'];
  k.add(loft(L, W, [[-2, .8], [1.4, .95]], 40, false), '#6e1f16'); k.add(loft(L, W, [[1.4, .95], [t => 8 + 3 * Math.max(0, (t - .8) / .2), 1]], 40), '#24303a'); k.add(loft(L * 1.003, W * 1.006, [[6.6, 1], [7.1, 1]], 40, false), '#e9dcc4');
  for (let i = 0; i < 9; i++) for (let j = -1; j <= 1; j++) { const n = 2 + (rnd() * 3 | 0); for (let h = 0; h < n; h++) k.box(5, 2.5, 7.4, R[rnd() * 6 | 0], j * 5.3, 9.6 + h * 2.6, 26 - i * 8.2); }
  k.box(15, 17, 10, '#efe5d3', 0, 16, 44); k.box(19, 3, 7, '#efe5d3', 0, 25, 43); for (let i = 0; i < 6; i++) k.box(2, 1.4, .2, '#ffab4f', -7.5 + i * 3, 25.4, 39.4, 0, 1.4);
  for (let y = 0; y < 4; y++) for (let i = 0; i < 4; i++) { k.box(.2, 1.3, 1.3, '#ffab4f', 7.56, 11 + y * 3.2, 41 + i * 2, 0, 1.1); k.box(.2, 1.3, 1.3, '#ffab4f', -7.56, 11 + y * 3.2, 41 + i * 2, 0, 1.1); }
  k.cyl(2, 2.3, 8, '#35302c', 0, 29, 49, 14); k.cyl(.2, .3, 12, '#d9c9ac', 0, 17, -50, 8); k.add(new T.SphereGeometry(.7, 8, 8), '#fff2cf', [0, 23, -50], 0, 1, 3);
  return k.mesh(MAT);
}
function sandal() {
  const k = new Kit(); k.add(loft(11, 3.8, [[-.5, .5], [.7, .9], [t => 1.5 + 1.1 * Math.max(0, (t - .5) * 2) ** 2, 1]], 20), '#2c7f96'); k.add(loft(11.1, 3.9, [[t => 1.25 + 1.1 * Math.max(0, (t - .5) * 2) ** 2, 1], [t => 1.6 + 1.1 * Math.max(0, (t - .5) * 2) ** 2, 1.02]], 20), '#fff3df');
  k.box(2.1, 2, 2.4, '#f5ecdb', 0, 2.6, .6); k.box(2.6, .2, 3, '#e8692c', 0, 3.7, .6); k.box(1.5, .8, .1, '#ffab4f', 0, 2.9, -.65, 0, 1.4); k.cyl(.06, .08, 4, '#d9c9ac', 0, 4.6, 2, 6); k.add(new T.SphereGeometry(.3, 8, 8), '#fff0c4', [0, 6.7, 2], 0, 1, 6);
  insan(k, .5, 1.6, 3.2, '#d8a72e'); insan(k, -.6, 1.6, -2.6, '#2b2a30'); k.cyl(.03, .05, 6, '#3c2c20', -1.6, 4, -3.6, 5, [.5, 0, .9]);
  const m = k.mesh(MAT); m.scale.setScalar(1.35); return m;
}
function samandira(c) {
  const k = new Kit(); k.cyl(2, 2.3, 1.6, c, 0, .5, 0, 16); k.cyl(.62, .8, 3.9, c, 0, 3.2, 0, 12); k.cyl(.7, .76, .9, '#fff3df', 0, 3.1, 0, 12); for (let i = 0; i < 4; i++) { const a = i * 1.5708; k.box(.14, 4.2, .14, c, Math.cos(a) * 1.05, 3.2, Math.sin(a) * 1.05, [-Math.sin(a) * .2, 0, Math.cos(a) * .2]); } k.cyl(.95, .95, .16, c, 0, 5.1, 0, 12); k.cyl(.5, .5, 1, '#2a2724', 0, 5.6, 0, 8); k.add(new T.SphereGeometry(.55, 10, 8), c, [0, 6.5, 0], 0, 1, 7);
  const m = k.mesh(MAT); m.scale.setScalar(1.15); return m;
}
function simitGeo() {
  const k = new Kit(), g = new T.TorusGeometry(2.7, .82, 12, 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y), b = Math.atan2(z, r - 2.7), t = .82 + .16 * Math.sin(b * 2 + a * 9), R = 2.7 + Math.cos(b) * t; p.setXYZ(i, Math.cos(a) * R, Math.sin(a) * R, Math.sin(b) * t); }
  g.computeVertexNormals(); k.add(g, '#e07a1f', [0, 0, 0], 0, 1, .7);
  for (let i = 0; i < 130; i++) { const a = rnd() * 6.283, b = rnd() * 6.283, t = .9 + .16 * Math.sin(b * 2 + a * 9), R = 2.7 + Math.cos(b) * t; k.add(new T.BoxGeometry(.17, .15, .15), '#ffe7b5', [Math.cos(a) * R, Math.sin(a) * R, Math.sin(b) * t], [0, 0, a], [1.5, 1, 1], .7); }
  return T.mergeGeometries(k.g);
}
function marti() {
  const g = new T.Group(), k = new Kit(); k.add(new T.SphereGeometry(.34, 10, 8), '#ffffff', [0, 0, 0], 0, [1, .9, 2.5], .15); k.add(new T.SphereGeometry(.24, 8, 8), '#ffffff', [0, .14, -.86], 0, 1, .15); k.add(new T.ConeGeometry(.07, .34, 6), '#f0a020', [0, .1, -1.15], [-Math.PI / 2, 0, 0], 1, .3); k.add(new T.ConeGeometry(.3, .7, 4), '#f4f0ea', [0, .02, .95], [-Math.PI / 2, 0, 0], [1, 1, .3]);
  g.add(k.mesh(MAT, false)); g.w = [];
  for (const s of [1, -1]) {
    const w = new Kit(), sh = (pts) => { const a = new T.Shape(); pts.forEach((p, i) => a[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1])); const q = new T.ShapeGeometry(a); q.rotateX(-Math.PI / 2); return q; };
    w.add(sh([[0, .35], [1.1, .6], [1.1, -.15], [0, -.35]]), '#e6e3df', [0, 0, 0], 0, 1, .12); const ic = new T.Group(); ic.add(w.mesh(MAT2, false));
    const o = new Kit(); o.add(sh([[0, .6], [1.0, .3], [1.55, -.35], [.7, -.25], [0, -.15]]), '#c9ccd0', [0, 0, 0], 0, 1, .1); o.add(sh([[1.0, .3], [1.75, -.55], [1.15, -.28]]), '#26262a', [0, .01, 0]);
    const d = o.mesh(MAT2, false); d.position.x = 1.1 * s; ic.add(d); ic.d = d; ic.s = s; g.add(ic); g.w.push(ic);
  }
  return g;
}
