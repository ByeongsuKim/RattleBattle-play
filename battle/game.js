// 화면과 조작. 규칙은 여기에 없습니다. 매 프레임 Rattle 프로그램에 입력을 주고, 돌아온 상태를 그립니다.
if (!window.NO3D) {
  const $ = id => document.getElementById(id), T = THREE, { C } = Models, TAU = Math.PI * 2, M = .001;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CARDS = [['빠른 태엽', '더 자주 쏩니다.'], ['무거운 독니', '탄과 돌진의 위력이 커집니다.'], ['갈래 혀', '한 번에 나가는 탄이 하나 늘어납니다.'], ['강철 비늘', '최대 비늘이 늘고 바로 회복합니다. 몸도 길어집니다.'], ['용수철 등뼈', '돌진을 더 자주 씁니다.'], ['큰 방울', '방울이 더 넓게 퍼지고 빨리 돌아옵니다.'], ['조이는 힘', '똬리가 훨씬 세집니다.'], ['자석 이빨', '태엽을 멀리서 끌어오고 더 많이 회복합니다.']];
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  let core, now, old, mode = 'title', level = store.get('rb-level', 1), bests = store.get('rb-best', [0, 0, 0]), autoAim = store.get('rb-aim', false), touch = matchMedia('(pointer:coarse)').matches, frame = 0;

  // ── Rattle 프로그램이 쓴 숫자를 풉니다.
  function parse(bytes) {
    const v = new Int32Array(bytes.slice().buffer); let i = 1; const at = i; i += 40;
    const list = n => { const c = v[i++], a = []; for (let k = 0; k < c; k++) { a.push(v.subarray(i, i + n)); i += n; } return a; };
    const g = v.subarray(at, at + 40), s = { tick: g[0], phase: g[1], wave: g[2], level: g[3], x: g[4] * M, y: g[5] * M, angle: g[6], aim: g[7], speed: g[8], hp: g[9], full: g[10], dash: g[11], dashWait: g[12], shakeWait: g[13], safe: g[14], coil: g[15], score: g[16], kills: g[17], combo: g[18], comboClock: g[19], ups: g.subarray(20, 28), cards: g.subarray(28, 31), left: g[31] };
    s.segs = list(2); s.pillars = list(2); s.foes = list(14).map(f => ({ kind: f[0], id: f[1], x: f[2] * M, y: f[3] * M, angle: f[4], hp: f[5], full: f[6], landing: f[7], stun: f[8], mode: f[9], clock: f[10], flash: f[11], ax: f[12] * M, ay: f[13] * M })); s.shots = list(4); s.items = list(4); s.events = list(4); return s;
  }
  const rad = a => a * TAU / 4096, low = v => v & 255, high = v => v >> 8 & 255;
  function step(cmd) { old = now; now = parse(core.send(new Uint8Array(cmd))); if (!old || cmd[0] === 1) old = now; for (const e of now.events) happen(e[0], e[1] * M, e[2] * M, e[3]); }

  // ── 장면
  const canvas = $('view'), gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.fog = new T.Fog(0xf5cfa0, 60, 190); const cam = new T.PerspectiveCamera(46, 1, .5, 420);
  scene.add(new T.HemisphereLight(0xfff1d8, 0xd98f6a, 1.25)); const sun = new T.DirectionalLight(0xfff0cf, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  Models.arena(scene);
  const dummy = new T.Object3D(), many = (g, m, n, shadow) => { const x = new T.InstancedMesh(g, m, n); x.castShadow = shadow; x.receiveShadow = shadow; x.frustumCulled = false; x.count = 0; scene.add(x); return x; };
  const put = (mesh, i, x, y, z, sx, sy, sz, ry = 0, rz = 0) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); };
  const head = Models.head(), tail = Models.tail(); scene.add(head, tail);
  const body = many(Models.ball(), new T.MeshToonMaterial({ gradientMap: Models.toon(C.coral).gradientMap }), 40, true), plates = many(Models.box(), Models.toon(C.brass), 40, true);
  { const a = new T.Color(C.coral), b = new T.Color(C.cream); for (let i = 0; i < 40; i++) body.setColorAt(i, i % 4 === 3 ? b : a); }
  const mine = many(Models.ball(), Models.toon(0x1fb5ae, .55), 160, false), theirs = many(Models.ball(), Models.toon(0xff4f8b, .7), 160, false), rimmed = many(Models.ball(), new T.MeshBasicMaterial({ color: C.dark, side: T.BackSide }), 160, false);
  const bits = many(Models.box(), new T.MeshToonMaterial({ gradientMap: Models.toon(C.coral).gradientMap }), 500, false); for (let i = 0; i < 500; i++) bits.setColorAt(i, new T.Color(1, 1, 1));
  const gears = many(new T.TorusGeometry(.34, .13, 8, 8), Models.toon(C.brass, .25), 32, true);
  const pillars = Array.from({ length: 7 }, () => { const p = Models.pillar(); scene.add(p); return p; });
  const flat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
  const disc = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), hoop = new T.RingGeometry(.9, 1, 56).rotateX(-Math.PI / 2), lane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0);
  const marks = []; let marked = 0;
  function mark(g, color, opacity, x, y, sx, sz, turn = 0, h = .05) { let m = marks[marked]; if (!m) { m = new T.Mesh(g, flat(color, opacity)); scene.add(m); marks.push(m); } marked++; m.visible = true; m.geometry = g; m.material.color.setHex(color); m.material.opacity = opacity; m.position.set(x, h + marked * .0004, -y); m.scale.set(sx, 1, sz); m.rotation.y = turn; }
  // 맞으면 하얗게 번쩍이는 재료
  const white = new T.MeshBasicMaterial({ color: 0xffffff }), iced = new T.MeshToonMaterial({ color: 0x8fd6d2, gradientMap: Models.toon(C.coral).gradientMap });
  const herd = new Map();

  // ── 효과
  const dust = [], waves = [], words = []; let shake = 0, hush = 0, loops = [];
  function spray(x, y, color, n, power, h = .8, size = .2) { if (still) n = n >> 2; for (let i = 0; i < n && dust.length < 480; i++) { const a = Math.random() * TAU, p = power * (.35 + Math.random()); dust.push({ x, y, h, vx: Math.cos(a) * p, vy: Math.sin(a) * p, vh: 2 + Math.random() * power, t: .5 + Math.random() * .5, size: size * (.5 + Math.random()), color, spin: Math.random() * 6 }); } }
  const ringOut = (x, y, r, color, t = .5) => waves.push({ x, y, r, color, t, full: t });
  const word = (x, y, text, color, size = 20) => { if (words.length < 40) words.push({ x: x + (Math.random() - .5) * .8, y, text, color, size, t: .8 }); };
  function happen(kind, x, y, v) {
    const S = Sound.play, live = mode === 'play';
    if (live) ({ 1: 'shoot', 2: 'hit', 3: 'kill', 4: 'hurt', 5: 'dash', 6: 'rattle', 7: 'coil', 8: 'pick', 9: 'wave', 10: 'clear', 11: 'boss', 12: 'block', 13: 'foe', 14: 'over', 15: 'won', 16: 'burst', 17: 'bite' })[kind] && S({ 1: 'shoot', 2: 'hit', 3: 'kill', 4: 'hurt', 5: 'dash', 6: 'rattle', 7: 'coil', 8: 'pick', 9: 'wave', 10: 'clear', 11: 'boss', 12: 'block', 13: 'foe', 14: 'over', 15: 'won', 16: 'burst', 17: 'bite' }[kind]);
    if (kind === 2) { spray(x, y, 0xffd98a, 3, 4); word(x, y, v, '#fff', v >= 40 ? 30 : 19); }
    else if (kind === 3) { spray(x, y, C.plum, v === 5 ? 90 : 16, v === 5 ? 13 : 7, 1, .32); spray(x, y, C.brass, v === 5 ? 60 : 8, 8, 1, .22); ringOut(x, y, v === 5 ? 9 : 2.4, 0xffffff); shake = Math.max(shake, v === 5 ? 1.4 : v === 4 ? .5 : .18); }
    else if (kind === 4) { spray(now.x, now.y, C.coral, 14, 7, .8, .26); word(now.x, now.y, '-' + v, '#ff6a4d', 30); shake = Math.max(shake, .7); hush = still ? 0 : 5; }
    else if (kind === 5) spray(x, y, 0xffffff, 10, 5, .3, .3);
    else if (kind === 6) { ringOut(x, y, v * M, C.brass, .6); ringOut(x, y, v * M * .7, 0xffffff, .5); shake = Math.max(shake, .5); }
    else if (kind === 7) { loops.push({ points: now.segs.slice(0, v + 1).map(p => [p[0] * M, p[1] * M]), t: .5 }); shake = Math.max(shake, .9); hush = still ? 0 : 6; if (live) say('똬리!', 700); }
    else if (kind === 8) { spray(x, y, C.brass, 6, 4, .6, .14); word(x, y, '+', '#1d7f86', 26); }
    else if (kind === 9 && live) { say('제 ' + v + ' 파', 1500); tips(v); } else if (kind === 11 && live) { say('강철 몽구스', 2000); tips(v); }
    else if (kind === 12) spray(x, y, C.brass, 4, 6, 1, .13);
    else if (kind === 14) { spray(x, y, C.coral, 70, 11, 1, .35); shake = 1.3; } else if (kind === 16) ringOut(x, y, 5, 0xff4f8b, .4); else if (kind === 17) spray(x, y, 0xffffff, 8, 7, 1, .2);
  }
  let sayClock, tipClock; const say = (t, ms) => { $('say').textContent = t; $('say').classList.add('on'); clearTimeout(sayClock); sayClock = setTimeout(() => $('say').classList.remove('on'), ms); };
  const tip = t => { $('tip').textContent = t; $('tip').classList.add('on'); clearTimeout(tipClock); tipClock = setTimeout(() => $('tip').classList.remove('on'), 6500); };
  function tips(w) { const t = { 1: touch ? '왼쪽을 끌어 움직이세요. 공격은 저절로 합니다.' : 'WASD로 움직이고, 마우스 왼쪽 버튼을 누르고 있으면 계속 쏩니다.', 2: '적을 빙 둘러 머리를 몸통에 대 보세요. 고리 안의 적이 으스러집니다.', 3: '매는 바닥에 표시한 줄을 따라 내리꽂힙니다. 옆으로 비키세요.', 4: '방패벌레는 앞이 단단합니다. 뒤를 노리거나, 방울로 멈추거나, 똬리로 조이세요.', 5: '몽구스가 바닥에 길을 그리면 곧 달려듭니다. 돌진 중에는 맞지 않아요.' }[w]; if (t) tip(t); }

  // ── 조작
  const keys = new Set(), mouse = { x: 0, y: 0, down: false, right: false }, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; let tapDash = 0, tapShake = 0;
  const useTouch = v => { touch = v; document.body.classList.toggle('touch', v); }; useTouch(touch);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; keys.add(e.code); Sound.wake(); if (/Arrow|Space/.test(e.code) && mode === 'play') e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') mode === 'play' ? pause() : mode === 'pause' && resume(); if (e.code === 'KeyM') flipSound(); if (e.code === 'KeyF') flipAim(); if (mode === 'choose' && /^Digit[123]$/.test(e.code)) take(+e.code[5] - 1); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mouse.down = false; if (mode === 'play') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointermove', e => { if (e.pointerId === stick.id) { stick.dx = e.clientX - stick.x; stick.dy = e.clientY - stick.y; const d = Math.hypot(stick.dx, stick.dy), k = d > 46 ? 46 / d : 1; $('stick').firstChild.style.transform = `translate(${stick.dx * k}px,${stick.dy * k}px)`; } else if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
  canvas.addEventListener('pointerdown', e => { Sound.wake(); if (e.pointerType === 'mouse') { if (touch) useTouch(false); if (e.button === 0) mouse.down = true; if (e.button === 2) tapShake = 8; return; } if (!touch) useTouch(true); if (mode === 'play' && stick.id === null && e.clientX < innerWidth * .62) { stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0; $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; } });
  const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; } else if (e.pointerType === 'mouse' && e.button === 0) mouse.down = false; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  $('dash').onpointerdown = e => { e.preventDefault(); tapDash = 8; }; $('shake').onpointerdown = e => { e.preventDefault(); tapShake = 8; };
  const caster = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), -.8), spot = new T.Vector3(), eye = new T.Vector2();
  function command() {
    const k = (...a) => a.some(c => keys.has(c)); let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0);
    if (stick.id !== null && Math.hypot(stick.dx, stick.dy) > 9) { x = stick.dx; y = -stick.dy; } const d = Math.hypot(x, y); if (d) { x = x / d * 120; y = y / d * 120; }
    let aim = now.angle, b = 0; if (!touch) { eye.set(mouse.x / innerWidth * 2 - 1, 1 - mouse.y / innerHeight * 2); caster.setFromCamera(eye, cam); if (caster.ray.intersectPlane(ground, spot)) aim = Math.round(Math.atan2(-spot.z - now.y, spot.x - now.x) / TAU * 4096); }
    aim = ((aim % 4096) + 4096) % 4096; if (touch) b |= 9 * (now.foes.some(f => !f.landing && Math.hypot(f.x - now.x, f.y - now.y) < 24) ? 1 : 0); else { if (mouse.down || k('KeyJ')) b |= 1; if (autoAim) b |= 8; }
    if (k('Space', 'ShiftLeft', 'KeyK') || tapDash > 0) b |= 2; if (k('KeyE', 'KeyL') || tapShake > 0) b |= 4; tapDash--; tapShake--;
    return [0, b, Math.round(x) + 128, Math.round(y) + 128, low(aim), high(aim), 0, 0];
  }
  // 첫 화면 뒤에서 혼자 싸우는 뱀
  function demo() { let fx = 0, fy = 0; const { x, y } = now; for (const f of now.foes) { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) + .1, w = 9 / (d * d); fx += dx / d * w; fy += dy / d * w; } const r = Math.hypot(x, y); if (r > 1) { fx -= x / r * (r / 22) ** 4; fy -= y / r * (r / 22) ** 4; } const a = Math.atan2(fy, fx) + Math.sin(now.tick / 45) * .8; return [0, 9 | (now.tick % 300 < 2 ? 4 : 0), Math.round(120 * Math.cos(a)) + 128, Math.round(120 * Math.sin(a)) + 128, 0, 0, 0, 0]; }

  // ── 흐름
  const show = id => { for (const s of ['title', 'choose', 'end', 'paused', 'load']) $(s).hidden = s !== id; $('hud').hidden = id === 'title' || id === 'load'; };
  const newGame = l => { const s = Math.random() * 2 ** 32 >>> 0; for (const h of herd.values()) scene.remove(h.g); herd.clear(); dust.length = words.length = waves.length = loops.length = 0; step([1, l, s & 255, s >> 8 & 255, s >> 16 & 255, s >>> 24, 0, 0]); now.pillars.forEach((p, i) => pillars[i].position.set(p[0] * M, 0, -p[1] * M)); };
  const title = () => { mode = 'title'; newGame(0); show('title'); Sound.heat(0); $('best').textContent = bests[level] ? '최고 ' + bests[level].toLocaleString() + '점' : ''; document.querySelectorAll('#levels button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === level)); };
  const play = () => { Sound.wake(); mode = 'play'; show(null); $('hud').hidden = false; newGame(level); clock = performance.now(); };
  const pause = () => { mode = 'pause'; show('paused'); $('resume').focus(); }; const resume = () => { mode = 'play'; show(null); $('hud').hidden = false; clock = performance.now(); };
  function offer() { mode = 'choose'; keys.clear(); mouse.down = false; $('cards').innerHTML = [...now.cards].map((c, i) => `<button id="card${i}"><b class="t">${CARDS[c][0]}</b><small>${CARDS[c][1]}</small><em>${now.ups[c] ? now.ups[c] + '단계에서 ' + (now.ups[c] + 1) + '단계로' : '새로 달기'}</em></button>`).join(''); [...$('cards').children].forEach((b, i) => b.onclick = () => take(i)); show('choose'); $('hud').hidden = false; }
  function take(i) { if (mode !== 'choose') return; Sound.play('click'); mode = 'play'; show(null); $('hud').hidden = false; step([2, i, 0, 0, 0, 0, 0, 0]); clock = performance.now(); }
  function finish(won) { mode = 'end'; const record = now.score > bests[level]; if (record) { bests[level] = now.score; store.set('rb-best', bests); } $('endname').textContent = won ? '사막을 지켜냈습니다' : '태엽이 멈췄습니다'; $('stats').innerHTML = [[now.score.toLocaleString(), record ? '점, 새 기록' : '점'], [now.wave, '파까지'], [now.kills, '마리 처치'], [Math.floor(now.tick / 3600) + ':' + String(Math.floor(now.tick / 60) % 60).padStart(2, '0'), '동안']].map(([a, b]) => `<div><b class="t">${a}</b>${b}</div>`).join(''); $('more').hidden = !won; show('end'); $('hud').hidden = false; $('again').focus(); }
  const flipSound = () => { Sound.wake(); $('waves').style.display = Sound.flip() ? '' : 'none'; }; const flipAim = () => { autoAim = !autoAim; store.set('rb-aim', autoAim); $('aimer').style.background = autoAim ? 'var(--brass)' : ''; if (mode === 'play') tip(autoAim ? '자동 조준을 켰습니다.' : '자동 조준을 껐습니다.'); };
  document.querySelectorAll('#levels button').forEach(b => b.onclick = () => { level = +b.dataset.l; store.set('rb-level', level); Sound.wake(); Sound.play('click'); document.querySelectorAll('#levels button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('best').textContent = bests[level] ? '최고 ' + bests[level].toLocaleString() + '점' : ''; });
  $('play').onclick = play; $('again').onclick = play; $('home').onclick = $('quit').onclick = title; $('resume').onclick = resume; $('pause').onclick = () => mode === 'play' && pause(); $('sound').onclick = flipSound; $('aimer').onclick = flipAim; $('more').onclick = () => { step([2, 0, 0, 0, 0, 0, 0, 0]); offer(); };
  $('waves').style.display = Sound.on ? '' : 'none'; $('aimer').style.background = autoAim ? 'var(--brass)' : '';

  // ── 그리기
  const mix = (a, b, t) => a + (b - a) * t, over = $('over'), ink = over.getContext('2d'), v3 = new T.Vector3(), focus = new T.Vector3(); let W = 0, H = 0, D = 1, clock = 0, spare = 0, jaw = 0, waveTurn = 0;
  function size() { if (innerWidth === W && innerHeight === H) return; W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, touch ? 1.6 : 2); gl.setPixelRatio(D); gl.setSize(W, H, false); over.width = W * D; over.height = H * D; cam.aspect = W / H; cam.updateProjectionMatrix(); }
  function drawSnake(t, time) {
    const a = old.segs, b = now.segs, n = b.length, P = b.map((p, i) => { const q = a[i] || p; return [mix(q[0], p[0], t) * M, mix(q[1], p[1], t) * M]; }), dead = now.phase === 3, blink = now.safe > 0 && now.dash === 0 && now.safe % 8 < 2;
    head.visible = !dead && !blink; tail.visible = !dead; body.count = plates.count = dead ? 0 : n - 2;
    head.position.set(P[0][0], 0, -P[0][1]); const turn = rad(old.angle + (((now.angle - old.angle + 6144) % 4096) - 2048) * t); head.rotation.y = turn; head.userData.gun.rotation.y = rad(now.aim) - turn; jaw = mix(jaw, now.dash > 0 ? .7 : 0, .3); head.userData.jaw.rotation.z = -jaw;
    for (let i = 1; i < n - 1; i++) { const [x, y] = P[i], q = P[i - 1], r = i === 1 ? .56 : .6 * (1 - .5 * (i / n) ** 2), h = .5 + Math.sin(time * 7 - i * .8) * .05, k = Math.atan2(q[1] - y, q[0] - x); put(body, i - 1, x, h, -y, r * 1.25, r * .92, r * 1.02, k); put(plates, i - 1, x, h + r * .86, -y, r * .9, .12, r * .75, k); }
    if (!blink) { body.instanceMatrix.needsUpdate = plates.instanceMatrix.needsUpdate = true; } else body.count = plates.count = 0;
    const e = P[n - 1], q = P[n - 2]; tail.position.set(e[0], 0, -e[1]); tail.rotation.y = Math.atan2(q[1] - e[1], q[0] - e[0]); const buzz = now.shakeWait > 0 && now.shakeWait > 395 - now.ups[5] * 60 ? 1 : .12; tail.children.forEach((m, i) => { m.position.z = Math.sin(time * 60 + i) * .12 * buzz * i; });
  }
  function drawFoes(t, time, dt) {
    const seen = new Set(), before = new Map(old.foes.map(f => [f.id, f]));
    for (const f of now.foes) { const o = before.get(f.id) || f, x = mix(o.x, f.x, t), y = mix(o.y, f.y, t); seen.add(f.id);
      let h = herd.get(f.id); if (!h) { h = { g: Models.beasts[f.kind](), kind: f.kind, parts: [] }; h.g.traverse(m => m.isMesh && h.parts.push([m, m.material])); scene.add(h.g); herd.set(f.id, h); }
      const g = h.g, u = g.userData, R = [0, .75, .95, .85, 1.5, 1.9][f.kind]; g.position.set(x, 0, -y); g.rotation.y = rad(o.angle + (((f.angle - o.angle + 6144) % 4096) - 2048) * t);
      const look = f.flash > 2 ? 'hit' : f.stun > 0 ? 'ice' : ''; if (look !== h.look) { h.look = look; for (const [m, own] of h.parts) m.material = look === 'hit' ? white : look === 'ice' ? iced : own; }
      if (f.landing > 0) { const k = 1 - f.landing / 60; g.position.y = (1 - k) ** 2 * 26; mark(hoop, C.plum, .9, x, y, R * 1.5, R * 1.5); mark(disc, C.plum, .35, x, y, R * 1.5 * k, R * 1.5 * k); if (f.landing === 1) { spray(x, y, 0xffffff, 8, 4, .2, .25); } }
      const go = f.stun ? 0 : 1; u.legs?.forEach(l => { l.rotation.y = Math.sin(time * 16 * go + l.userData.phase) * .3 * go; });
      if (f.kind === 3) { u.wings.forEach(w => w.rotation.x = w.userData.s * (f.mode === 2 ? .5 : Math.sin(time * 13 + f.id) * .5 * go)); u.body.position.y = f.mode === 2 ? .9 : 2.1 + Math.sin(time * 3 + f.id) * .15; if (f.mode === 1) { const a = Math.atan2(f.ay - f.y, f.ax - f.x); mark(lane, 0xff4f8b, .4 + .2 * Math.sin(time * 30), x, y, 15.5, 1.7, a); } }
      if (f.kind === 2) { u.tip.scale.setScalar(f.mode === 1 ? .2 + .16 * (1 - f.clock / 24) : .2); if (f.mode === 1 && !f.stun) mark(lane, 0xff7a2a, .45, x, y, 9, .16, rad(f.angle), .08); }
      if (f.kind === 4 && f.mode === 1 && !f.stun) for (const s of [-170, 0, 170]) mark(lane, 0xff7a2a, .3, x, y, 8, .4, rad(f.angle + s));
      if (f.kind === 5) { if (f.mode === 1) mark(lane, 0xff4f8b, .38 + .2 * Math.sin(time * 26), x, y, 16, 3.6, rad(f.angle)); if (f.mode === 3) { mark(disc, 0xff4f8b, .35, x, y, 4 * (1 - f.clock / 52), 4 * (1 - f.clock / 52)); g.position.y = .25 + Math.sin(time * 50) * .06; } if (f.mode === 4) g.rotation.z = Math.sin(time * 40) * .05; if (f.mode === 2) spray(x, y, 0xf5cfa0, 1, 3, .2, .35); }
      if (f.stun && f.landing === 0) mark(hoop, C.teal, .8, x, y, R * 1.3, R * 1.3);
    }
    for (const [id, h] of herd) if (!seen.has(id)) { scene.remove(h.g); herd.delete(id); }
  }
  function drawRest(t, time, dt) {
    let a = 0, b = 0, c = 0; const before = new Map(old.shots.map(s => [s[3], s])); for (const s of now.shots) { const o = before.get(s[3]), near = o && o[0] === s[0] && Math.hypot(o[1] - s[1], o[2] - s[2]) < 900 ? o : s, x = mix(near[1], s[1], t) * M, y = mix(near[2], s[2], t) * M; if (s[0] === 1) put(mine, a++, x, .95, -y, .46, .15, .15, near === s ? 0 : Math.atan2(s[2] - near[2], s[1] - near[1])); else { const r = s[0] === 3 ? .46 : .28; put(theirs, b, x, .8, -y, r, r, r); put(rimmed, b++, x, .8, -y, r * 1.24, r * 1.24, r * 1.24); } }
    mine.count = a; theirs.count = rimmed.count = b; mine.instanceMatrix.needsUpdate = theirs.instanceMatrix.needsUpdate = rimmed.instanceMatrix.needsUpdate = true;
    for (const i of now.items) { if (i[3] < 180 && (i[3] >> 3) & 1) continue; const s = i[0] === 2 ? 1.7 : 1; put(gears, c++, i[1] * M, .7 + Math.sin(time * 4 + i[1]) * .12, -i[2] * M, s, s, s, time * 3); } gears.count = c; gears.instanceMatrix.needsUpdate = true;
    const col = new T.Color(); for (let i = dust.length - 1; i >= 0; i--) { const p = dust[i]; p.t -= dt; if (p.t <= 0) { dust[i] = dust[dust.length - 1]; dust.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vh -= 20 * dt; p.h += p.vh * dt; if (p.h < .1) { p.h = .1; p.vh *= -.4; p.vx *= .7; p.vy *= .7; } } dust.forEach((p, i) => { const s = p.size * Math.min(1, p.t * 3); put(bits, i, p.x, p.h, -p.y, s, s, s, p.spin + time * 5, time * 4); bits.setColorAt(i, col.setHex(p.color)); }); bits.count = dust.length; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true;
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t -= dt; if (w.t <= 0) { waves.splice(i, 1); continue; } const k = 1 - (w.t / w.full) ** 2; mark(hoop, w.color, w.t / w.full, w.x, w.y, w.r * k, w.r * k, 0, .3); }
    for (let i = loops.length - 1; i >= 0; i--) { const l = loops[i]; if (!l.mesh) { const s = new T.Shape(l.points.map(p => new T.Vector2(p[0], p[1]))); l.mesh = new T.Mesh(new T.ShapeGeometry(s), flat(C.coral, .8)); l.mesh.rotation.x = -Math.PI / 2; l.mesh.position.y = .12; scene.add(l.mesh); } l.t -= dt; l.mesh.material.opacity = l.t * 1.6; if (l.t <= 0) { scene.remove(l.mesh); l.mesh.geometry.dispose(); loops.splice(i, 1); } }
  }
  function drawCamera(t, time, dt) {
    const x = mix(old.x, now.x, t), y = mix(old.y, now.y, t), tall = Math.max(1, 1.15 / Math.max(.55, cam.aspect)); shake = Math.max(0, shake - dt * 2.6); const s = still ? 0 : shake * shake * .5;
    if (mode === 'title') { waveTurn += dt * .07; const wide = W > 640; v3.set(x + Math.cos(waveTurn) * 15, 8.5, -y + Math.sin(waveTurn) * 15); cam.position.lerp(v3, .03); focus.lerp(v3.set(x, .5, -y), .06); cam.lookAt(focus); cam.setViewOffset(W, H, wide ? -W * .17 : 0, wide ? 0 : H * .2, W, H); }
    else { if (cam.view) cam.clearViewOffset(); const lx = touch ? 0 : Math.cos(rad(now.aim)) * 2, ly = touch ? 0 : Math.sin(rad(now.aim)) * 2; { const fx = x + lx, fy = y + ly, r = Math.hypot(fx, fy), k = r > 20 ? (20 + (r - 20) * .35) / r : 1; focus.lerp(v3.set(fx * k, 0, -fy * k), 1 - Math.exp(-dt * 7)); } cam.position.set(focus.x + Math.sin(time * 61) * s, 21 * tall + Math.sin(time * 47) * s, focus.z + 15.5 * tall); cam.lookAt(focus.x + Math.sin(time * 53) * s, 0, focus.z); }
    sun.position.set(x - 16, 34, -y + 12); sun.target.position.set(x, 0, -y);
  }
  function drawOver(dt) {
    ink.setTransform(D, 0, 0, D, 0, 0); ink.clearRect(0, 0, W, H); if (mode === 'title') { words.length = 0; return; } ink.textAlign = 'center'; ink.lineJoin = 'round';
    for (let i = words.length - 1; i >= 0; i--) { const w = words[i]; w.t -= dt; if (w.t <= 0) { words.splice(i, 1); continue; } v3.set(w.x, 1.8 + (0.8 - w.t) * 2.4, -w.y).project(cam); ink.globalAlpha = Math.min(1, w.t * 3); ink.font = `400 ${w.size}px "Black Han Sans",sans-serif`; ink.lineWidth = 5; ink.strokeStyle = '#3a1230'; ink.fillStyle = w.color; const X = (v3.x + 1) * W / 2, Y = (1 - v3.y) * H / 2; ink.strokeText(w.text, X, Y); ink.fillText(w.text, X, Y); } ink.globalAlpha = 1;
    for (const f of now.foes) { v3.set(f.x, 1, -f.y).project(cam); const X = v3.x, Y = v3.y; if (Math.abs(X) > 1 || Math.abs(Y) > 1) { const k = .93 / Math.max(Math.abs(X), Math.abs(Y)), a = Math.atan2(-Y * H, X * W); ink.save(); ink.translate((X * k + 1) * W / 2, (1 - Y * k) * H / 2); ink.rotate(a); ink.fillStyle = f.kind === 5 ? '#e2492f' : '#5a2466'; ink.beginPath(); ink.moveTo(13, 0); ink.lineTo(-8, -9); ink.lineTo(-8, 9); ink.fill(); ink.restore(); } else if (f.kind !== 5 && f.hp < f.full && !f.landing) { const w = f.kind === 4 ? 56 : 34, x = (X + 1) * W / 2 - w / 2, y = (1 - Y) * H / 2 - 38; ink.fillStyle = '#3a1230aa'; ink.fillRect(x - 2, y - 2, w + 4, 8); ink.fillStyle = '#fff3da'; ink.fillRect(x, y, w * f.hp / f.full, 4); } }
    if (!touch && mode === 'play') { ink.strokeStyle = '#3a1230'; ink.lineWidth = 5; ink.beginPath(); ink.arc(mouse.x, mouse.y, 12, 0, 7); ink.stroke(); ink.strokeStyle = '#fff3da'; ink.lineWidth = 2.5; ink.stroke(); }
    if (now.safe > 20 && now.dash === 0) { const g = ink.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .7); g.addColorStop(0, '#e2492f00'); g.addColorStop(1, '#e2492f88'); ink.fillStyle = g; ink.fillRect(0, 0, W, H); }
  }
  let last = {}; const text = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function drawHud() {
    text('hp', now.hp + ' / ' + now.full); $('hpbar').style.width = now.hp / now.full * 100 + '%'; text('points', now.score.toLocaleString()); text('combo', now.combo > 1 ? '연속 ' + now.combo + '  ×' + Math.min(10, now.combo) : ''); text('wave', '제 ' + now.wave + ' 파  남은 적 ' + (now.left + now.foes.length));
    const cool = (id, v, full) => { $(id).firstChild.style.height = v / full * 100 + '%'; $(id).classList.toggle('ready', v === 0); }; cool('dash', now.dashWait, Math.max(35, 100 - now.ups[4] * 18)); cool('shake', now.shakeWait, Math.max(180, 420 - now.ups[5] * 60));
    const boss = now.foes.find(f => f.kind === 5); $('boss').hidden = !boss; if (boss) $('bossbar').style.width = Math.max(0, boss.hp / boss.full * 100) + '%'; document.body.style.cursor = mode === 'play' && !touch ? 'none' : '';
  }
  function draw(time) {
    requestAnimationFrame(draw); const dt = Math.min(.1, (time - clock) / 1000); clock = time; size(); frame++;
    if (mode === 'play' || mode === 'title') { spare += dt * 60; if (hush > 0) { hush -= dt * 60; spare = Math.min(spare, .99); } let rounds = 0; while (spare >= 1 && rounds++ < 6 && (mode === 'play' || mode === 'title')) { spare--; step(mode === 'title' ? demo() : window.__battle.drive ? window.__battle.drive(now) : command());
        if (mode === 'title') { if (now.phase === 3 || now.phase === 4) newGame(0); else if (now.phase === 2) step([2, 0, 0, 0, 0, 0, 0, 0]); } else if (now.phase === 2) { setTimeout(offer, 650); mode = 'wait'; } else if (now.phase === 3) { setTimeout(() => finish(false), 1300); mode = 'wait'; } else if (now.phase === 4) { setTimeout(() => finish(true), 1300); mode = 'wait'; } } if (rounds >= 6) spare = 0;
      if (mode === 'play') Sound.heat(Math.min(1, .3 + now.foes.length / 14 + (now.foes.some(f => f.kind === 5) ? .4 : 0))); }
    const t = mode === 'play' || mode === 'title' ? Math.min(1, spare) : 1, s = time / 1000, live = mode === 'pause' ? 0 : dt; marked = 0; drawSnake(t, s); drawFoes(t, s, live); drawRest(t, s, live); for (let i = marked; i < marks.length; i++) marks[i].visible = false; drawCamera(t, s, dt); gl.render(scene, cam); drawOver(live); if (mode !== 'title') drawHud();
  }
  RattleProgram.load(RATTLE_CORE).then(c => { core = c; document.fonts?.load('20px "Black Han Sans"').catch(() => {}); title(); cam.position.set(20, 9, 12); clock = performance.now(); requestAnimationFrame(draw); window.__battle = { get now() { return now; }, get mode() { return mode; }, play, step, take, get frame() { return frame; } }; }).catch(e => { $('loading').textContent = '이 브라우저에서는 시작할 수 없습니다. ' + e.message; });
}
