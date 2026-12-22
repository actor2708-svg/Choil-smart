/* '30초 만에 알아보는 나의 미래 기술 진로' — 흥미 탐색 활동.
   응답과 결과는 이 화면의 변수에만 있고 저장(localStorage·쿠키)이나 서버 전송을 하지 않습니다. 새로고침하면 사라집니다.
   - 문항·점수: QUESTIONS   - 결과 문구: TYPES   - 그림: ART
   자격증 이름은 바뀔 수 있으니 매년 큐넷(q-net.or.kr)에서 확인해 주세요. */
(() => {
  'use strict';
  const root = document.getElementById('quiz');
  if (!root) return;

  const MAIN = 2, SUB = 1; // 선택지마다 대표 유형 2점, 가까운 유형 1점
  const ORDER = ['auto', 'semi', 'military', 'university'];

  // o: [선택지 문구, 대표 유형, 가까운 유형]. 문항마다 네 유형이 대표·가까운 유형으로 한 번씩만 나와 유불리가 없습니다.
  const QUESTIONS = [
    { q: '학교 축제 부스를 준비할 때, 내가 먼저 손드는 일은?', o: [
      ['버튼을 누르면 저절로 움직이는 장치 만들기', 'auto', 'military'],
      ['작은 부품까지 꼼꼼하게 맞춰 완성도 높이기', 'semi', 'university'],
      ['장비를 점검하고 팀원들의 역할 챙기기', 'military', 'auto'],
      ['자료를 찾아 아무도 안 해 본 아이디어 내기', 'university', 'semi']] },
    { q: '선풍기가 갑자기 멈췄다면, 가장 먼저 궁금한 것은?', o: [
      ['왜 멈췄을까? 움직이는 원리부터 찾아본다', 'university', 'military'],
      ['안전한 상태일까? 점검 순서부터 정한다', 'military', 'university'],
      ['어디서 신호가 끊겼을까? 작동 순서를 따라가 본다', 'auto', 'semi'],
      ['어떤 부품이 달라졌을까? 작은 차이를 찾아본다', 'semi', 'auto']] },
    { q: '영상을 딱 하나만 본다면?', o: [
      ['먼지 하나 없는 방에서 반도체가 만들어지는 과정', 'semi', 'military'],
      ['로봇 팔이 척척 자동차를 조립하는 공장', 'auto', 'university'],
      ['새로운 로봇을 연구하는 대학 연구실 이야기', 'university', 'auto'],
      ['거대한 기갑 장비를 정비하는 기술팀의 하루', 'military', 'semi']] },
    { q: '모둠 활동에서 듣고 싶은 칭찬은?', o: [
      ['“맡은 일은 끝까지 책임지는구나!”', 'military', 'auto'],
      ['“질문이 날카롭고 생각이 새로워!”', 'university', 'semi'],
      ['“작은 실수도 놓치지 않는구나!”', 'semi', 'university'],
      ['“네가 순서를 정리하니 일이 빨라졌어!”', 'auto', 'military']] },
    { q: '10년 뒤, 가장 뿌듯할 것 같은 순간은?', o: [
      ['내가 맡은 자동화 설비가 멈춤 없이 돌아갈 때', 'auto', 'semi'],
      ['내가 정비한 장비가 나라를 지키는 데 쓰일 때', 'military', 'university'],
      ['내가 관리한 공정에서 정밀한 제품이 완성될 때', 'semi', 'auto'],
      ['내가 연구한 기술이 세상에 처음 나올 때', 'university', 'military']] }
  ];

  const TYPES = {
    auto: {
      name: '자동화 엔지니어형', line: '움직임의 순서를 설계하는 사람',
      about: '기계가 어떤 신호로, 어떤 순서로 움직이는지 궁금해하는 편입니다. 복잡한 일을 단계로 나누고 더 편한 방법을 찾는 데 흥미를 느낄 수 있습니다.',
      fields: ['스마트팩토리', '로봇', 'PLC·센서 제어'],
      classes: ['스마트공장 일반', '스마트설비실무', '기계제어설계'],
      jobs: ['자동화 설비 엔지니어', 'PLC 제어 기술자', '산업용 로봇 운영·정비 기술자'],
      certs: ['자동화설비산업기사', '자동화설비기능사', '설비보전기능사'],
      tab: '자동화 설비', branch: 'industry'
    },
    semi: {
      name: '반도체·첨단산업 기술인형', line: '작은 차이로 완성도를 높이는 사람',
      about: '눈에 잘 띄지 않는 차이를 찾고 정확하게 맞추는 일에 끌리는 편입니다. 정밀한 장비와 깨끗한 공정, 품질을 지키는 일에 흥미를 느낄 수 있습니다.',
      fields: ['반도체 제조 공정', '정밀 장비', '품질 관리'],
      classes: ['스마트공장 일반', '스마트설비실무', '컴퓨터활용생산'],
      jobs: ['반도체 장비 유지보수 기술자', '반도체 공정 기술자', '품질 검사·관리 담당자'],
      certs: ['반도체설비보전기능사', '설비보전기능사', '자동화설비산업기사'],
      tab: '반도체·첨단산업', branch: 'industry'
    },
    military: {
      name: '군특성화·국방 기술인형', line: '책임감으로 장비를 지키는 사람',
      about: '맡은 역할을 끝까지 해내고 안전과 절차를 중요하게 여기는 편입니다. 큰 장비를 다루고 팀으로 움직이는 일에 흥미를 느낄 수 있습니다.',
      fields: ['기갑장비 운용·정비', 'K-방산', '안전·팀워크'],
      classes: ['기계기초공작', '노동 인권과 산업 안전 보건', '군특성화반 장비 구조·정비 기초 교육'],
      jobs: ['기술 부사관', '방산 장비 생산·정비 기술자', '군무원(기술 분야)'],
      certs: ['궤도장비정비기능사', '설비보전기능사', '피복아크용접기능사'],
      tab: '군특성화·K-방산', branch: 'military'
    },
    university: {
      name: '대학 진학·연구개발형', line: '왜 그럴까를 끝까지 묻는 사람',
      about: '원리를 파고들고 새로운 방법을 상상하는 편입니다. 지금 있는 기술을 배우는 데서 나아가 더 나은 기술을 만드는 일에 흥미를 느낄 수 있습니다.',
      fields: ['기계공학', '메카트로닉스·로봇공학', '제품 설계·연구'],
      classes: ['기계제어설계', '기계소프트웨어개발', '컴퓨터활용생산'],
      jobs: ['기계·로봇 연구원', '제품 설계 엔지니어', '제어 소프트웨어 개발자'],
      certs: ['전산응용기계제도기능사', '자동화설비산업기사', '일반기계기사(대학 진학 후 응시 요건 확인)'],
      tab: '대학 진학', branch: 'university'
    }
  };

  // 유형별 그림: 색은 career-quiz.css의 a-* 클래스에서 사이트 색상 변수를 사용
  const ART = {
    auto: `<path class="a-line" d="M30 252h340"/><rect class="a-deep" x="196" y="214" width="174" height="22" rx="11"/><circle class="a-dot" cx="212" cy="225" r="5"/><circle class="a-dot" cx="248" cy="225" r="5"/><circle class="a-dot" cx="284" cy="225" r="5"/><circle class="a-dot" cx="320" cy="225" r="5"/><circle class="a-dot" cx="354" cy="225" r="5"/><path class="a-deep" d="M222 236h14v16h-14zM330 236h14v16h-14z"/>
      <rect class="a-blue" x="316" y="180" width="38" height="34" rx="3"/><path class="a-cut" d="M335 180v13"/>
      <path class="a-green" d="M62 252v-20a10 10 0 0 1 10-10h68a10 10 0 0 1 10 10v20z"/><path class="a-green" d="M88 222v-34h36v34z"/>
      <path class="a-arm" d="m106 176 34-84"/><path class="a-arm thin" d="m140 92 100 26"/><circle class="a-mint" cx="106" cy="178" r="21"/><circle class="a-navy" cx="106" cy="178" r="8"/><circle class="a-mint" cx="140" cy="92" r="17"/><circle class="a-navy" cx="140" cy="92" r="6"/><circle class="a-mint" cx="240" cy="118" r="12"/>
      <path class="a-grip" d="M240 130v16M224 166v-20h32v20"/><rect class="a-blue" x="229" y="156" width="22" height="24" rx="2"/>
      <rect class="a-deep" x="284" y="46" width="86" height="60" rx="5"/><path class="a-wave" d="M296 84h12V66h16v18h14V66h18"/>`,
    semi: `<circle class="a-deep" cx="166" cy="146" r="108"/><circle class="a-blue" cx="166" cy="146" r="94"/><g class="a-die"><path d="M104 96h28v28h-28zM136 96h28v28h-28zM168 96h28v28h-28zM200 96h28v28h-28zM104 128h28v28h-28zM136 128h28v28h-28zM200 128h28v28h-28zM104 160h28v28h-28zM136 160h28v28h-28zM168 160h28v28h-28zM200 160h28v28h-28zM136 64h28v28h-28zM168 64h28v28h-28zM136 192h28v28h-28zM168 192h28v28h-28z"/></g>
      <rect class="a-mint" x="168" y="128" width="28" height="28"/><path class="a-wave" d="M196 128 268 76M196 156l72 46"/>
      <path class="a-pins" d="M288 58v-14M308 58v-14M328 58v-14M348 58v-14M288 220v14M308 220v14M328 220v14M348 220v14"/><rect class="a-green" x="268" y="58" width="100" height="162" rx="6"/><rect class="a-navy" x="286" y="78" width="64" height="58" rx="3"/><rect class="a-mint" x="303" y="93" width="30" height="28" rx="2"/><path class="a-wave" d="M286 158h28v18h36M286 198h46v-8h18"/>`,
    military: `<path class="a-line" d="M30 252h340"/><path class="a-deep" d="M200 26 104 58v66c0 58 38 98 96 122 58-24 96-64 96-122V58z"/><path class="a-shield" d="M200 44 120 71v53c0 49 31 82 80 103 49-21 80-54 80-103V71z"/>
      <path class="a-green" d="M154 164l14-38h74l18 38z"/><path class="a-barrel" d="M246 140h104"/><rect class="a-mint" x="340" y="133" width="18" height="14" rx="2"/><rect class="a-mint" x="182" y="114" width="32" height="12" rx="3"/>
      <path class="a-green" d="M74 190l24-26h204l28 26-10 14H86z"/><rect class="a-track" x="70" y="196" width="262" height="54" rx="27"/><circle class="a-mint" cx="99" cy="223" r="15"/><circle class="a-mint" cx="150" cy="223" r="15"/><circle class="a-mint" cx="201" cy="223" r="15"/><circle class="a-mint" cx="252" cy="223" r="15"/><circle class="a-mint" cx="303" cy="223" r="15"/><g class="a-navy"><circle cx="99" cy="223" r="5"/><circle cx="150" cy="223" r="5"/><circle cx="201" cy="223" r="5"/><circle cx="252" cy="223" r="5"/><circle cx="303" cy="223" r="5"/></g>
      <path class="a-wave" d="m176 84 16 14 32-28"/>`,
    university: `<path class="a-line" d="M30 252h340"/><rect class="a-deep" x="60" y="70" width="208" height="150" rx="6"/><path class="a-grid" d="M60 108h208M60 146h208M60 184h208M112 70v150M164 70v150M216 70v150"/>
      <circle class="a-draw" cx="150" cy="150" r="42"/><circle class="a-draw" cx="150" cy="150" r="14"/><path class="a-draw" d="M150 96v108M96 150h108M192 150h50M242 118v64"/>
      <path class="a-green" d="M52 220h224v14a18 18 0 0 1-18 18H70a18 18 0 0 1-18-18z"/>
      <path class="a-green" d="M262 76v34c22 17 62 17 84 0V76z"/><path class="a-mint" d="m304 32 78 36-78 36-78-36z"/><path class="a-tassel" d="M304 68l58 14v42"/><circle class="a-blue" cx="362" cy="130" r="8"/>
      <rect class="a-blue" x="296" y="226" width="76" height="26" rx="3"/><rect class="a-mint" x="304" y="202" width="62" height="24" rx="3"/><path class="a-cut" d="M310 226v26M318 202v24"/>`
  };

  const sum = (answers) => {
    const score = { auto: 0, semi: 0, military: 0, university: 0 };
    answers.forEach((pick, i) => { const o = QUESTIONS[i].o[pick]; score[o[1]] += MAIN; score[o[2]] += SUB; });
    return score;
  };
  /* 동점 처리: ① 대표 유형으로 더 많이 고른 쪽 ② 그래도 같으면 마지막 문항(미래 모습)부터 거꾸로 보며 먼저 나온 쪽 ③ 고정 순서 */
  const decide = (answers) => {
    const score = sum(answers), top = Math.max(...ORDER.map((t) => score[t]));
    const tied = ORDER.filter((t) => score[t] === top);
    if (tied.length === 1) return { type: tied[0], tied: [] };
    const mains = answers.map((pick, i) => QUESTIONS[i].o[pick][1]);
    const count = (t) => mains.filter((m) => m === t).length;
    const most = Math.max(...tied.map(count));
    const left = tied.filter((t) => count(t) === most);
    const type = mains.slice().reverse().find((m) => left.includes(m)) || left[0];
    return { type, tied: tied.filter((t) => t !== type) };
  };

  const icon = (id) => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const list = (items) => `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intro = root.innerHTML;
  let answers = [], step = 0, locked = false;

  // 새 화면의 제목으로 초점을 옮겨 화면 읽기 프로그램과 키보드 사용자가 이어서 진행하게 한다.
  const show = (html, view) => {
    root.dataset.view = view;
    root.innerHTML = html;
    const title = root.querySelector('[data-focus]');
    if (title) title.focus({ preventScroll: true });
    const head = document.getElementById('site-header').offsetHeight, top = root.getBoundingClientRect().top;
    if (top < head || top > window.innerHeight * 0.45) window.scrollBy({ top: top - head - 16, behavior: reduced ? 'auto' : 'smooth' });
  };

  const showQuestion = () => {
    const { q, o } = QUESTIONS[step], n = step + 1, all = QUESTIONS.length;
    locked = false;
    show(`<div class="quiz-bar"><p><b>${n}</b> / ${all}</p><div class="quiz-progress" role="progressbar" aria-label="진행률" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${n}" aria-valuetext="${all}문항 중 ${n}번째"><i style="width:${n / all * 100}%"></i></div></div>
      <div class="quiz-step"><h3 tabindex="-1" data-focus id="quiz-question"><span class="sr-only">${all}문항 중 ${n}번. </span>${q}</h3>
      <div class="quiz-options" role="group" aria-labelledby="quiz-question">${o.map((x, i) => `<button type="button" data-pick="${i}" aria-pressed="${answers[step] === i}">${x[0]}</button>`).join('')}</div>
      <div class="quiz-foot"><button type="button" class="quiz-back" data-act="back">${icon('prev')}${step ? '이전 문항' : '처음으로'}</button><p>더 끌리는 쪽을 가볍게 골라 보세요.</p></div></div>`, 'question');
  };

  const showResult = () => {
    const { type, tied } = decide(answers), t = TYPES[type];
    locked = false;
    const tie = tied.length ? `<p class="quiz-tie"><b>${tied.map((x) => TYPES[x].name).join(', ')}</b>도 같은 점수가 나왔습니다. 더 많이 고른 유형과 뒤쪽 문항의 선택을 기준으로 추천했으니 함께 살펴보세요.</p>` : '';
    show(`<div class="quiz-result-top"><svg class="quiz-art" viewBox="0 0 400 280" role="img" aria-label="${t.name}을 나타낸 그림">${ART[type]}</svg>
      <div class="quiz-result-copy"><p class="quiz-label">나의 추천 유형</p><h3 tabindex="-1" data-focus>${t.name}</h3><p class="quiz-line">${t.line}</p>${tie}</div></div>
      <dl class="quiz-facts"><div class="wide"><dt>관심 분야와 특징</dt><dd><p>${t.about}</p><ul class="quiz-tags">${t.fields.map((f) => `<li>${f}</li>`).join('')}</ul></dd></div>
      <div><dt>관련 수업</dt><dd>${list(t.classes)}</dd></div><div><dt>관련 직업</dt><dd>${list(t.jobs)}</dd></div><div><dt>관련 자격증</dt><dd>${list(t.certs)}</dd></div></dl>
      <div class="quiz-end"><div class="quiz-actions"><a class="btn btn-green" href="#pathways" data-act="roadmap">진로 로드맵 보기 ${icon('arrow')}</a><button type="button" class="btn btn-outline" data-act="restart">다시 테스트하기</button><a class="text-link" href="#career-explorer" data-act="explore">‘${t.tab}’ 준비 단계 보기</a></div>
      <p class="fine">전문적인 적성검사가 아닌 흥미 탐색 활동입니다. 결과는 참고만 하고, 진로는 선생님·보호자와 함께 이야기해 보세요. 수업과 자격증은 예시이며 학년도별 교육과정과 응시 요건에 따라 달라집니다.</p></div>`, 'result');
  };

  // 기존 로드맵에서 추천 유형과 이어지는 갈래를 표시
  const markBranch = (branch) => document.querySelectorAll('[data-branch]').forEach((a) => {
    const on = a.dataset.branch === branch;
    a.classList.toggle('recommended', on);
    const old = a.querySelector('.branch-mark');
    if (old) old.remove();
    if (on) a.querySelector('h3').insertAdjacentHTML('afterend', '<p class="branch-mark">나의 추천 유형과 이어지는 길</p>');
  });

  root.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]'), act = e.target.closest('[data-act]');
    if (pick && !locked) {
      locked = true; // 빠르게 두 번 눌러도 다음 문항이 건너뛰어지지 않게 한다
      answers[step] = Number(pick.dataset.pick);
      root.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === pick)));
      setTimeout(() => { if (++step < QUESTIONS.length) showQuestion(); else showResult(); }, 280);
    } else if (act && !locked) {
      const a = act.dataset.act;
      if (a === 'start' || a === 'restart') { answers = []; step = 0; markBranch(null); showQuestion(); }
      else if (a === 'back') {
        if (step) { step--; showQuestion(); }
        else { show(intro, 'intro'); root.querySelector('[data-act="start"]').focus({ preventScroll: true }); }
      }
      else if (a === 'roadmap') markBranch(TYPES[decide(answers).type].branch);
      else if (a === 'explore') { const tab = document.getElementById('career-tab-' + decide(answers).type); if (tab) tab.click(); }
    }
  });
})();
