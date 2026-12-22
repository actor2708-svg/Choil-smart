# 조일고등학교 스마트기술과 홈페이지

## 구조
- `public/` — 정적 홈페이지 (index.html, admin.html, assets/). 배포 폴더.
  - 홈: `index.html` + `assets/home.css`(디자인), `site.js`(콘텐츠 표시·팝업), `home.js`(메뉴·애니메이션), `factory.js`+`factory.css`(교육용 가상 공장 체험, 서버 미사용), `career-quiz.js`+`career-quiz.css`(30초 진로 테스트, 저장·전송 없음), `refresh.js`(진로 탭), `qna.js`, `visitors.js`
  - 관리자: `admin.html` + `assets/styles.css`, `admin.css`, `admin.js`, `admin-qna.js` (홈 디자인과 분리)
- `docs/content-check.md` — 공식 근거 확인이 필요한 문구 목록
- `netlify/functions/` — 서버 함수: `auth`(관리자 로그인), `content`(콘텐츠 JSON), `media`(사진·썸네일 파일)
- `netlify/lib/` — 공통 코드 (저장소 이름, 세션, 콘텐츠 검증)
- `netlify.toml` — 배포 설정 (상대 경로만 사용)

## 데이터 저장 (Netlify Blobs)
| 저장소 | 내용 |
|---|---|
| `joil-content` (키 `content`) | 영상·앨범·사진 목록, 학과 소개 문구 |
| `joil-media` (키 = 사진 UUID) | 업로드한 사진 파일 |
| `joil-backups` | 저장할 때마다 직전 상태 자동 백업 (최근 300개) |
| `joil-media-trash` | 삭제한 사진 파일 보관 |
| `joil-auth` | 로그인 실패 횟수 |

운영(production) 배포만 위 저장소를 사용합니다. Deploy Preview·브랜치 배포·로컬 개발은 `test-` 접두어가 붙은 별도 저장소를 사용하므로 테스트가 운영 데이터를 건드리지 않습니다.

저장소가 비어 있으면 서버는 아무것도 만들지 않고 `{ "empty": true }`만 응답하며, 홈페이지는 `assets/initial.js`에 내장된 2026-11-06 스냅샷(영상 7개, 앨범 7개, 사진 204장)을 표시합니다. 관리자가 처음 저장할 때 그 스냅샷이 그대로 기록됩니다.

## 환경 변수
- `ADMIN_PASSWORD` — 관리자 비밀번호
- `ADMIN_SESSION_SECRET` — 로그인 쿠키 서명용 임의 문자열 (16자 이상)

## 디자인 관련 주의
- 메인 배경 사진·영상 교체 방법은 `index.html`의 메인 화면 주석에 있습니다.
- Netlify 프로젝트 설정의 스니펫 2개(전체 레이아웃 시안, 학교 오시는 길)는 이전 디자인용입니다. 현재 디자인에서는 동작하지 않도록 처리했으므로, 새 디자인을 운영에 반영한 뒤 설정에서 삭제해도 됩니다.
- 사진 목록은 Netlify 이미지 변환(`/.netlify/images`)으로 만든 썸네일을 쓰고, 원본은 사진을 크게 열 때만 불러옵니다.

## 로컬 테스트
```
npm install
netlify dev --port 8889
```
