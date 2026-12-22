/* 홈 화면 효과: 헤더 전환, 메뉴, 등장·숫자 애니메이션. 콘텐츠 API와는 무관하며 서버 요청을 하지 않습니다. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  // 헤더: 메인 사진 위에서는 투명, 스크롤하면 흰색
  const header = $('site-header');
  let ticking = false;
  const paintHeader = () => { ticking = false; header.classList.toggle('scrolled', window.scrollY > 24); };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(paintHeader); } }, { passive: true });
  paintHeader();

  // 모바일·태블릿 메뉴
  const toggle = $('menu-toggle'), nav = $('site-nav');
  // 대분류는 한 번에 하나만 펼친다. pinned: 클릭으로 연 메뉴는 마우스가 벗어나도 유지
  const groups = Array.from(nav.querySelectorAll('.nav-group'));
  const desktop = window.matchMedia('(min-width: 1024px)');
  let pinned = false, closeTimer = 0;
  const openGroup = (group, pin) => {
    clearTimeout(closeTimer);
    pinned = Boolean(group && pin);
    groups.forEach((g) => {
      g.classList.toggle('open', g === group);
      g.querySelector('.nav-top').setAttribute('aria-expanded', String(g === group));
    });
  };
  groups.forEach((g) => {
    const isOpen = () => g.classList.contains('open');
    g.querySelector('.nav-top').addEventListener('click', () => { if (isOpen() && pinned) openGroup(null); else openGroup(g, true); });
    g.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !desktop.matches) return;
      if (isOpen()) clearTimeout(closeTimer); else openGroup(g, false);
    });
    g.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && desktop.matches && isOpen() && !pinned) closeTimer = setTimeout(() => openGroup(null), 160);
    });
    g.addEventListener('focusout', (e) => { if (desktop.matches && isOpen() && e.relatedTarget && !g.contains(e.relatedTarget)) openGroup(null); });
  });
  const setMenu = (open) => {
    openGroup(null);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  const menuOpen = () => header.classList.contains('menu-open');
  toggle.addEventListener('click', () => setMenu(!menuOpen()));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    const group = groups.find((g) => g.classList.contains('open'));
    if (e.key !== 'Escape' || menuOpen() || !group) return;
    if (group.contains(document.activeElement)) group.querySelector('.nav-top').focus();
    openGroup(null);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen()) { setMenu(false); toggle.focus(); } });
  document.addEventListener('click', (e) => { if (menuOpen() && !header.contains(e.target)) setMenu(false); else if (desktop.matches && !e.target.closest('.nav-group')) openGroup(null); });

  // 현재 보고 있는 영역을 상단 메뉴와 하단 메뉴에 표시
  const topLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const bottomLinks = Array.from(document.querySelectorAll('#bottom-nav a'));
  const mark = (id) => {
    const top = topLinks.find((a) => a.hash === '#' + id);
    if (top || id === 'home') topLinks.forEach((a) => a.classList.toggle('active', a === top));
    if (top || id === 'home') groups.forEach((g) => g.querySelector('.nav-top').classList.toggle('active', g.contains(top || null)));
    const bottom = bottomLinks.find((a) => a.dataset.spy.split(' ').includes(id));
    if (bottom) bottomLinks.forEach((a) => {
      a.classList.toggle('active', a === bottom);
      if (a === bottom) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  };
  if (hasIO) {
    const spy = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) mark(e.target.id); }), { rootMargin: '-40% 0px -58% 0px' });
    document.querySelectorAll('header[id], main > section[id]').forEach((s) => spy.observe(s));
  }

  // 등장 효과
  const reveals = document.querySelectorAll('.reveal');
  if (reduced || !hasIO) reveals.forEach((n) => n.classList.add('in'));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach((n) => io.observe(n));
  }

  // 숫자 카운팅: HTML에 적힌 최종 값을 기준으로 0부터 올라간다.
  const format = (v, type) => type === 'eok'
    ? (v >= 10000 ? Math.floor(v / 10000) + '억 ' : '') + (v % 10000).toLocaleString('ko-KR') + '만'
    : v.toLocaleString('ko-KR');
  const countUp = (node) => {
    const final = node.textContent, end = Number(node.dataset.count), t0 = performance.now(), time = 1300;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / time);
      node.textContent = p < 1 ? format(Math.round(end * (1 - Math.pow(1 - p, 4))), node.dataset.format) : final;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduced && hasIO) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      document.querySelectorAll('[data-count]').forEach(countUp);
    }, { threshold: 0.4 });
    io.observe($('number-row'));
  }

  // 홍보영상 가로 목록 이동 버튼
  const rail = $('video-grid'), prev = $('rail-prev'), next = $('rail-next');
  const updateRail = () => {
    prev.disabled = rail.scrollLeft < 8;
    next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8;
  };
  const move = (dir) => rail.scrollBy({ left: dir * rail.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  rail.addEventListener('scroll', updateRail, { passive: true });
  window.addEventListener('resize', updateRail);
  document.addEventListener('joil:content', updateRail);

  // 정적 사진: 썸네일 변환을 쓸 수 없으면 원본으로, 외부 사진이 막히면 출처 안내만 남긴다.
  document.querySelectorAll('img[srcset], img[data-full]').forEach((img) => {
    const fallback = () => { if (img.srcset) img.removeAttribute('srcset'); else if (img.dataset.full) { img.src = img.dataset.full; delete img.dataset.full; } };
    if (img.complete && img.currentSrc && !img.naturalWidth) fallback();
    img.addEventListener('error', fallback);
  });
  document.querySelectorAll('img[data-external]').forEach((img) => img.addEventListener('error', () => { img.hidden = true; }));

  // 메인 배경 영상(선택): #hero-media의 data-video에 주소가 있을 때만 PC에서 재생
  const media = $('hero-media');
  if (media.dataset.video && !reduced && window.matchMedia('(min-width: 1024px)').matches) {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.src = media.dataset.video;
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('error', () => v.remove());
    media.append(v);
  }
})();
