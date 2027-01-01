(() => {
const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const kanvas = $('sahne'); let R;
try { R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('yukle').textContent = 'Bu tarayıcı 3D oyunu açamadı. Sayfayı Safari ya da Chrome ile aç.'; return; }
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.autoClear = false; R.info.autoReset = false;
const S = new T.Scene(); S.fog = new T.Fog(0xffffff, 1, 2);
const C = new T.PerspectiveCamera(60, 1, 1, 9000), M = new T.PerspectiveCamera();
const AZ = matchMedia('(prefers-reduced-motion:reduce)').matches;
let kalite = +(location.search.match(/[?&]q=([\d.]+)/) || [])[1] || Math.min(window.devicePixelRatio || 1, 1.5);

/* gök kubbe */
const gok = new T.Mesh(new T.SphereGeometry(7000, 32, 20), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
  fragmentShader: SKY + `varying vec3 d; uniform float uTime;
  float h2(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.5); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }
  void main(){ vec3 n=normalize(d); vec3 c=skyBase(n);
    if(n.y>.005){ vec2 p=n.xz/(n.y+.09); p=vec2(p.x*.55+p.y*.12,p.y*1.25)+vec2(uTime*.004,0.);
      float f=fbm(p*1.15+fbm(p*.6)*1.1), g=fbm(p*1.15+uSun.xz*.25+fbm(p*.6)*1.1);
      float m=smoothstep(.47,.74,f)*smoothstep(.0,.10,n.y)*(1.-smoothstep(.55,.95,n.y)); float s=pow(max(dot(n,uSun),0.),3.);
      vec3 lit=mix(vec3(1.35,.46,.30),vec3(1.05,.20,.24),uDusk), sh=mix(vec3(.22,.15,.34),vec3(.09,.07,.17),uDusk);
      vec3 cl=mix(sh,lit,clamp(.35+(f-g)*3.2+s*.55,0.,1.)); cl+=lit*s*(1.-m)*.5; c=mix(c,cl,m*.82); }
    float q=dot(n,uSun); c+=vec3(9.,5.2,2.2)*smoothstep(.99955,.99972,q)*step(0.,n.y); c+=vec3(1.,.55,.2)*pow(max(q,0.),1400.)*1.6;
    if(uDusk>.5){ vec2 k=n.xz/(n.y+.3)*90.; float st=step(.9965,h2(floor(k)))*smoothstep(.3,.7,n.y); c+=st*(uDusk-.5)*.9; }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
gok.renderOrder = -10; gok.frustumCulled = false; S.add(gok);

/* dalga dokusu: döşenebilir, kodla üretilir. rg normal, b yükseklik */
function dalgaDokusu(N = 256) {
  const h = new Float32Array(N * N), dx = new Float32Array(N * N), dy = new Float32Array(N * N), sn = new Float32Array(N), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N; i++) sn[i] = Math.sin(i / N * 6.28318);
  for (let w = 0; w < 46; w++) { const k = 2 + w * .42, a = rnd() * 6.283, fx = Math.round(Math.cos(a) * k), fy = Math.round(Math.sin(a) * k), ph = rnd() * N | 0, A = 1 / (k + 1.5); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = ((fx * x + fy * y + ph) % N + N) % N, i = y * N + x, co = sn[(q + N / 4) % N]; h[i] += sn[q] * A; dx[i] += co * A * fx; dy[i] += co * A * fy; } }
  for (let i = 0; i < N * N; i++) { d[i * 4] = clamp(128 + dx[i] * 22, 0, 255); d[i * 4 + 1] = clamp(128 + dy[i] * 22, 0, 255); d[i * 4 + 2] = clamp(128 + h[i] * 62, 0, 255); d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const DALGA = dalgaDokusu();
const ayna = new T.WebGLRenderTarget(512, 1024, { type: T.HalfFloatType });
const suU = { ...U, uN: { value: DALGA }, uM: { value: ayna.texture }, uP: { value: new T.Matrix4() }, uF: { value: new T.Vector3() } };
const su = new T.Mesh(new T.PlaneGeometry(14000, 14000), new T.ShaderMaterial({ uniforms: suU,
  vertexShader: 'varying vec3 w; varying vec4 p; uniform mat4 uP; void main(){ vec4 a=modelMatrix*vec4(position,1.); w=a.xyz; p=uP*a; gl_Position=projectionMatrix*viewMatrix*a; }',
  fragmentShader: SKY + `varying vec3 w; varying vec4 p; uniform sampler2D uN,uM; uniform float uTime;
  void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 q=w.xz; float t=uTime*.6;
    vec3 a=texture2D(uN,q*.0065+vec2(t*.006,t*.010)).xyz-.5, b=texture2D(uN,q.yx*.021+vec2(-t*.016,t*.012)).xyz-.5, c=texture2D(uN,q*.105+vec2(t*.04,-t*.055)).xyz-.5;
    vec2 n=(a.xy*.75+b.xy*.7+c.xy*.5*smoothstep(600.,60.,D)); float hh=a.z*.5+b.z*.35+c.z*.15;
    vec3 N=normalize(vec3(n.x*.46,1.,n.y*.46)); float nv=max(dot(N,V),0.); float F=.03+.97*pow(1.-nv,5.);
    vec2 uv=p.xy/p.w; vec2 off=n*vec2(.04,.10)*(.35+.65*smoothstep(0.,160.,D)); uv+=off; vec3 rf=texture2D(uM,clamp(uv,.002,.998)).rgb; rf=min(rf,vec3(1.,.82,.68));
    vec3 R=reflect(-V,N); R.y=abs(R.y); float sp=pow(max(dot(R,uSun),0.),300.)*2.6*smoothstep(60.,420.,D)+pow(max(dot(R,uSun),0.),30.)*.22;
    vec3 deep=mix(vec3(.010,.060,.082),vec3(.006,.018,.05),uDusk), crest=mix(vec3(.05,.19,.20),vec3(.03,.06,.12),uDusk);
    vec3 col=mix(deep,crest,smoothstep(-.12,.24,hh)*.75); col=mix(col,rf,clamp(F*1.05+.05,0.,1.)); col+=vec3(1.,.50,.19)*sp*mix(1.,.45,uDusk);
    float f=1.-exp(-D*D*7e-8); col=mix(col,skyBase(normalize(vec3(-V.x,.01,-V.z)))*.88,f*.75);
    gl_FragColor=vec4(col,0.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
su.rotation.x = -Math.PI / 2; su.frustumCulled = false; S.add(su);

/* ışık */
const gunes = new T.DirectionalLight(0xffb070, 3.4), gok2 = new T.HemisphereLight(0xffd9c0, 0x6a5a66, 1.5), dolgu = new T.DirectionalLight(0xbfcfff, .75); dolgu.position.set(-30, 40, 90); S.add(gunes, gunes.target, gok2, dolgu);
gunes.castShadow = true; gunes.shadow.mapSize.set(1024, 1024); Object.assign(gunes.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 400 }); gunes.shadow.normalBias = .35; gunes.shadow.bias = -.0006;

/* sahne */
const V = vapur(); S.add(V); const KK = kizKulesi(); KK.scale.setScalar(1.25); KK.position.set(-46, 0, -345); KK.rotation.y = -.35; S.add(KK);
S.add(sehir(), iskele());
const KURS = { bas: -215, son: -1535 };
const YOL = [[-215, 4], [-260, 3], [-345, 3], [-470, 15], [-620, -15], [-770, -17], [-915, 15], [-1040, 16], [-1160, -12], [-1290, 2], [-1400, 0], [-1600, 0]];
const yolX = z => { for (let i = 0; i < YOL.length - 1; i++) if (z <= YOL[i][0] && z >= YOL[i + 1][0]) return lerp(YOL[i][1], YOL[i + 1][1], ss(YOL[i][0], YOL[i + 1][0], -0 + z) || ss(0, 1, (YOL[i][0] - z) / (YOL[i][0] - YOL[i + 1][0]))); return 0; };
const engel = [], ekle = (m, x, z, hx, hz, v = 0, ry = 0) => { m.rotation.y = ry; S.add(m); engel.push({ m, x, z, hx, hz, v, vur: 0, ry }); };
ekle(sandal(), -9, -470, 3, 6, 0, .5); ekle(yukGemisi(), 66, -640, 58, 9, -5, Math.PI / 2); ekle(samandira('#c62f22'), 4, -765, 2.5, 2.5); ekle(sandal(), 20, -790, 3, 6, 0, -.7);
ekle(yukGemisi(), -66, -930, 58, 9, 5, -Math.PI / 2); ekle(samandira('#1e8a57'), -4, -1050, 2.5, 2.5); ekle(sandal(), 9, -1165, 3, 6, 0, 1.2); ekle(sandal(), 26, -1180, 3, 6, 0, -.4); ekle(samandira('#c62f22'), -17, -1300, 2.5, 2.5); ekle(samandira('#1e8a57'), 21, -1300, 2.5, 2.5);
ekle(new T.Object3D(), -46, -345, 27, 23);
const simitler = [], sG = simitGeo(); for (let b = -290; b > -1420; b -= 140) for (let i = 0; i < 3; i++) { const z = b - i * 24, m = new T.Mesh(sG, MAT); m.position.set(yolX(z), 5.2, z); S.add(m); simitler.push({ m, x: m.position.x, z, al: 0 }); }
const TOPLAM = simitler.length;
const martilar = []; for (let i = 0; i < 27; i++) { const m = marti(); m.traverse(o => o.layers.set(1)); S.add(m); martilar.push({ m, f: rnd() * 6, yer: new T.Vector3((i % 2 ? 1 : -1) * (9 + rnd() * 9), 13 + rnd() * 13, -34 + rnd() * 48), p: new T.Vector3((rnd() - .5) * 120, 20 + rnd() * 20, -60 - rnd() * 90), var: false }); }
C.layers.enable(1);

/* köpük izi */
const IZ = 64, iz = [], izG = new T.BufferGeometry(), izP = new Float32Array(IZ * 2 * 3), izUV = new Float32Array(IZ * 2 * 2), izI = [];
for (let i = 0; i < IZ - 1; i++) izI.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
izG.setAttribute('position', new T.BufferAttribute(izP, 3)); izG.setAttribute('uv', new T.BufferAttribute(izUV, 2)); izG.setIndex(izI);
const izM = new T.Mesh(izG, new T.ShaderMaterial({ uniforms: suU, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: SKY + `varying vec2 u; varying vec3 w; uniform sampler2D uN; uniform float uTime;
  void main(){ float x=abs(u.x), a=u.y; float n=texture2D(uN,w.xz*.05+uTime*.008).z*.6+texture2D(uN,w.zx*.16-uTime*.012).z*.4;
    float core=smoothstep(.34,.05,x)*exp(-a*2.1)*1.25, arm=smoothstep(.15,.0,abs(x-.84))*exp(-a*2.6)*.95, bow=smoothstep(.05,.0,a)*smoothstep(1.,.7,x)*.6;
    float e=core+arm+bow; float f=smoothstep(.62,.98,n*.95+e*.42)*smoothstep(.02,.35,e)*smoothstep(1.,.6,a); vec3 c=mix(vec3(.95,.74,.60),vec3(.34,.30,.42),uDusk);
    gl_FragColor=vec4(c,f*.7);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` })); izM.frustumCulled = false; izM.renderOrder = 2; S.add(izM);

/* duman ve su sıçraması */
const noktaDoku = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.4, '#fff8'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const parca = []; for (let i = 0; i < 46; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: noktaDoku, transparent: true, depthWrite: false, fog: false })); s.visible = false; s.layers.set(1); S.add(s); parca.push({ s, o: 1, omur: 1, v: new T.Vector3() }); }
const at = (x, y, z, vx, vy, vz, omur, r0, r1, renk, al, yer) => { const p = parca.find(p => !p.s.visible); if (!p) return; p.s.visible = true; p.s.position.set(x, y, z); p.v.set(vx, vy, vz); p.o = 0; p.omur = omur; p.r0 = r0; p.r1 = r1; p.al = al; p.g = yer || 0; p.s.material.color.set(renk); };
const parla = new T.Sprite(new T.SpriteMaterial({ map: noktaDoku, color: 0xff9a4a, blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: .33, fog: false })); parla.scale.setScalar(1500); parla.layers.set(1); S.add(parla);

/* ---- çay bardağı ---- */
const H = new T.Scene(), HC = new T.PerspectiveCamera(30, 1, .1, 50); HC.position.set(0, 2.1, 10); HC.lookAt(0, 0, 0);
const cay = new T.Group(); H.add(cay, new T.HemisphereLight(0xffe7d2, 0x5a4a50, 2.2)); { const d = new T.DirectionalLight(0xffb27a, 3.2); d.position.set(4, 5, -2); H.add(d); const e = new T.DirectionalLight(0xffffff, 1.2); e.position.set(-3, 4, 6); H.add(e); }
const ic = [[0, .06], [.25, .07], [.36, .16], [.385, .3], [.33, .52], [.28, .70], [.30, .88], [.37, 1.08], [.415, 1.24]], egri = (k = 0) => { const r = []; for (let i = 0; i < ic.length - 1; i++) for (let j = 0; j < 5; j++) { const p0 = ic[Math.max(0, i - 1)], p1 = ic[i], p2 = ic[i + 1], p3 = ic[Math.min(ic.length - 1, i + 2)], t = j / 5, f = a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t); r.push(new T.Vector2(Math.max(0, f(0) + k * (i || j ? 1 : 0)), f(1))); } r.push(new T.Vector2(ic[ic.length - 1][0] + k, ic[ic.length - 1][1])); return r; };
const SV = 'varying vec3 N,P,E; void main(){ P=position; vec4 m=modelViewMatrix*vec4(position,1.); E=-m.xyz; N=normalMatrix*normal; gl_Position=projectionMatrix*m; }';
const cayU = { uL: { value: 1 }, uE: { value: new T.Vector2() } };
const sivi = new T.Mesh(new T.LatheGeometry(egri(-.012), 48), new T.ShaderMaterial({ uniforms: cayU, side: T.DoubleSide, vertexShader: SV, fragmentShader: `varying vec3 N,P,E; uniform float uL; uniform vec2 uE;
  void main(){ float h=P.y-P.x*uE.x-P.z*uE.y; if(h>uL) discard; vec3 n=normalize(N),e=normalize(E); float f=abs(dot(n,e)); vec3 c;
    if(gl_FrontFacing){ c=mix(vec3(.02,.0,.0),vec3(.27,.013,.001),pow(f,.9)); c+=vec3(.62,.07,.006)*smoothstep(.3,.0,abs(n.x-.42))*.55*f; c*=.72+.45*smoothstep(1.2,0.,P.y); c=mix(c,vec3(.6,.10,.012),smoothstep(.03,.0,uL-h)*.7); } else c=vec3(.36,.03,.003);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` })); cay.add(sivi);
const cam = new T.Mesh(new T.LatheGeometry([new T.Vector2(0, 0), new T.Vector2(.27, 0), new T.Vector2(.29, .03), ...egri(.022).slice(5), new T.Vector2(.425, 1.27), new T.Vector2(.40, 1.27)], 56), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: SV, fragmentShader: `varying vec3 N,P,E;
  void main(){ vec3 n=normalize(N),e=normalize(E); float f=1.-abs(dot(n,e)); float a=.02+pow(f,2.6)*.7; float s=smoothstep(.10,.0,abs(n.x+.52))*.75*smoothstep(.1,.3,P.y)+smoothstep(.05,.0,abs(n.x-.72))*.55; float rim=smoothstep(1.235,1.25,P.y); vec3 c=mix(vec3(1.,.86,.72),vec3(1.),s); 
    gl_FragColor=vec4(c,clamp(a+s+rim*.75,0.,.95));
    #include <colorspace_fragment>
  }` })); cam.renderOrder = 3; cay.add(cam);
{ const k = new Kit(); k.add(new T.LatheGeometry([[0, -.02], [.3, -.02], [.42, .0], [.66, .09], [.70, .115], [.68, .13], [.42, .035], [0, .02]].map(p => new T.Vector2(...p)), 56), '#fff6ea', [0, -.02, 0]);
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; k.box(.085, .012, .085, '#c8261c', Math.cos(a) * .575, .085, Math.sin(a) * .575, [0, -a + .785, .24]); }
  for (const [x, z, r] of [[.47, .2, .3], [.5, -.02, .9]]) k.box(.13, .11, .13, '#ffffff', x, .13, z, [0, r, 0]);
  const m = new T.Mesh(T.mergeGeometries(k.g), new T.MeshLambertMaterial({ vertexColors: true })); cay.add(m); }
const birikinti = new T.Mesh(new T.CircleGeometry(.52, 40), new T.MeshBasicMaterial({ color: 0x8a1f06, transparent: true, opacity: .9 })); birikinti.rotation.x = -Math.PI / 2; birikinti.position.y = .03; birikinti.scale.setScalar(.01); cay.add(birikinti);
const damla = []; for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.SphereGeometry(.035, 8, 6), new T.MeshBasicMaterial({ color: 0xb52c08 })); m.visible = false; cay.add(m); damla.push({ m, v: new T.Vector3(), o: 0 }); }

/* ---- durum ---- */
let durum = 'acilis', an = 0, gecis = 0, v, sonSoz = 0, ilkDokunus = false, parmakT = 0;
const sifirla = acilis => {
  v = { x: acilis ? -40 : 4, z: KURS.bas, hiz: 0, vx: 0, hedef: 4, yaw: acilis ? -Math.PI / 2 : 0, roll: 0, cay: 1, e: 0, ve: 0, ax: 0, simit: 0, sars: 0, dok: 0, t: 0, sok: 0 };
  iz.length = 0; for (const s of simitler) { s.al = 0; s.m.visible = true; s.m.scale.setScalar(1); } for (const e of engel) { e.vur = 0; } for (const m of martilar) m.var = false; for (let i = 0; i < 3; i++) martilar[i].var = true;
  birikinti.scale.setScalar(.01); $('simit').textContent = '0'; $('yol').style.width = 0;
};
const soz = (s, sn = 1.6) => { $('soz').textContent = s; $('soz').className = 'var'; sonSoz = an + sn; };
const goster = k => { for (const i of ['acilis', 'oyunda', 'sonuc']) $(i).hidden = i !== k; };
const say_ = n => window.SAY && window.SAY(n);
function basla() {
  if (durum === 'oyun') return; say_('oyna'); SES.basla(); SES.duduk(1.1); if (durum === 'sonuc') { sifirla(false); kam.p.set(0, 34, v.z + 92); gecis = .55; } else gecis = 0;
  durum = 'oyun'; v.t = 0; ilkDokunus = false; parmakT = 0; goster('oyunda');
}
function bitir() {
  durum = 'sonuc'; v.son = an; say_('bitir'); const c = Math.round(v.cay * 100);
  $('unvan').textContent = c >= 95 ? 'Kırk yıllık kaptan gibisin' : c >= 78 ? 'Usta kaptan, çay da yerinde' : c >= 50 ? 'Vardık, çayın yarısı tabakta' : c >= 15 ? 'Yolcular tamam, çay tabakta' : 'Bardak boş, tabak dolu';
  $('scay').textContent = '%' + c; $('ssimit').textContent = v.simit + '/' + TOPLAM; $('smarti').textContent = 'simit ve martı'; setTimeout(() => durum === 'sonuc' && goster('sonuc'), TEST ? 0 : 1500); SES.duduk(.5); setTimeout(() => SES.duduk(.5), 800);
}
function carp(e) {
  e.vur = an; v.sok = 1.4; v.sars = AZ ? .15 : 1; v.hiz *= .45; const y = Math.sign(v.x - e.m.position.x) || 1; v.vx = y * 13; v.hedef = clamp(v.x + y * 9, -27, 27); dok(.16); SES.carp(); soz('Pardon kaptan!'); for (let i = 0; i < 12; i++) at(v.x - y * 5, 2, v.z - 14 + rnd() * 20, (rnd() - .5) * 14, 7 + rnd() * 8, (rnd() - .5) * 14, 1, 1, 4, '#ffe6d0', .7, 18); navigator.vibrate && navigator.vibrate(60);
}
function dok(m) { const o = v.cay; v.cay = Math.max(0, v.cay - m); v.dok += o - v.cay; while (v.dok > .012 && v.cay < 1) { v.dok -= .012; const d = damla.find(d => !d.m.visible); if (d) { const y = Math.sign(v.e) || 1; d.m.visible = true; d.o = 0; d.m.position.set(y * .42, 1.25, .1); d.v.set(y * (.5 + rnd() * .7), .5 + rnd() * .7, rnd() * .5); SES.sip(); } } }

/* ---- kontrol: parmağı nereye kaydırırsan vapur oraya ---- */
let pid = null, px = 0, ph = 0; const tus = {};
addEventListener('pointerdown', e => { if (e.target.closest('button,a') || durum !== 'oyun') return; pid = e.pointerId; px = e.clientX; ph = v.hedef; });
addEventListener('pointermove', e => { if (e.pointerId !== pid) return; const dx = (e.clientX - px) / Math.min(innerWidth, 560); if (Math.abs(dx) > .03) ilkDokunus = true; const h = ph + dx * 62; v.hedef = clamp(h, -27, 27); if (h !== v.hedef) { px = e.clientX; ph = v.hedef; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === pid) pid = null; });
addEventListener('touchmove', e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { tus[e.key] = 1; if (/Arrow/.test(e.key)) ilkDokunus = true; }); addEventListener('keyup', e => tus[e.key] = 0);
$('acilis').addEventListener('click', e => e.target.closest('a') || basla()); $('tekrar').addEventListener('click', basla);
let sesAcik = true; $('ses').addEventListener('click', () => { sesAcik = !sesAcik; SES.ac(sesAcik); $('dalga').style.display = sesAcik ? '' : 'none'; $('ses').setAttribute('aria-label', sesAcik ? 'Sesi kapat' : 'Sesi aç'); });
$('paylas').addEventListener('click', async () => { say_('paylas'); const c = Math.round(v.cay * 100), m = `Boğaz'da vapur kullandım, bardakta %${c} çay kaldı. Sen kaç bırakırsın?`, url = location.hostname === 'nasilyai.com' ? 'https://nasilyai.com/vapur/?k=paylas' : 'https://nasilyai.com'; try { if (navigator.share) return await navigator.share({ text: m, url }); throw 0; } catch (e) { if (e && e.name === 'AbortError') return; try { await navigator.clipboard.writeText(m + ' ' + url); $('paylas').textContent = 'Mesaj kopyalandı'; } catch (_) { $('paylas').textContent = 'Kopyalanamadı'; } setTimeout(() => $('paylas').textContent = 'Meydan oku', 1800); } });
document.addEventListener('visibilitychange', () => { SES.duraklat(document.hidden); son = 0; });

/* ---- güncelleme ---- */
const kam = { p: new T.Vector3(-30, 7, -82), b: new T.Vector3(-31, 20, -345) }, w1 = new T.Vector3(), w2 = new T.Vector3();
const TEST = /[?&]test/.test(location.search); let dikey = 1;
function adim(dt) {
  an += dt; U.uTime.value = an; yay += dt; const o = v; o.t += dt;
  const ilerleme = clamp((KURS.bas - o.z) / (KURS.bas - KURS.son), 0, 1);
  if (durum === 'acilis') { o.x += Math.max(1.2, 4.5 - an * .25) * dt; if (o.x > 4) o.x = 4; }
  else {
    gecis = Math.min(1, gecis + dt / 2.4); const yavas = ss(KURS.son + 150, KURS.son + 2, o.z), HIZ = lerp(33, 2.5, yavas) * (durum === 'sonuc' ? 0 : 1);
    o.hiz += (HIZ - o.hiz) * Math.min(1, dt * (yavas > 0 ? 2.2 : .9)); o.z -= o.hiz * dt;
    if (tus.ArrowLeft) o.hedef -= 34 * dt; if (tus.ArrowRight) o.hedef += 34 * dt; if (yavas > .05) o.hedef += (0 - o.hedef) * Math.min(1, dt * 1.5);
    if (gecis < .6) o.hedef = clamp(o.hedef, -6, 12); o.hedef = clamp(o.hedef, -27, 27); const a = clamp((o.hedef - o.x) * 3.4 - o.vx * 2.9, -30, 30) * ss(.25, .8, gecis); o.ax = a; o.vx += a * dt; o.x += o.vx * dt;
    const yawH = -Math.atan2(o.vx, 34) * 1.05; o.yaw = gecis < 1 && o.yaw < -.02 && o.t < 3 && durum === 'oyun' && o.don !== 1 ? lerp(-Math.PI / 2, yawH, ss(0, .62, gecis)) : lerp(o.yaw, yawH, Math.min(1, dt * 6));
    // çay: yana ivme bardağı eğer, eşik aşılırsa dökülür
    o.ve += (-o.e * 46 - o.ve * 4.2 + a * 1.05) * dt; o.e += o.ve * dt; const tas = Math.abs(o.e) - .44 - (1 - o.cay) * .35; if (tas > 0 && durum === 'oyun' && gecis >= 1) dok(tas * .55 * dt * 2);
    o.sok = Math.max(0, o.sok - dt);
    if (durum === 'oyun') {
      for (const s of simitler) if (!s.al && Math.abs(s.z - (o.z - 8)) < 16 && Math.abs(s.x - o.x) < 9) { s.al = an; o.simit++; $('simit').textContent = o.simit; SES.simit(o.simit); const m = martilar.find(m => !m.var); if (m) { m.var = true; m.p.set(s.x + (rnd() - .5) * 40, 30, s.z - 30); } if (o.simit % 4 === 1) SES.marti(); if (o.simit === 1) soz('Simit aldın, martı takıldı'); }
      if (!o.sok) for (const e of engel) { if (Math.abs(e.z - o.z) > 90) continue; const ex = e.m.position.x; for (const dz of [-23, -10, 4, 18]) if (Math.abs(ex - (o.x - Math.sin(o.yaw) * -dz * -1)) < e.hx + 4.6 && Math.abs(e.z - (o.z + dz)) < e.hz + 5) { carp(e); break; } if (o.sok) break; }
      if (o.cay <= 0 && !o.bitti) { o.bitti = 1; soz('Çay bitti, tabaktan içersin', 2.2); }
      $('yol').style.width = ilerleme * 100 + '%'; $('cay').textContent = '%' + Math.round(o.cay * 100);
      parmakT += dt; $('parmak').className = !ilkDokunus && parmakT > 1.6 && parmakT < 9 ? 'var' : ''; if (!ilkDokunus && parmakT > 1.6 && parmakT < 1.6 + dt * 1.5) soz('Parmağını sağa sola kaydır', 3);
      if (o.z <= KURS.son + 1.5) bitir();
    }
  }
  if (an > sonSoz) $('soz').className = '';
  o.sars = Math.max(0, o.sars - dt * 1.6);
  V.position.set(o.x, Math.sin(an * 1.1) * .18, o.z); o.roll = lerp(o.roll, clamp(o.ax * .0075, -.16, .16), Math.min(1, dt * 4)); V.rotation.set(Math.sin(an * .9) * .008, o.yaw, o.roll + Math.sin(an * .7) * .012 + Math.sin(an * 26) * o.sars * .03, 'YXZ');
  // ışık zamanı: gün batımından alacakaranlığa
  const d = durum === 'acilis' ? 0 : ss(.12, 1, ilerleme); U.uDusk.value = d * .92; U.uLight.value = lerp(.75, 2.1, d); U.uSun.value.set(.085, lerp(.105, -.005, d), -1).normalize();
  gunes.color.setRGB(1, lerp(.62, .32, d), lerp(.36, .22, d)); gunes.intensity = lerp(4.2, 1.1, d); gok2.intensity = lerp(1.55, .75, d); gok2.color.setRGB(lerp(1, .62, d), lerp(.84, .55, d), lerp(.76, .9, d)); dolgu.intensity = lerp(.95, .42, d);
  gunes.position.copy(V.position).add(w1.set(70, lerp(62, 40, d), -110)); gunes.target.position.copy(V.position);
  for (const e of engel) { e.m.position.x = e.x + e.v * clamp((o.z - e.z) / 33, -6, 12) * 1; e.m.position.z = e.z; e.m.position.y = Math.sin(an * 1.3 + e.z) * .25; e.m.rotation.set(Math.sin(an + e.z) * .03, e.ry, Math.sin(an * 1.2 + e.z) * (e.hx > 20 ? .006 : .05) + (e.vur ? Math.sin((an - e.vur) * 9) * .5 * Math.exp(-(an - e.vur) * 2) * (e.hx > 20 ? .03 : 1) : 0)); }
  for (const s of simitler) { if (s.al) { const t = (an - s.al) / .5; if (t > 1) s.m.visible = false; else { s.m.position.set(lerp(s.x, o.x, t), 5.2 + t * 14, lerp(s.z, o.z + 6, t)); s.m.scale.setScalar(1 + .5 * Math.sin(t * 3.14) - t * .6); } } else { s.m.visible = durum !== 'acilis' && Math.abs(s.z - o.z) < 420; s.m.position.set(s.x, 5.4 + Math.sin(an * 2 + s.z) * .5, s.z); s.m.rotation.y = an * 1.1 + s.z * .05; } }
  for (const [i, m] of martilar.entries()) { m.m.visible = m.var; if (!m.var) continue; w1.copy(m.yer); w1.x += Math.sin(an * .7 + m.f) * 3; w1.y += Math.sin(an * 1.1 + m.f * 2) * 1.6; w1.z += Math.sin(an * .5 + m.f * 3) * 4; if (durum === 'acilis') w1.set((i - 1) * 9 + Math.sin(an * .5 + m.f) * 6, 17 + i * 3 + Math.sin(an + m.f), 14 - i * 4); w1.add(V.position); w2.copy(m.p); m.p.lerp(w1, 1 - Math.exp(-dt * (o.hiz > 5 ? 3.2 : 1.2))); m.m.position.copy(m.p); m.m.scale.setScalar(1.3); m.m.rotation.set(0, lerp(m.m.rotation.y, o.yaw, .1), clamp(-(m.p.x - w2.x) * .5, -.5, .5)); const k = Math.sin(an * 8 + m.f * 5), sz = Math.sin(an * .6 + m.f) > .3 ? .25 : 1; for (const q of m.m.w) { q.rotation.z = q.s * (.18 + k * .5 * sz); q.d.rotation.z = q.s * (-.25 + Math.sin(an * 8 + m.f * 5 - .8) * .45 * sz); } }
  // iz
  const sx = o.x + Math.sin(o.yaw) * 26, sz = o.z + Math.cos(o.yaw) * 26, yon = durum === 'acilis' ? [0, 1] : [Math.cos(o.yaw), -Math.sin(o.yaw)];
  if (!iz.length || Math.hypot(iz[0].x - sx, iz[0].z - sz) > 4.5) { iz.unshift({ x: sx, z: sz, t: an, n: yon }); if (iz.length > IZ - 1) iz.pop(); }
  for (let i = 0; i < IZ; i++) { const q = i === 0 ? { x: sx, z: sz, t: an, n: yon } : iz[Math.min(i - 1, iz.length - 1)], y = an - q.t, w = 6.5 + y * 4.6, a = i - 1 >= iz.length ? 1 : Math.min(1, y / 8.5); for (const s of [0, 1]) { const j = i * 2 + s, e = s ? 1 : -1; izP[j * 3] = q.x + q.n[0] * w * e; izP[j * 3 + 1] = .12; izP[j * 3 + 2] = q.z + q.n[1] * w * e; izUV[j * 2] = e; izUV[j * 2 + 1] = a; } } izG.attributes.position.needsUpdate = izG.attributes.uv.needsUpdate = true;
  // duman
  if ((o.du = (o.du || 0) + dt) > .22) { o.du = 0; w1.set(0, 15, -1.9).applyEuler(V.rotation).add(V.position); at(w1.x, w1.y, w1.z, -1.5 + rnd(), 2.6, (o.hiz ? 4 : 1), 3.4, 1.6, 9, U.uDusk.value > .5 ? '#54475a' : '#8a6a60', .30); if (o.hiz > 12) for (const s of [1, -1]) { w1.set(s * 4.5, 1.2, -20).applyEuler(V.rotation).add(V.position); at(w1.x, w1.y, w1.z, s * 6, 3.5, 2, .8, 1, 4.5, '#ffe0cb', .4, 8); } }
  for (const p of parca) if (p.s.visible) { p.o += dt; const t = p.o / p.omur; if (t >= 1) { p.s.visible = false; continue; } p.v.y -= p.g * dt; p.s.position.addScaledVector(p.v, dt); p.s.scale.setScalar(lerp(p.r0, p.r1, t)); p.s.material.opacity = p.al * (1 - t); }
  parla.position.copy(C.position).addScaledVector(U.uSun.value, 5000); parla.material.opacity = lerp(.34, .10, d);
  KK.bayrak.rotation.y = Math.sin(an * 1.7) * .14; V.bayrak.rotation.y = -Math.PI / 2 + .25 + Math.sin(an * 2.1) * .12;
  // kamera
  const k = kam, yat = ss(0, 1, gecis);
  if (durum === 'acilis') { w1.set(lerp(-31, -25, ss(0, 12, an)), 19, lerp(-120, -82, dikey)); w2.set(w1.x - 1, lerp(14, 16, dikey), -345); k.p.copy(w1); k.b.copy(w2); }
  else if (durum === 'oyun') { const g = lerp(70, 84, dikey), h = lerp(25, 33, dikey); w1.set(o.x * .82, h, o.z + g); w2.set(o.x * .78, lerp(6, 8, dikey), o.z - 74); const f = gecis < 1 ? yat * .14 * dt * 60 : 1 - Math.exp(-dt * 9); k.p.lerp(w1, Math.min(1, f)); k.b.lerp(w2, Math.min(1, f)); }
  else { const t = ss(0, 7, an - o.son); w1.set(lerp(o.x, 62, t), lerp(33, 14, t), o.z + lerp(84, 96, t)); w2.set(lerp(o.x, dikey > .5 ? -22 : -52, t), lerp(8, dikey > .5 ? -12 : 14, t), o.z - 60); k.p.lerp(w1, 1 - Math.exp(-dt * 2)); k.b.lerp(w2, 1 - Math.exp(-dt * 2)); }
  C.position.copy(k.p); C.position.x += Math.sin(an * 41) * o.sars * .9; C.position.y += Math.sin(an * 53) * o.sars * .7; C.lookAt(k.b); const fv = lerp(42, lerp(46, 60, durum === 'acilis' ? 0 : ss(0, .7, gecis)), dikey); if (Math.abs(fv - C.fov) > .01) { C.fov = fv; C.updateProjectionMatrix(); } C.rotation.z += o.roll * .1;
  // bardak
  sivi.visible = o.cay > .01; cayU.uL.value = .12 + (1.13 - .12) * Math.pow(o.cay, .88); cayU.uE.value.set(clamp(o.e, -.8, .8), Math.sin(an * 3) * .015 + Math.abs(o.ve) * .01); cay.rotation.z = -o.roll * .7 + Math.sin(an * 31) * o.sars * .08; birikinti.scale.setScalar(Math.max(.01, Math.min(1, Math.sqrt(1 - o.cay) * 1.15)));
  for (const q of damla) if (q.m.visible) { q.o += dt; q.v.y -= 6 * dt; q.m.position.addScaledVector(q.v, dt); if (q.m.position.y < .05 || q.o > 1) q.m.visible = false; }
}
function boyut() {
  const w = innerWidth, h = innerHeight; R.setPixelRatio(kalite); R.setSize(w, h, false); dikey = ss(1.3, .7, w / h); C.aspect = w / h; C.fov = lerp(42, 60, dikey); C.updateProjectionMatrix(); HC.aspect = w / h; HC.updateProjectionMatrix();
  const PW = Math.round(w * kalite), PH = Math.round(h * kalite); TAM.setSize(PW, PH); for (const k of [KA, KB]) k.setSize(Math.round(PW / 3), Math.round(PH / 3)); tU.uY.value = 1; tU.uR.value.set(PW, PH); tU.uK.value = kalite * clamp(Math.min(w, h * .7) / 390, .8, 1.7);
  const q = Math.min(1, 900 / Math.max(w, h)) * (kalite > 1.2 ? .8 : .55); ayna.setSize(Math.round(w * q), Math.round(h * q));
  const hh = Math.tan(Math.PI / 12) * 10.2, hw = hh * w / h, s = Math.min(1.05, hw * .62); cay.scale.setScalar(s); cay.position.set(-hw + s * .78 + .06, -hh + s * .28 + .2, 0);
  HC.updateMatrixWorld(); w1.set(cay.position.x, cay.position.y + 1.42 * s, 0).project(HC); $('cay').style.left = (w1.x + 1) / 2 * w + 'px'; $('cay').style.top = (1 - w1.y) / 2 * h + 'px';
}
addEventListener('resize', boyut);
const B = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
let yay = 1, kare = 0, aynaAcik = true;
function ciz() {
  R.info.reset();  C.updateMatrixWorld(); gok.visible = true;
  // su yansıması: kameranın denize göre aynası
  if (aynaAcik || kare % 2 === 0) {
    M.fov = C.fov; M.aspect = C.aspect; M.near = C.near; M.far = C.far; M.updateProjectionMatrix(); M.position.copy(C.position); M.position.y *= -1; C.getWorldDirection(w1); w1.y *= -1; w2.copy(M.position).add(w1); M.up.set(0, 1, 0); M.lookAt(w2); M.updateMatrixWorld(); suU.uP.value.copy(B).multiply(M.projectionMatrix).multiply(M.matrixWorldInverse);
    su.visible = izM.visible = false; R.setRenderTarget(ayna); R.clear(); R.render(S, M); R.setRenderTarget(null); su.visible = izM.visible = true;
  }
  const otomatik = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; if (!HAM) R.setRenderTarget(TAM); R.clear(); R.render(S, C); R.shadowMap.autoUpdate = otomatik;
  if (durum === 'oyun' && gecis > .45) { R.clearDepth(); R.render(H, HC); }
  if (!HAM) { tU.uY.value = 1 - Math.exp(-yay * 3); yay = 0; w1.copy(C.position).addScaledVector(U.uSun.value, 5000).project(C); tU.uG.value.set(w1.x * .5 + .5, w1.y * .5 + .5); C.getWorldDirection(w2); w2.y = 0; w1.copy(C.position).addScaledVector(w2.normalize(), 6000); w1.y = 0; w1.project(C); tU.uUfuk.value = w1.y * .5 + .5;
    const yeni = kare % 2 ? KA : KB, eski = kare % 2 ? KB : KA; tU.tE.value = eski.texture; tU.tB.value = null; R.setRenderTarget(yeni); R.render(S1, ekranC); tU.tE.value = null; tU.tB.value = yeni.texture; R.setRenderTarget(null); R.render(S2, ekranC); }
  kare++;
}
/* ---- tablo: sahneyi her karede fırça darbeleriyle yeniden boyar ----
   1) küçük kopya: yumuşatılmış renk + fırça yönü. 2) kalın, orta, ince üç kat darbe; ince kat yalnız ayrıntı olan yere gelir. */
const ekranG = new T.PlaneGeometry(2, 2), ekranC = new T.PerspectiveCamera(), TAM = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: 4 }), KA = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: false }), KB = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: false });
const TON = `
  vec3 ton(vec3 c){ c*=.68; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(l),c,1.22); c+=mix(vec3(.035,.0,.085),vec3(.035,.012,-.03),smoothstep(.05,.75,l))*(1.-l*.4); return clamp(c,0.,1.); }`;
const tU = { tA: { value: TAM.texture }, tB: { value: KA.texture }, tE: { value: KB.texture }, uY: { value: 1 }, uR: { value: new T.Vector2() }, uG: { value: new T.Vector2() }, uUfuk: { value: .5 }, uK: { value: 1 }, uTime: U.uTime };
const TV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const kucM = new T.Mesh(ekranG, new T.ShaderMaterial({ uniforms: tU, depthTest: false, depthWrite: false, vertexShader: TV, fragmentShader: `varying vec2 u; uniform sampler2D tA,tE; uniform vec2 uR,uG; uniform float uUfuk,uTime,uY;` + TON + `
  vec3 o(vec2 d){ return ton(texture2D(tA,u+d/uR).rgb); } float L(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
  void main(){ float s=3.; vec3 a=o(vec2(-s,-s)),b=o(vec2(0.,-s)),c=o(vec2(s,-s)),d=o(vec2(-s,0.)),e=o(vec2(0.)),f=o(vec2(s,0.)),g=o(vec2(-s,s)),h=o(vec2(0.,s)),i=o(vec2(s,s));
    vec2 G=vec2(L(c)+2.*L(f)+L(i)-L(a)-2.*L(d)-L(g), L(g)+2.*L(h)+L(i)-L(a)-2.*L(b)-L(c)); float m=length(G);
    vec2 yon; vec2 q=(u-uG)*uR/uR.y; if(u.y>uUfuk){ vec2 t=vec2(-q.y,q.x); yon=normalize(t+vec2(.22,0.)*sign(t.x+1e-4)+vec2(0.,.12*sin(u.x*9.+u.y*14.))); } else yon=normalize(vec2(1.,.16*sin(u.y*60.+u.x*9.)));
    vec2 k=vec2(-G.y,G.x)/max(m,1e-4); if(dot(k,yon)<0.) k=-k; yon=normalize(mix(yon,k,smoothstep(.25,.8,m))+1e-5); if(yon.x<0.) yon=-yon;
    vec3 R=(a+b+c+d+e*2.+f+g+h+i)*.1; float dz=1.-smoothstep(.0,.12,texture2D(tA,u).a); vec3 eski=texture2D(tE,u).rgb; if(dz>0.) yon=normalize(vec2(1.,.16*sin(u.y*60.+u.x*9.)));
    R=mix(R,eski,dz*(1.-uY)*(1.-smoothstep(.35,.7,length(eski-R))));
    gl_FragColor=vec4(R, atan(yon.y,max(yon.x,1e-4))/3.14159+.5); }` }));
const tabM = new T.Mesh(ekranG, new T.ShaderMaterial({ uniforms: tU, depthTest: false, depthWrite: false, vertexShader: TV, fragmentShader: `varying vec2 u; uniform sampler2D tA,tB; uniform vec2 uR; uniform float uK,uTime,uUfuk;` + TON + `
  vec4 h4(vec2 p){ vec4 q=fract(p.xyxy*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
  float kil(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h4(i).x,h4(i+vec2(1,0)).x,f.x),mix(h4(i+vec2(0,1)).x,h4(i+1.).x,f.x),f.y); }
  void kat(inout vec3 c, inout float y, vec2 px, float s, float tohum, float esik, float ince){ vec2 g=floor(px/s); vec3 alt=c; float enust=-1.;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 id=g+vec2(i,j); vec4 r=h4(id+tohum); vec2 m=(id+.5+(r.xy-.5)*.9)*s, um=m/uR; vec4 k=texture2D(tB,um); vec3 b=k.rgb; if(ince>.5) b=ton(texture2D(tA,um).rgb);
      float an=(k.a-.5)*3.14159+(r.z-.5)*.5; vec2 d=px-m, e=vec2(cos(an),sin(an)); d=vec2(dot(d,e),dot(d,vec2(-e.y,e.x)))/s; d.y+=d.x*d.x*(r.w-.5)*.35;
      float kl=kil(vec2(d.x*1.6+r.w*40.,d.y*11.+r.z*70.)); float a=smoothstep(1.,.72,abs(d.x)/1.12+kl*.24)*smoothstep(1.,.70,abs(d.y)/.50+kl*.26);
      a*=smoothstep(esik,esik+.07,length(b-alt)+step(esik,0.)); if(r.w<enust) a*=.35; else if(a>.5) enust=r.w;
      b*=1.+(r.z-.5)*.13; b+=(r.xyz-.5)*.055; c=mix(c,b,a*.94); y=mix(y,kl*.7+(1.-abs(d.y)*1.6)*.3,a); } }
  void main(){ vec2 px=u*uR; vec4 oh=texture2D(tA,u); float dz=1.-smoothstep(0.,.12,oh.a); vec3 c=texture2D(tB,u).rgb; float y=.5; float su=step(u.y,uUfuk);
    kat(c,y,px,mix(25.,17.,su)*uK,3.,-1.,0.); kat(c,y,px,10.5*uK,17.,.05,0.); if(dz<.99) kat(c,y,px,4.8*uK,41.,.07,1.);
    vec3 o=ton(oh.rgb); c=mix(c,o,smoothstep(.12,.40,length(o-c))*.78*(1.-dz));
    vec2 gy=vec2(dFdx(y),dFdy(y)); c+=clamp((gy.y-gy.x)*.16,-.05,.06); c*=.985+.03*(sin(px.x*2.1/uK)*sin(px.y*2.1/uK)); 
    gl_FragColor=vec4(c,1.); }` }));
kucM.frustumCulled = tabM.frustumCulled = false; const S1 = new T.Scene(), S2 = new T.Scene(); S1.add(kucM); S2.add(tabM);
const HAM = /[?&]ham/.test(location.search);
/* yavaş telefonda çözünürlüğü kendiliğinden düşür */
let son = 0, topl = 0, say = 0;
function dongu(t) {
  requestAnimationFrame(dongu); if (!son) { son = t; return; } const g = (t - son) / 1000; son = t; adim(Math.min(.05, g)); ciz();
  if (g < .2) { topl += g; if (++say === 45) { const o = topl / say; if (o > .024 && kalite > .8) { kalite = Math.max(.8, kalite * .8); boyut(); } else if (o > .024) aynaAcik = false; topl = say = 0; } }
}
sifirla(true); boyut(); adim(.001); ciz();
window.VAPUR = { adim, ciz, basla, yolX, get v() { return v; }, get durum() { return durum; }, R, hedef(x) { v.hedef = x; ilkDokunus = true; }, TOPLAM };
document.fonts.ready.then(() => $('yukle').classList.add('bitti')); if (!TEST) requestAnimationFrame(dongu);
})();
