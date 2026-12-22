(() => {
  'use strict';
  const defaults = window.JOIL_DEFAULT_CONTENT || {site:{}, videos:[], albums:[], photos:[]};
  // 구형 안드로이드 WebView(카카오톡 인앱 등)에서 지원하지 않는 최신 함수로 스크립트 전체가 멈추지 않도록 대체 처리
  const cloneData = (obj) => (typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj)));
  const clearNode = (node) => { while (node.firstChild) node.removeChild(node.firstChild); };
  let content = cloneData(defaults);
  let currentAlbum = 'featured'; // featured(대표 6장) · all(전체) · 앨범 ID
  let shownCount = 0;
  let visiblePhotos = [];
  const FEATURED_COUNT = 6;
  const PAGE_SIZE = 24;
  let photoIndex = 0;
  let previousFocus = null;
  const $ = (id) => document.getElementById(id);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  };
  const LIVE_ORIGIN = 'https://choil-smart.netlify.app';
  const icon = (name) => {
    const NS='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(NS,'svg');svg.setAttribute('class','ic');svg.setAttribute('aria-hidden','true');
    const use=document.createElementNS(NS,'use');use.setAttribute('href','#i-'+name);svg.append(use);return svg;
  };
  const safeURL = (value) => {
    if (typeof value !== 'string') return '';
    const v = value.trim();
    if (/^(assets\/|\.\/assets\/)/.test(v) && !v.includes('..')) return v;
    if (/^\/\.netlify\/functions\/media\?id=[0-9a-f-]{36}$/i.test(v)) return v;
    // 내장 스냅샷(initial.js)에는 지금은 닫힌 옛 사이트의 사진 주소가 들어 있다.
    // 같은 ID의 사진이 현재 운영 사이트에 있으므로 화면에 표시할 때만 주소를 바꾼다. (저장 데이터는 변경하지 않음)
    const legacy = v.match(/^https:\/\/celadon-belekoy-3846bb\.netlify\.app(\/\.netlify\/functions\/media\?id=[0-9a-f-]{36})$/i);
    if (legacy) return LIVE_ORIGIN + legacy[1];
    try {const u=new URL(v);if(u.protocol==='https:') return u.href;}catch(e){}
    return '';
  };
  // 목록에는 Netlify 이미지 변환으로 만든 작은 썸네일만 요청하고, 원본은 사진을 크게 열 때만 불러온다.
  const thumbURL = (url, width) => {
    const m = url.match(/^(https:\/\/choil-smart\.netlify\.app)?(\/\.netlify\/functions\/media\?id=[0-9a-f-]{36})$/i);
    const path = m ? m[2] : /^(\.\/)?assets\//.test(url) ? '/' + url.replace(/^\.\//, '') : '';
    return path ? ((m && m[1]) || '') + '/.netlify/images?url=' + encodeURIComponent(path) + '&w=' + width + '&q=72' : url;
  };
  function thumb(value, alt, width){
    const full=safeURL(value);if(!full)return null;
    const img=make('img');img.alt=alt;img.loading='lazy';img.decoding='async';
    const small=thumbURL(full,width);
    // 세로 사진은 인물이 잘리지 않도록 전체를 보여준다.
    img.addEventListener('load',()=>{img.classList.add('loaded');if(img.naturalHeight>img.naturalWidth)img.classList.add('tall');});
    // 썸네일 변환을 쓸 수 없는 환경이면 원본으로 한 번만 다시 시도한다.
    img.addEventListener('error',()=>{if(small!==full&&!img.dataset.retried){img.dataset.retried='1';img.src=full;}else img.classList.add('failed');});
    img.src=small;return img;
  }
  // 유튜브 영상 ID: 영문자·숫자·하이픈(-)·밑줄(_) 11자
  // 지원 형식: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, shorts/live, 영상 ID 단독
  const youtubeID = (value) => {
    if (typeof value !== 'string') return '';
    let v = value.trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
    try {
      const u = new URL(v);
      const host = u.hostname.toLowerCase();
      const parts = u.pathname.split('/').filter(Boolean);
      let id = '';
      if (['youtu.be','www.youtu.be'].includes(host)) id = parts[0] || '';
      else if (['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)) {
        if (parts[0] === 'watch') id = u.searchParams.get('v') || '';
        else if (['embed','shorts','live','v','e'].includes(parts[0])) id = parts[1] || '';
      }
      id = decodeURIComponent(id).trim();
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    } catch (e) { return ''; }
  };
  // 영상 카드 클릭(사용자 동작) 직후 iframe을 만들므로 autoplay=1로 바로 재생 시도
  // enablejsapi·origin·widget_referrer: 안드로이드 WebView(카카오톡 등)에서 Referer가 빠질 때 생기는 오류 153 예방 및 오류 코드 수신용
  const youtubeEmbed = (value) => {
    const id = youtubeID(value);
    if (!id) return '';
    let url = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1&autoplay=1&enablejsapi=1';
    if (/^https?:$/.test(location.protocol)) url += '&origin=' + encodeURIComponent(location.origin) + '&widget_referrer=' + encodeURIComponent(location.origin + location.pathname);
    return url;
  };
  const youtubeWatch = (value) => { const id = youtubeID(value); return id ? 'https://www.youtube.com/watch?v=' + id : ''; };
  const YT_ERRORS = {2:'영상 주소 정보가 올바르지 않습니다.',5:'이 브라우저에서 유튜브 플레이어를 실행할 수 없습니다.',100:'영상이 삭제되었거나 비공개 상태입니다.',101:'영상 소유자가 다른 사이트에서의 재생을 허용하지 않았습니다.',150:'영상 소유자가 다른 사이트에서의 재생을 허용하지 않았습니다.',153:'이 브라우저에서 유튜브 플레이어 설정 오류가 발생했습니다.'};
  let ytListenTimer = null;
  const isYouTubeOrigin = (origin) => /^https:\/\/(www\.)?youtube(-nocookie)?\.com$/.test(origin);
  // 재생 실패 시 원본 영상(유튜브 앱/사이트 또는 MP4 파일)으로 이동하는 버튼 표시
  function setFallback(url, label){
    const box=$('video-fallback');clearNode(box);
    if(!url){box.hidden=true;return;}
    const a=make('a','video-fallback-link',label);a.append(icon('out'));a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    box.append(a);box.hidden=false;
  }
  function showVideoError(message, url, label){
    const frame=$('video-frame');clearNode(frame);
    const panel=make('div','video-error');panel.setAttribute('role','alert');
    panel.append(make('strong','','영상을 재생할 수 없습니다'),make('p','',message));
    if(url){const a=make('a','video-fallback-link',label);a.append(icon('out'));a.href=url;a.target='_blank';a.rel='noopener noreferrer';panel.append(a);}
    frame.append(panel);
  }
  window.addEventListener('message',(e)=>{
    if(!isYouTubeOrigin(e.origin))return;
    const iframe=$('video-frame').querySelector('iframe');
    if(!iframe||e.source!==iframe.contentWindow)return;
    let data=e.data;
    if(typeof data==='string'){try{data=JSON.parse(data);}catch(err){return;}}
    if(!data||typeof data!=='object')return;
    if(data.event==='onReady'||data.event==='initialDelivery'||data.event==='infoDelivery'){if(ytListenTimer){clearInterval(ytListenTimer);ytListenTimer=null;}}
    if(data.event==='onError'){
      const code=Number(data.info);
      const watch=iframe.getAttribute('data-watch')||'';
      showVideoError((YT_ERRORS[code]||'유튜브 영상을 불러오지 못했습니다.')+' (오류 코드 '+code+')',watch,'유튜브에서 보기');
    }
  });
  function toast(message){
    const old=document.querySelector('.toast'); if(old)old.remove();
    const n=make('div','toast',message);n.setAttribute('role','status');document.body.append(n);
    setTimeout(()=>n.remove(),4500);
  }
  function loadSite(){
    const s=content.site||{};
    // 관리자가 저장한 문구를 항상 우선하고, 값이 비어 있을 때만 기본 문구를 쓴다.
    // 가운뎃점(·)이 줄 맨 앞에 오지 않도록 화면에서만 붙임 문자(U+2060)를 넣는다.
    const tidy=(t)=>String(t||'').replace(/·/g,'\u2060·');
    $('hero-description').textContent=tidy(s.heroDescription||defaults.site.heroDescription);
    $('admission-title').textContent=s.admissionTitle||defaults.site.admissionTitle;
    $('admission-body').textContent=tidy(s.admissionBody||defaults.site.admissionBody);
    const link=$('admission-link');const href=safeURL(s.admissionLink||'');
    if(href){link.href=href;link.textContent=s.admissionLinkText||'입학 안내 자세히 보기';link.append(icon('out'));link.classList.remove('hidden');}
    else link.classList.add('hidden');
    const phone=s.phone||'053-235-9095';
    const tel='tel:'+phone.replace(/\D/g,'');
    document.querySelectorAll('[data-phone]').forEach(a=>{a.textContent=phone;a.href=tel;});
    document.querySelectorAll('[data-phone-href]').forEach(a=>{a.href=tel;});
  }
  function drawVideos(){
    const grid=$('video-grid');clearNode(grid);
    const vids=content.videos||[];
    if(!vids.length){grid.append(make('p','empty-note','등록된 홍보영상이 없습니다.'));return;}
    vids.forEach((v)=>{
      const b=make('button','vcard');b.type='button';b.setAttribute('aria-label',v.title+' 영상 재생');
      const cover=make('span','poster');
      const img=thumb(v.poster,'',640);if(img)cover.append(img);
      const play=make('span','play');play.append(icon('play'));cover.append(play);
      if(v.duration)cover.append(make('span','duration',v.duration));
      const info=make('span','vinfo');info.append(make('strong','',v.title));
      if(v.description)info.append(make('span','',v.description));
      b.append(cover,info);b.addEventListener('click',()=>openVideo(v,b));grid.append(b);
    });
  }
  function openVideo(video, source){
    const frame=$('video-frame');clearNode(frame);
    const videoDialog=$('video-dialog');
    videoDialog.classList.remove('video-portrait');
    if(ytListenTimer){clearInterval(ytListenTimer);ytListenTimer=null;}
    let media=null;
    if(video.kind==='youtube'){
      const embed=youtubeEmbed(video.src);
      if(!embed){toast('유효한 유튜브 주소가 아닙니다.');return;}
      const watch=youtubeWatch(video.src);
      const iframe=make('iframe');iframe.src=embed;iframe.title=video.title;iframe.loading='eager';
      iframe.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');
      iframe.setAttribute('allowfullscreen','');iframe.allowFullscreen=true;
      iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
      iframe.setAttribute('data-watch',watch);
      // IFrame API와 같은 방식으로 플레이어 이벤트(오류 101·150·153 등) 수신 요청
      iframe.addEventListener('load',()=>{
        let tries=0;
        const ping=()=>{tries++;if(tries>20||!iframe.contentWindow){clearInterval(ytListenTimer);ytListenTimer=null;return;}
          try{iframe.contentWindow.postMessage(JSON.stringify({event:'listening',id:'joil-yt',channel:'widget'}),'*');}catch(err){}};
        if(ytListenTimer)clearInterval(ytListenTimer);ytListenTimer=setInterval(ping,250);ping();
      });
      frame.append(iframe);
      setFallback(watch,'유튜브에서 보기');
    } else {
      const url=safeURL(video.src);
      if(!url){toast('재생 가능한 영상 주소가 없습니다.');return;}
      // 기본 1·2번 영상(9:16)은 재생 시작 전부터 세로형 화면을 사용한다.
      // 관리자가 영상을 교체해도 실제 파일의 메타데이터로 화면 비율을 자동 보정한다.
      if (/^(?:\.\/)?assets\/video[12]\.mp4(?:[?#].*)?$/.test(url)) videoDialog.classList.add('video-portrait');
      media=make('video');media.controls=true;media.playsInline=true;
      media.addEventListener('loadedmetadata',()=>{
        if(media.videoWidth>0 && media.videoHeight>0) videoDialog.classList.toggle('video-portrait',media.videoHeight>media.videoWidth);
      });
      media.setAttribute('playsinline','');media.setAttribute('webkit-playsinline','');media.preload='metadata';
      const poster=safeURL(video.poster);if(poster)media.poster=poster;
      const srcEl=make('source');srcEl.src=url;srcEl.type='video/mp4';
      // 디코딩·네트워크 오류 시 원본 파일로 이동할 수 있게 안내
      const onFail=()=>{if(media.parentNode===frame)showVideoError('이 기기에서 영상을 불러오지 못했습니다. 원본 영상을 열어 재생해 주세요.',url,'원본 영상 열기');};
      srcEl.addEventListener('error',onFail);media.addEventListener('error',onFail);
      media.append(srcEl);frame.append(media);
      setFallback(url,'원본 영상 열기');
    }
    $('video-dialog-title').textContent=video.title;
    $('video-dialog-desc').textContent=video.description||'';
    openDialog('video-dialog',source);
    // 팝업을 화면에 표시한 뒤, 같은 클릭(사용자 동작) 안에서 재생 시작
    if(media){try{const playing=media.play();if(playing&&typeof playing.catch==='function')playing.catch(()=>{});}catch(err){}}
  }
  function allAlbumPhotos(albumId){return (content.photos||[]).filter(p=>albumId==='all'||p.albumId===albumId);}
  // 최신 앨범부터 정렬 (관리자가 정한 앨범 안의 사진 순서는 그대로 유지)
  function sortedAlbums(){return (content.albums||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));}
  // 앨범 버튼에 쓸 짧은 연도. 같은 해 앨범이 여러 개면 번호를 붙인다.
  function albumLabels(albums){
    const year=(a)=>{const m=String(a.title||'').match(/20\d{2}/)||String(a.date||'').match(/^20\d{2}/);return m?m[0]:'';};
    const seen={};
    return albums.map(a=>{
      const y=year(a);if(!y)return a.title.length>10?a.title.slice(0,10)+'…':a.title;
      seen[y]=(seen[y]||0)+1;return seen[y]>1?y+' ('+seen[y]+')':y;
    });
  }
  // 대표 사진: 앨범마다 관리자가 지정한 대표사진 → 부족하면 최신 앨범의 다음 사진으로 채운다.
  function featuredPhotos(albums){
    const picked=[];
    albums.forEach(a=>{const ps=allAlbumPhotos(a.id);const c=ps.find(p=>p.id===a.coverPhotoId)||ps[0];if(c)picked.push(c);});
    for(const a of albums){if(picked.length>=FEATURED_COUNT)break;for(const p of allAlbumPhotos(a.id)){if(picked.length>=FEATURED_COUNT)break;if(!picked.includes(p))picked.push(p);}}
    return picked.slice(0,FEATURED_COUNT);
  }
  function photoButton(p,i,width){
    const b=make('button','photo-card');b.type='button';b.setAttribute('aria-label',(p.caption||(i+1)+'번째 사진')+' 크게 보기');
    const img=thumb(p.src,p.caption||'활동사진',width);if(img)b.append(img);
    if(p.caption)b.append(make('span','photo-label',p.caption));
    b.addEventListener('click',()=>openPhoto(i,b));return b;
  }
  function showAlbum(id){currentAlbum=id;shownCount=PAGE_SIZE;drawGallery();}
  function drawGallery(){
    const filter=$('album-filter');clearNode(filter);
    const target=$('gallery-content');clearNode(target);
    const albums=sortedAlbums();
    const count=allAlbumPhotos('all').length;
    if(!albums.length||!count){
      $('gallery-count').textContent='앨범 준비 중';
      const empty=make('div','gallery-empty');empty.append(icon('image'),make('h3','','활동사진을 준비하고 있습니다.'),make('p','','군특성화 활동, 실습, 현장체험 사진이 등록되면 이곳에서 앨범으로 볼 수 있습니다.'));
      target.append(empty);return;
    }
    if(!['featured','all'].includes(currentAlbum)&&!albums.some(a=>a.id===currentAlbum))currentAlbum='featured';
    $('gallery-count').textContent='앨범 '+albums.length+'개에 담긴 활동사진 '+count+'장';
    const labels=albumLabels(albums);
    const pill=(name,id,full)=>{
      const b=make('button',currentAlbum===id?'selected':'',name);b.type='button';b.setAttribute('aria-pressed',String(currentAlbum===id));
      if(full)b.setAttribute('aria-label',full+' 앨범 보기');
      b.addEventListener('click',()=>{showAlbum(id);const again=filter.querySelector('.selected');if(again){again.focus({preventScroll:true});again.scrollIntoView({block:'nearest',inline:'nearest'});}});
      filter.append(b);
    };
    pill('대표 사진','featured');pill('전체','all');albums.forEach((a,i)=>pill(labels[i],a.id,a.title));

    if(currentAlbum==='featured'){
      visiblePhotos=featuredPhotos(albums);
      const grid=make('div','mosaic');visiblePhotos.forEach((p,i)=>grid.append(photoButton(p,i,i===0?960:640)));
      const more=make('button','btn btn-outline','활동사진 전체보기');more.type='button';more.append(icon('arrow'));
      more.addEventListener('click',()=>{showAlbum('all');$('gallery').scrollIntoView();const sel=filter.querySelector('.selected');if(sel)sel.focus({preventScroll:true});});
      const foot=make('div','gallery-more');foot.append(more);target.append(grid,foot);return;
    }
    const album=albums.find(a=>a.id===currentAlbum);
    visiblePhotos=album?allAlbumPhotos(album.id):albums.reduce((list,a)=>list.concat(allAlbumPhotos(a.id)),[]);
    const head=make('div','album-head');head.append(make('h3','',album?album.title:'전체 활동사진'));
    const desc=[album&&album.description,visiblePhotos.length+'장'].filter(Boolean).join(' · ');head.append(make('p','',desc));target.append(head);
    if(!visiblePhotos.length){target.append(make('p','empty-note','이 앨범에 아직 등록된 사진이 없습니다.'));return;}
    const grid=make('div','photo-grid');target.append(grid);
    const foot=make('div','gallery-more');target.append(foot);
    const fill=()=>{
      for(let i=grid.children.length;i<Math.min(shownCount,visiblePhotos.length);i++)grid.append(photoButton(visiblePhotos[i],i,480));
      clearNode(foot);const left=visiblePhotos.length-grid.children.length;
      if(left>0){
        const more=make('button','btn btn-outline','사진 더 보기 ('+left+'장 남음)');more.type='button';
        more.addEventListener('click',()=>{const from=grid.children.length;shownCount+=PAGE_SIZE;fill();const next=grid.children[from];if(next)next.focus({preventScroll:true});});foot.append(more);
      }
    };
    fill();
  }
  function openPhoto(index,source){photoIndex=index;openDialog('photo-dialog',source);renderPhoto();}
  function renderPhoto(){
    if(!visiblePhotos.length)return;
    photoIndex=(photoIndex+visiblePhotos.length)%visiblePhotos.length;
    const p=visiblePhotos[photoIndex];const a=(content.albums||[]).find(a=>a.id===p.albumId);
    const img=$('photo-large');resetZoom();img.src=safeURL(p.src);img.alt=p.caption||'활동사진';
    $('photo-dialog-title').textContent=(a&&a.title)||'활동사진';
    $('photo-dialog-caption').textContent=[p.caption,p.date].filter(Boolean).join(' · ');
    $('photo-counter').textContent=`${photoIndex+1} / ${visiblePhotos.length}`;
    $('photo-prev').hidden=visiblePhotos.length<2;$('photo-next').hidden=visiblePhotos.length<2;
  }
  function openDialog(id,source){previousFocus=source||document.activeElement;const d=$(id);d.classList.add('open');d.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';d.querySelector('.dialog-close').focus();}
  function closeDialogs(){
    document.querySelectorAll('.dialog.open').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true');});
    if(ytListenTimer){clearInterval(ytListenTimer);ytListenTimer=null;}const frame=$('video-frame');const playingVideo=frame.querySelector('video');if(playingVideo)playingVideo.pause();clearNode(frame);$('video-dialog').classList.remove('video-portrait');setFallback('');
    $('photo-large').removeAttribute('src');document.body.style.overflow='';if(previousFocus&&previousFocus.focus)previousFocus.focus();
  }
  document.querySelectorAll('.dialog-close').forEach(b=>b.addEventListener('click',closeDialogs));
  document.querySelectorAll('.dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)closeDialogs();}));

  // 사진 확대·이동·스와이프: 한 손가락 넘기기, 두 손가락 확대, 두 번 탭/버튼으로 확대
  const stage=$('photo-stage');
  const zoom={scale:1,x:0,y:0};
  const pointers=new Map();
  let gesture=null, lastTap=0;
  function applyZoom(animate){
    const img=$('photo-large');
    const maxX=Math.max(0,(img.offsetWidth*zoom.scale-stage.clientWidth)/2), maxY=Math.max(0,(img.offsetHeight*zoom.scale-stage.clientHeight)/2);
    if(zoom.scale>1){zoom.x=Math.min(maxX,Math.max(-maxX,zoom.x));zoom.y=Math.min(maxY,Math.max(-maxY,zoom.y));}
    img.style.transition=animate?'transform .25s ease':'none';
    img.style.transform='translate('+zoom.x+'px,'+zoom.y+'px) scale('+zoom.scale+')';
    const on=zoom.scale>1;stage.classList.toggle('zoomed',on);
    $('photo-zoom').setAttribute('aria-pressed',String(on));$('photo-zoom').setAttribute('aria-label',on?'원래 크기로':'사진 확대');
  }
  function resetZoom(animate){zoom.scale=1;zoom.x=0;zoom.y=0;applyZoom(animate);}
  function toggleZoom(){if(zoom.scale>1)resetZoom(true);else{zoom.scale=2.5;applyZoom(true);}}
  const spread=()=>{const p=Array.from(pointers.values());return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  $('photo-zoom').addEventListener('click',toggleZoom);
  stage.addEventListener('pointerdown',(e)=>{
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    try{stage.setPointerCapture(e.pointerId);}catch(err){}
    if(pointers.size===2)gesture={type:'pinch',start:spread(),scale:zoom.scale};
    else if(pointers.size===1)gesture={type:zoom.scale>1?'pan':'swipe',x:e.clientX,y:e.clientY,ox:zoom.x,oy:zoom.y,onImage:e.target===$('photo-large')};
  });
  stage.addEventListener('pointermove',(e)=>{
    if(!pointers.has(e.pointerId)||!gesture)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(gesture.type==='pinch'&&pointers.size===2){zoom.scale=Math.min(4,Math.max(1,gesture.scale*spread()/gesture.start));applyZoom();}
    else if(gesture.type==='pan'){zoom.x=gesture.ox+e.clientX-gesture.x;zoom.y=gesture.oy+e.clientY-gesture.y;applyZoom();}
    else if(gesture.type==='swipe'&&visiblePhotos.length>1){zoom.x=e.clientX-gesture.x;applyZoom();}
  });
  function endPointer(e){
    if(!pointers.delete(e.pointerId)||!gesture)return;
    const g=gesture;
    if(g.type==='pinch'){gesture=null;if(zoom.scale<1.05)resetZoom(true);return;}
    if(pointers.size)return;
    gesture=null;
    const dx=e.clientX-g.x,dy=e.clientY-g.y,moved=Math.hypot(dx,dy);
    if(e.type==='pointercancel'){if(g.type==='swipe')resetZoom(true);return;}
    if(moved<10){
      if(!g.onImage){closeDialogs();return;}
      const now=Date.now();if(now-lastTap<320){lastTap=0;toggleZoom();}else{lastTap=now;if(g.type==='swipe')resetZoom();}
      return;
    }
    if(g.type==='swipe'){
      if(visiblePhotos.length>1&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)){photoIndex+=dx<0?1:-1;renderPhoto();}
      else resetZoom(true);
    }
  }
  stage.addEventListener('pointerup',endPointer);stage.addEventListener('pointercancel',endPointer);
  $('photo-prev').addEventListener('click',()=>{photoIndex--;renderPhoto();});
  $('photo-next').addEventListener('click',()=>{photoIndex++;renderPhoto();});
  document.addEventListener('keydown',(e)=>{
    const photo=$('photo-dialog').classList.contains('open');const video=$('video-dialog').classList.contains('open');
    if(e.key==='Escape'&&(photo||video))closeDialogs();
    if(photo&&e.key==='ArrowLeft'){photoIndex--;renderPhoto();}
    if(photo&&e.key==='ArrowRight'){photoIndex++;renderPhoto();}
    if((photo||video)&&e.key==='Tab'){
      const d=photo?$('photo-dialog'):$('video-dialog');const focusables=Array.from(d.querySelectorAll('button:not([hidden]),[href],video[controls]'));
      if(!focusables.length)return;const first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  async function start(){
    try{
      const res=await fetch('/.netlify/functions/content',{cache:'no-store'});
      if(res.ok){const obj=await res.json();if(obj&&obj.site&&Array.isArray(obj.videos))content=obj;}
    }catch(e){ /* 배포 전 로컬 미리보기는 원본 데이터 표시 */ }
    loadSite();drawVideos();drawGallery();
    document.dispatchEvent(new CustomEvent('joil:content')); // 화면 효과(home.js)에 그리기 완료를 알림
  }
  start();
})();
