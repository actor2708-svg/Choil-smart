/* 교육용 가상 스마트팩토리. 브라우저 안에서만 계산하며 서버 요청이나 저장을 하지 않습니다. */
(() => {
  'use strict';
  const root = document.getElementById('sf');
  if (!root) return;
  const $ = (id) => document.getElementById('sf-' + id);
  const NS = 'http://www.w3.org/2000/svg';

  // 배치 (SVG 좌표). index.html의 그림과 맞춰져 있으므로 함께 바꿔야 합니다.
  const SHOULDER = [95, 255], ARM1 = 300, ARM2 = 270; // 어깨 위치와 두 팔의 길이
  const GRIP = 66;                                   // 손목에서 제품 중심까지
  const BELT_Y = 428, SENSOR_X = 225, STOP_X = 320, GAP = 150, BELT_SPEED = 95;
  const HOVER = [STOP_X, 310], PICK = [STOP_X, BELT_Y - GRIP], CHECK = [545, 250];
  const BIN_X = { good: 490, bad: 625 }, REST_Y = 486, SINK_Y = 542, BIN_WRIST_Y = REST_Y - GRIP;
  const OPEN = 31, CLOSED = 22;                      // 집게 손가락이 벌어진 정도

  const line = (a, b) => [a, a, b, b];
  // 곡선 경로: 제품을 먼저 수직으로 들어 올리고, 보관함에는 위에서 수직으로 내려간다.
  const toBin = (k) => [CHECK, [BIN_X[k], 250], [BIN_X[k], 300], [BIN_X[k], BIN_WRIST_Y]];
  const back = (k) => [[BIN_X[k], BIN_WRIST_Y], [BIN_X[k], 240], [k === 'good' ? 330 : 340, 255], HOVER];

  const j1 = $('j1'), j2 = $('j2'), j3 = $('j3'), f1 = $('f1'), f2 = $('f2'), layer = $('products');
  const rollers = Array.from(root.querySelectorAll('.sf-roller')).map((n) => [n, n.getAttribute('transform')]);
  const steps = Array.from($('steps').children);
  const show = (node, on) => { node.style.display = on ? '' : 'none'; };
  const deg = (r) => (r * 180 / Math.PI).toFixed(2);
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const bezier = (p, t) => [0, 1].map((i) => { const u = 1 - t; return u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]; });

  let state = 'idle', s, raf = 0, last = 0, onScreen = true, batch = [], firstBatch = true;

  // 4개 중 1개가 불량. 첫 묶음은 불량을 금방 볼 수 있게 2~3번째에 넣는다.
  function nextIsBad() {
    if (!batch.length) {
      const at = firstBatch ? 1 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 4);
      batch = [0, 1, 2, 3].map((i) => i === at); firstBatch = false;
    }
    return batch.shift();
  }
  function addProduct(x) {
    const bad = nextIsBad(), node = document.createElementNS(NS, 'use');
    node.setAttribute('href', bad ? '#sf-ng' : '#sf-ok'); layer.append(node);
    s.items.push({ node, bad, x, y: BELT_Y, where: 'belt' });
  }
  function fresh() {
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    batch = []; firstBatch = true;
    s = { items: [], wrist: HOVER.slice(), finger: OPEN, phase: 'wait', t: 0, held: null, belt: 0, good: 0, bad: 0, verdict: '' };
    addProduct(110);
  }

  // 역기구학: 손목이 갈 위치로부터 어깨·팔꿈치·손목 관절의 각도를 구한다.
  function pose() {
    const dx = s.wrist[0] - SHOULDER[0], dy = s.wrist[1] - SHOULDER[1];
    const d = Math.min(Math.hypot(dx, dy), ARM1 + ARM2 - 0.1);
    const a1 = Math.atan2(dy, dx) - Math.acos((ARM1 * ARM1 + d * d - ARM2 * ARM2) / (2 * ARM1 * d));
    const a2 = Math.PI - Math.acos((ARM1 * ARM1 + ARM2 * ARM2 - d * d) / (2 * ARM1 * ARM2));
    j1.setAttribute('transform', `translate(${SHOULDER}) rotate(${deg(a1)})`);
    j2.setAttribute('transform', `translate(${ARM1} 0) rotate(${deg(a2)})`);
    j3.setAttribute('transform', `translate(${ARM2} 0) rotate(${deg(-a1 - a2)})`); // 집게는 항상 아래를 향한다
    f1.setAttribute('transform', `translate(${-s.finger} 0)`);
    f2.setAttribute('transform', `translate(${s.finger} 0)`);
  }

  const go = (phase) => { s.phase = phase; s.t = 0; };
  // 시간이 정해진 동작을 진행하고 0~1 진행률을 돌려준다.
  const progress = (dt, seconds) => { s.t += dt; return Math.min(1, s.t / seconds); };
  const follow = (path, p) => { s.wrist = bezier(path, ease(p)); };

  function update(dt) {
    // 컨베이어: 맨 앞 제품이 집는 위치에 오면 멈추고, 로봇이 들어 올린 뒤 다시 움직인다.
    const onBelt = s.items.filter((i) => i.where === 'belt');
    const front = onBelt[0];
    s.moving = !!front && front.x < STOP_X && !(s.held && s.phase !== 'inspect' && s.phase !== 'sort' && s.phase !== 'release' && !(s.phase === 'lift' && s.t > 0.55));
    if (s.moving) {
      const move = Math.min(BELT_SPEED * dt, STOP_X - front.x);
      onBelt.forEach((i) => { i.x += move; });
      s.belt += move;
    }
    const tail = onBelt[onBelt.length - 1];
    if (!tail) addProduct(STOP_X - GAP); else if (tail.x > 20 + GAP - 40) addProduct(tail.x - GAP);
    s.sensed = onBelt.some((i) => Math.abs(i.x - SENSOR_X) < 22);

    let p;
    switch (s.phase) {
      case 'wait': if (front && front.x >= STOP_X) go('descend'); break;
      case 'descend': p = progress(dt, 0.6); follow(line(HOVER, PICK), p); if (p === 1) go('grip'); break;
      case 'grip': p = progress(dt, 0.35); s.finger = OPEN + (CLOSED - OPEN) * ease(p);
        if (p === 1) { s.held = front; front.where = 'arm'; go('lift'); } break;
      case 'lift': p = progress(dt, 1.4); follow([PICK, [STOP_X, 280], [420, 250], CHECK], p); if (p === 1) go('inspect'); break;
      case 'inspect': p = progress(dt, 1.9);
        if (p > 0.6 && !s.verdict) {
          s.verdict = s.held.bad ? 'bad' : 'good';
          s.items.forEach((i) => { if (i.where === s.verdict) i.where = 'sink'; }); // 보관함 안 제품을 내려 자리를 비운다
        }
        if (p === 1) go('sort'); break;
      case 'sort': p = progress(dt, 1.4); follow(toBin(s.verdict), p); if (p === 1) go('release'); break;
      case 'release': p = progress(dt, 0.35); s.finger = CLOSED + (OPEN - CLOSED) * ease(p);
        if (p === 1) { s.held.where = s.verdict; s[s.verdict]++; s.from = s.verdict; s.held = null; s.verdict = ''; go('return'); } break;
      case 'return': p = progress(dt, 1.4); follow(back(s.from), p); if (p === 1) go('wait'); break;
    }
    if (s.held) { s.held.x = s.wrist[0]; s.held.y = s.wrist[1] + GRIP; }
    s.items = s.items.filter((i) => {
      if (i.where !== 'sink') return true;
      i.y = Math.min(SINK_Y, i.y + 60 * dt);
      if (i.y < SINK_Y) return true;
      i.node.remove(); return false; // 불투명한 보관함 앞판 뒤로 완전히 내려간 뒤에만 정리
    });
  }

  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  function draw() {
    pose();
    s.items.forEach((i) => i.node.setAttribute('transform', `translate(${i.x.toFixed(2)} ${i.y.toFixed(2)})`));
    $('belt').setAttribute('stroke-dashoffset', (-s.belt % 25).toFixed(1));
    rollers.forEach(([n, base]) => n.setAttribute('transform', `${base} rotate(${(s.belt / 10 * 57.3 % 360).toFixed(1)})`));

    const on = state === 'running', active = state !== 'idle', checking = active && s.phase === 'inspect';
    $('sensor-led').setAttribute('fill', active && s.sensed ? '#35E0BD' : '#587890');
    $('beam').setAttribute('stroke-opacity', active ? 1 : 0.35);
    $('beam').setAttribute('d', `M225 394v${s.sensed ? 12 : 55}`); // 빛이 제품 윗면에서 막힌다
    show($('cone'), checking && !s.verdict);
    show($('verdict-ok'), s.verdict === 'good'); show($('verdict-ng'), s.verdict === 'bad');
    $('l-run').setAttribute('fill', on ? '#35E0BD' : '#1D4A4B');
    $('l-wait').setAttribute('fill', on ? '#4B4430' : '#FFC65C');
    $('l-bad').setAttribute('fill', active && s.verdict === 'bad' ? '#FF7868' : '#4D2D35');

    const step = { descend: 1, grip: 1, lift: 1, inspect: 2, sort: 3, release: 3 }[s.phase];
    const now = !active ? -1 : step !== undefined ? step : s.sensed ? 0 : -1;
    steps.forEach((n, i) => n.classList.toggle('on', i === now));
    const doing = s.phase === 'inspect' ? (s.verdict === 'bad' ? '불량 제품을 찾았어요' : s.verdict ? '정상 제품이에요' : '제품 겉면 검사 중')
      : { descend: '로봇팔이 내려가는 중', grip: '제품을 집는 중', lift: '카메라 앞으로 옮기는 중', return: '다음 제품으로 돌아가는 중' }[s.phase]
      || (step === 3 ? (s.verdict === 'bad' ? '불량 보관함으로 분류 중' : '정상 보관함으로 분류 중') : s.sensed ? '센서가 제품을 감지했어요' : '제품이 이동하는 중');
    setText($('status'), state === 'idle' ? '가동 대기' : state === 'paused' ? '일시정지' : doing);
    setText($('good'), String(s.good)); setText($('bad'), String(s.bad)); setText($('total'), String(s.good + s.bad));
  }

  // 화면에 보이고 가동 중일 때만 프레임을 요청한다.
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now;
    update(dt); draw(); schedule();
  }
  function schedule() {
    const run = state === 'running' && onScreen && !document.hidden;
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run) { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
  }
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { onScreen = e[e.length - 1].isIntersecting; schedule(); }).observe($('scene'));
  document.addEventListener('visibilitychange', schedule);

  const start = $('start'), pause = $('pause'), reset = $('reset');
  const off = (b, v) => b.setAttribute('aria-disabled', String(v));
  function setState(next) {
    state = next; root.dataset.state = next;
    off(start, next === 'running'); off(pause, next !== 'running'); off(reset, next === 'idle');
    start.querySelector('span').textContent = next === 'paused' ? '계속 가동' : next === 'running' ? '가동 중' : '공장 가동';
    draw(); schedule();
  }
  const press = (b, fn) => b.addEventListener('click', () => { if (b.getAttribute('aria-disabled') !== 'true') fn(); });
  press(start, () => setState('running'));
  press(pause, () => setState('paused'));
  press(reset, () => {
    setState('paused'); [start, pause, reset].forEach((b) => off(b, true));
    root.classList.add('resetting'); // 화면을 잠깐 가린 뒤 처음 상태로
    setTimeout(() => { fresh(); setState('idle'); root.classList.remove('resetting'); }, 220);
  });

  const INFO = {
    belt: ['컨베이어 벨트', '제품을 실어 나르는 움직이는 길이에요. 제품이 집을 자리에 도착하면 멈추고, 로봇팔이 들어 올리면 다시 움직여요.', '공항에서 짐을 찾을 때 보는 회전 벨트도 같은 원리예요.'],
    sensor: ['감지 센서', '빛을 아래로 쏘고 있다가 제품이 빛을 가리면 “제품이 왔다!” 하고 신호를 보내요. 공장의 눈과 같은 역할이에요.', '사람이 다가가면 열리는 자동문에도 센서가 들어 있어요.'],
    robot: ['3관절 로봇팔', '어깨, 팔꿈치, 손목 관절 3개를 함께 돌려 원하는 위치로 움직여요. 끝에 달린 집게로 제품을 집고 내려놓아요.', '실제 공장에서는 더 자유롭게 움직이도록 관절이 6개인 로봇을 많이 써요.'],
    camera: ['비전 검사 카메라', '제품 사진을 찍어 금이 가거나 모양이 다른 곳이 있는지 살펴봐요. 여기서는 금이 간 제품이 불량이에요.', '실제 공장은 프로그램이나 AI로 사진을 분석해요. 이 화면은 결과를 미리 정해 둔 가상 체험이에요.'],
    good: ['정상 제품 보관함', '검사를 통과한 제품이 모이는 곳이에요. 다음 제품이 오기 전에 아래로 내려 자리를 비워요.', '모인 제품은 포장을 거쳐 우리에게 배송돼요.'],
    bad: ['불량 제품 보관함', '문제가 발견된 제품을 따로 모아요. 정상 제품과 섞이지 않게 하는 것이 중요해요.', '왜 불량이 생겼는지 조사해서 같은 문제가 반복되지 않게 고쳐요.'],
    light: ['설비 상태 표시등', '멀리서도 공장 상태를 알 수 있게 색으로 알려 줘요. 민트색은 가동 중, 노란색은 멈춤, 빨간색은 불량 발견이에요.', '실제 공장에서는 보통 초록·노랑·빨강 불을 써요.'],
  };
  const chips = root.querySelectorAll('.sf-chips button'), devices = root.querySelectorAll('.sf-dev');
  function select(id) {
    const [title, text, real] = INFO[id];
    $('info-title').textContent = title; $('info-text').textContent = text;
    $('info-real').textContent = real; $('info-real').hidden = false;
    chips.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dev === id)));
    devices.forEach((g) => g.classList.toggle('sel', g.dataset.dev === id));
  }
  root.addEventListener('click', (e) => { const n = e.target.closest('[data-dev]'); if (n) select(n.dataset.dev); });

  fresh(); setState('idle');
})();
