// 뱀과 기계 짐승, 경기장의 모양. 길이 1은 1미터입니다.
const Models = (() => {
  const T = THREE, C = { coral: 0xe2492f, cream: 0xfff0d0, brass: 0xe0a63a, plum: 0x5a2466, violet: 0x8a3f9c, dark: 0x33122e, teal: 0x2aa3a3, mint: 0xc9ebdf, bone: 0xf4dcc0, eye: 0xfff27a };
  const steps = new T.DataTexture(new Uint8Array([110, 175, 235, 255]), 4, 1, T.RedFormat); steps.needsUpdate = true;
  const kept = new Map();
  const toon = (color, glow = 0) => { const k = color + '/' + glow; if (!kept.has(k)) kept.set(k, new T.MeshToonMaterial({ color, gradientMap: steps, emissive: color, emissiveIntensity: glow })); return kept.get(k); };
  const G = {}; const geo = (k, f) => G[k] ||= f();
  const ball = () => geo('ball', () => new T.SphereGeometry(1, 20, 14)), box = () => geo('box', () => new T.BoxGeometry(1, 1, 1)), cone = () => geo('cone', () => new T.ConeGeometry(1, 1, 10)),
    tube = () => geo('tube', () => new T.CylinderGeometry(1, 1, 1, 16)), dome = () => geo('dome', () => new T.SphereGeometry(1, 20, 10, 0, 6.2832, 0, 1.5708)), ring = () => geo('ring', () => new T.TorusGeometry(1, .22, 8, 24));
  function part(parent, g, color, x, y, z, sx, sy = sx, sz = sx, glow = 0) {
    const m = new T.Mesh(g, toon(color, glow)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function head() {
    const g = new T.Group(), jaw = new T.Group(), gun = new T.Group();
    part(g, ball(), C.coral, .1, .78, 0, 1.05, .52, .72); part(g, ball(), C.cream, .25, .55, 0, .92, .35, .6);
    part(g, box(), C.brass, -.1, 1.14, 0, .95, .14, .5);
    for (const s of [-1, 1]) { part(g, ball(), C.dark, .55, 1, s * .42, .24, .24, .2); part(g, ball(), C.eye, .66, 1.05, s * .47, .13, .15, .12, .8); part(g, cone(), C.brass, -.55, 1.12, s * .5, .16, .55, .16).rotation.z = 1.1; }
    jaw.position.set(-.1, .42, 0); part(jaw, ball(), C.brass, .55, -.05, 0, .7, .16, .5);
    for (const s of [-1, 1]) part(jaw, cone(), 0xffffff, 1, .14, s * .26, .07, .3, .07); g.add(jaw);
    gun.position.set(-.05, 1.36, 0); part(gun, tube(), C.brass, 0, 0, 0, .34, .26, .34); part(gun, tube(), C.dark, .55, .06, 0, .15, .9, .15).rotation.z = Math.PI / 2; part(gun, tube(), C.teal, .98, .06, 0, .21, .18, .21, .5).rotation.z = Math.PI / 2;
    g.userData = { jaw, gun }; return g;
  }
  function tail() {
    const g = new T.Group(); [[0, .36], [-.42, .32], [-.8, .26], [-1.12, .19]].forEach(([x, r], i) => { const m = part(g, ball(), i % 2 ? C.cream : C.brass, x, .5 + i * .14, 0, r * .62, r, r, .12); m.userData.i = i; }); return g;
  }
  function legs(g, n, reach, y, color, thick = .1) {
    const all = []; for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const l = new T.Group(); l.position.set((i - (n - 1) / 2) * reach * .62, y, s * reach * .5);
      const a = part(l, box(), color, 0, 0, s * reach * .25, thick, thick, reach * .55); a.rotation.x = s * -.35; part(l, box(), color, 0, -y * .5, s * reach * .52, thick, y * 1.05, thick);
      l.userData.phase = i * 2.1 + (s > 0 ? 0 : 3.14); g.add(l); all.push(l);
    } return all;
  }
  const beasts = {
    1() { const g = new T.Group(); part(g, dome(), C.plum, 0, .32, 0, .74, .62, .66); part(g, box(), C.violet, 0, .66, 0, 1.2, .62, .08); part(g, ball(), C.dark, .62, .42, 0, .3, .26, .36);
      for (const s of [-1, 1]) { part(g, ball(), C.eye, .82, .5, s * .18, .1, .1, .1, 1); part(g, cone(), C.bone, 1, .32, s * .2, .08, .42, .08).rotation.z = -1.5; }
      g.userData.legs = legs(g, 3, .85, .36, C.dark, .09); return g; },
    2() { const g = new T.Group(); part(g, ball(), C.violet, 0, .62, 0, .95, .38, .62); part(g, box(), C.plum, -.1, .92, 0, 1, .16, .7);
      for (const s of [-1, 1]) { part(g, ball(), C.eye, .82, .76, s * .2, .11, .12, .11, 1); part(g, box(), C.plum, .95, .5, s * .66, .8, .16, .18).rotation.y = s * .4; part(g, ball(), C.violet, 1.4, .52, s * .55, .32, .2, .26); part(g, cone(), C.bone, 1.72, .52, s * .45, .1, .4, .1).rotation.z = -1.57; }
      [[-.9, .8, .26], [-1.25, 1.25, .24], [-1.2, 1.75, .22], [-.8, 2.1, .2]].forEach(([x, y, r]) => part(g, ball(), C.plum, x, y, 0, r)); const tip = part(g, ball(), 0xff7a2a, -.36, 2.2, 0, .2, .2, .2, .4); g.userData.tip = tip;
      g.userData.legs = legs(g, 4, 1.05, .5, C.dark); return g; },
    3() { const g = new T.Group(); const b = new T.Group(); part(b, ball(), C.plum, 0, 0, 0, .85, .3, .34); part(b, cone(), C.brass, 1, -.02, 0, .14, .5, .14).rotation.z = -1.57; part(b, box(), C.violet, -.85, .06, 0, .6, .07, .62);
      for (const s of [-1, 1]) { part(b, ball(), C.eye, .62, .16, s * .16, .1, .1, .1, 1); const w = new T.Group(); w.position.set(0, .1, s * .2); part(w, box(), C.violet, -.05, 0, s * .75, .72, .07, 1.35); part(w, box(), C.bone, -.36, 0, s * 1.2, .42, .06, .8); b.add(w); (g.userData.wings ||= []).push(w); w.userData.s = s; }
      b.position.y = 2.1; g.userData.body = b; g.add(b); return g; },
    4() { const g = new T.Group(); part(g, dome(), C.plum, -.1, .55, 0, 1.5, 1.15, 1.3); for (let i = 0; i < 3; i++) part(g, tube(), C.violet, -.75 + i * .55, 1.02, 0, .9 - Math.abs(i - 1) * .16, .12, .9 - Math.abs(i - 1) * .16).rotation.z = 1.57;
      const shield = part(g, box(), C.brass, 1.28, .85, 0, .22, 1.3, 2.2, 0); part(g, box(), C.bone, 1.42, .85, 0, .06, 1, 1.8); for (const s of [-1, 0, 1]) part(g, tube(), C.dark, 1.55, 1.05, s * .55, .15, .5, .15).rotation.z = 1.57;
      for (const s of [-1, 1]) part(g, ball(), C.eye, 1.3, 1.62, s * .3, .13, .13, .13, 1); part(g, box(), 0xff7a2a, -1.45, .85, 0, .16, .5, .7, .6); g.userData.shield = shield; g.userData.legs = legs(g, 3, 1.7, .55, C.dark, .2); return g; },
    5() { const g = new T.Group(); part(g, ball(), C.dark, -.3, 1.2, 0, 1.9, .82, .88); part(g, ball(), C.plum, -1.5, 1.25, 0, 1, .7, .75); part(g, ball(), C.violet, 1.45, 1.7, 0, .85, .62, .66); part(g, box(), C.bone, 2.1, 1.42, 0, .75, .3, .55);
      for (let i = 0; i < 6; i++) part(g, cone(), C.brass, 1 - i * .55, 2.1 - Math.abs(i - 2) * .08, 0, .2, .7, .12).rotation.z = .5;
      for (const s of [-1, 1]) { part(g, ball(), C.eye, 1.98, 1.95, s * .32, .17, .17, .13, 1); part(g, ball(), C.violet, 1.1, 2.25, s * .45, .28, .32, .12); for (const z of [0, 1, 2]) part(g, cone(), 0xffffff, 2.05 + z * .17, 1.2, s * .22, .06, .26, .06).rotation.z = 3.14; }
      const t = part(g, box(), C.plum, -2.7, 1.5, 0, 1.6, .3, .3); t.rotation.z = -.5; g.userData.legs = legs(g, 2, 2, 1.1, C.dark, .3); return g; },
  };
  function floorPicture() {
    const c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d'); x.fillStyle = '#d3eddf'; x.fillRect(0, 0, 2048, 2048);
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, R = 60, H = R * Math.sqrt(3);
    for (let i = -1; i < 24; i++) for (let j = -1; j < 21; j++) { const cx = i * R * 1.5, cy = j * H + (i & 1 ? H / 2 : 0); x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(cx + Math.cos(k * 1.0472) * (R - 2.5), cy + Math.sin(k * 1.0472) * (R - 2.5)); x.closePath(); const v = rnd(); x.fillStyle = v < .12 ? '#bfe2d6' : v < .5 ? '#cfeadd' : v < .9 ? '#d9f1e5' : '#e8f7ec'; x.fill(); }
    x.strokeStyle = '#8fc9bd'; x.lineWidth = 16; for (const r of [340]) { x.beginPath(); x.arc(1024, 1024, r, 0, 7); x.stroke(); }
    x.lineWidth = 10; x.strokeStyle = '#e0a63a'; x.beginPath(); x.arc(1024, 1024, 372, 0, 7); x.stroke();
    // 가운데에 똬리를 튼 뱀 문장
    x.lineCap = 'round'; x.lineWidth = 44; x.strokeStyle = '#a5d6c9'; x.beginPath(); for (let a = 0; a < 15; a += .1) { const r = 40 + a * 14; x.lineTo(1024 + Math.cos(a) * r, 1024 + Math.sin(a) * r); } x.stroke();
    x.lineWidth = 12; x.strokeStyle = '#d3eddf'; x.setLineDash([26, 30]); x.stroke(); x.setLineDash([]);
    for (let k = 0; k < 24; k++) { x.save(); x.translate(1024, 1024); x.rotate(k * Math.PI / 12); x.fillStyle = k % 2 ? '#e0a63a' : '#e2492f'; x.beginPath(); x.moveTo(958, -52); x.lineTo(1012, 0); x.lineTo(958, 52); x.closePath(); x.fill(); x.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function arena(scene) {
    const f = new T.Mesh(new T.CircleGeometry(30.6, 96), new T.MeshToonMaterial({ map: floorPicture(), gradientMap: steps })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
    const rim = new T.Mesh(new T.TorusGeometry(30.9, .55, 10, 120), toon(C.brass)); rim.rotation.x = Math.PI / 2; rim.position.y = .2; rim.castShadow = true; scene.add(rim);
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, p = new T.Group(); p.position.set(Math.cos(a) * 31.6, 0, Math.sin(a) * 31.6); part(p, tube(), C.bone, 0, 1, 0, .4, 2.2, .4); part(p, ball(), k % 2 ? C.coral : C.brass, 0, 2.35, 0, .55); scene.add(p); }
    const side = new T.Mesh(new T.CylinderGeometry(31.4, 34, 6, 96, 1, true), toon(0xc98d5e)); side.position.y = -3; scene.add(side);
    const d = new T.PlaneGeometry(420, 420, 70, 70), p = d.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); p.setZ(i, (Math.sin(x * .05 + Math.sin(y * .04) * 2) * 2.6 + Math.sin(y * .083 + x * .02) * 1.5) * Math.min(1, Math.max(0, (r - 38) / 40)) - 5); } d.computeVertexNormals();
    const dunes = new T.Mesh(d, new T.MeshToonMaterial({ color: 0xefb983, gradientMap: steps })); dunes.rotation.x = -Math.PI / 2; dunes.receiveShadow = false; scene.add(dunes);
    let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * .16, r = 85 + rnd() * 70, w = 7 + rnd() * 13, h = 9 + rnd() * 20, m = new T.Mesh(new T.CylinderGeometry(w * .72, w, h, 7), toon([0xd9694f, 0xc85a53, 0xe58a62][i % 3])); m.position.set(Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r); m.rotation.y = rnd() * 3; scene.add(m); const cap = new T.Mesh(new T.CylinderGeometry(w * .74, w * .78, h * .16, 7), toon(0xf6cfa0)); cap.position.copy(m.position); cap.position.y += h * .22; cap.rotation.y = m.rotation.y; scene.add(cap); }
    const sky = new T.Mesh(new T.SphereGeometry(200, 24, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){vec3 a=vec3(1.,.86,.62),b=vec3(.47,.79,.80),c=vec3(.13,.52,.60);gl_FragColor=vec4(h<.22?mix(a,b,smoothstep(-.02,.22,h)):mix(b,c,smoothstep(.22,.9,h)),1.);}' })); scene.add(sky);
  }
  function pillar() { const g = new T.Group(); part(g, tube(), C.bone, 0, .35, 0, 1.62, .7, 1.62); part(g, tube(), 0xe9b98d, 0, 1.6, 0, 1.2, 2.2, 1.2); part(g, tube(), C.coral, 0, 1.9, 0, 1.26, .3, 1.26); part(g, dome(), C.brass, 0, 2.7, 0, 1.3, .7, 1.3); return g; }
  return { C, toon, part, ball, box, cone, ring, tube, head, tail, beasts, arena, pillar };
})();
