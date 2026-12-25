# 콘티코드 · ContiChord (무료 PWA 웹앱)

기타 연주자를 위한 **주차별 콘티 · 카포 변환 · 코드 사전** 도구입니다.
**완전 무료 · 광고 없음 · 인앱 결제 없음 · 서버 전송 없음** — 정적 HTML/CSS/JS + Service Worker(PWA)로만 동작하며, 외부 CDN·네트워크 의존성이 **0**입니다.

- 라이브 주소: `https://yun-sejin.github.io/contichord/` (GitHub Pages 배포 완료)
- 이 폴더(`apps/conti-chord-pwa/`)만 GitHub Pages 저장소 루트로 올리면 그대로 배포됩니다. (`.nojekyll` 포함)

## 폴더 구조

```
apps/conti-chord-pwa/
├── index.html               # 앱 껍데기 (상단 탭 3개 · 홈 화면 안내 배너 · 모달 · 라이트박스 · 인쇄 루트)
├── manifest.webmanifest     # PWA 매니페스트 (이름 콘티코드 · standalone · 테마 #1e1610 / 배경 #17110d)
├── sw.js                    # 오프라인 캐시 Service Worker (정적 파일 cache-first · 버전 캐시 갱신)
├── icons/
│   ├── icon-192.png         # 192×192
│   ├── icon-512.png         # 512×512
│   └── apple-touch-icon-180.png
├── privacy-policy.html      # 개인정보처리방침 (단일 한국어 페이지 · 문의는 GitHub Issues 안내)
├── .nojekyll                # GitHub Pages(Jekyll) 처리 건너뛰기 (빈 파일)
├── css/style.css            # 월넛·황동 다크 기본 + 크림 악보 라이트 테마, A4 @media print, PWA 배너 스타일
├── js/chords.js             # 코드 운지표 128종 · 코드 사전 59개 · 카포 변환 · 어려운 코드 · 스트로크 파싱
├── js/store.js              # localStorage 상태 · 악보 사진 IndexedDB(+ localStorage 폴백) · 이미지 압축 · 백업
├── js/app.js                # 라우팅 · 화면 · 모달 · 메트로놈 · 핀치 줌 뷰어 · 인쇄
├── fonts/                   # Hahmlet · Pretendard · JetBrains Mono (OFL, 오프라인 번들)
└── README.md
```

## 실행 (로컬)

정적 서버면 무엇이든 됩니다.

```bash
cd apps/conti-chord-pwa
python3 -m http.server 8000
# → http://localhost:8000/index.html
```

> Service Worker(오프라인 캐시)와 설치 안내는 `https://` 또는 `localhost`에서만 동작합니다. `file://`로 열면 앱 자체는 동작하지만 오프라인 캐시·설치는 비활성입니다.

## PWA 동작

- **매니페스트**: 이름 `콘티코드` · `short_name` `콘티코드` · `display: standalone` · `theme_color #1e1610` · `background_color #17110d` · 아이콘 192/512 PNG.
- **Service Worker(`sw.js`)**: 설치 시 앱 파일 전체를 `contichord-pwa-vN` 캐시에 미리 담고, 정적 파일은 cache-first, 페이지 이동은 캐시된 `index.html`로 응답합니다. 사용자 데이터(곡·주차·악보 사진)는 캐시에 들어가지 않습니다.
- **캐시 갱신**: 파일을 고친 뒤 배포할 때는 `sw.js`의 `CACHE_VERSION`을 올리세요(예: `'v1'` → `'v2'`). 설치 단계에서 새 캐시가 만들어지고, 활성화 단계에서 예전 `contichord-pwa-*` 캐시가 지워집니다.
- **홈 화면에 추가 안내 배너**: 첫 방문 때 상단 탭 아래에 얇은 배너가 보입니다. `추가 방법`을 누르면 브라우저별 안내가 펼쳐지고(설치 프롬프트를 지원하는 브라우저에서는 바로 설치 버튼으로 바뀜), 닫기를 누르면 `localStorage['contichord_install_banner_dismissed'] = '1'`로 다시 보이지 않습니다. 이미 홈 화면에서 실행 중(`display-mode: standalone`)이면 표시되지 않습니다.

## 기능 요약

- **상단 탭 3개**: `주차 콘티` · `곡 라이브러리` · `코드 사전 (59)`
- **곡 라이브러리 CRUD**: 곡명, 아티스트/메모, 원곡 키, 기본 카포(0~7), 박자(4/4·3/4·6/8), BPM, 코드 목록, 스트로크 패턴(직접 입력 또는 프리셋), 송폼, 합주 팁
- **내 악보 사진**: `<input type="file" accept="image/*">` → Canvas로 최대 폭 1600px·JPEG 0.85 압축 → IndexedDB `contichord` > `contichord_sheets` 저장(저장 공간이 부족하거나 IndexedDB가 막히면 단계적 압축 후 `localStorage`로 자동 폴백). 교체·삭제 가능. "내 기기에만 저장되는 개인 악보입니다."
- **주차별 콘티 CRUD**: 새 주차(날짜·이름·메모), 라이브러리에서 곡 담기/빼기/순서 위·아래 이동, 주차별 연습 완료 체크(`state.done["<weekId>:<songId>"]`) + 진행률 바 + 주차 메모 자동 저장
- **실전 연주**: 실시간 카포 변환기(0~7) + `원곡 → 잡는 코드` 매핑 칩, `⚠ 어려운 코드 (주의)` 자동 추출 밴드(바레·슬래시·하이 포지션 + 인라인 SVG 운지표, 탭하면 상세 운지표 모달), 스트로크 박자표, 메트로놈(AudioContext 가드 + 시각 펄스), 전체화면 핀치 줌 악보 뷰어
- **A4 출력 / PDF**: 이 곡 악보 출력(1장), 주차 전체 콘티 출력(요약 1장 + 곡별 1장, `page-break-after: always`)
- **백업 / 복원**: JSON 내보내기(`<a download>`), JSON 가져오기(`<input accept=".json">`, 확인 후 교체)

## 기본 데모 데이터 (저작권 안전)

1. `Amazing Grace` — Traditional · Public Domain, G키 3/4박, 아르페지오 p-i-m-a-m-i
2. `연습 샘플 A · 오픈 G 진행` — 자작 샘플, G키 4/4박, `G · Em · C · D · G/B · Am7 · D7`, 8비트 칼립소
3. `연습 샘플 B · F키 카포 3 D폼` — 자작 샘플, F키 4/4박, `F · C/E · Dm7 · Bb · Gm7 · C7`, 어려운 코드 하이라이트 체험용

## 저장 위치 · 데이터 안전

| 데이터 | 위치 | 비고 |
|---|---|---|
| 곡·주차·체크·메모·설정 | `localStorage['contichord_state_v1']` | JSON 1개, 변경 즉시 저장 |
| 악보 사진 | IndexedDB `contichord` / objectStore `contichord_sheets` | `{songId, data(JPEG dataURL), w, h, bytes, updatedAt}` · 실패 시 `localStorage['contichord_sheet_<songId>']` |
| 백업 JSON | 사용자가 고른 위치로 다운로드 | 악보 사진은 용량 안내만 담고 포함하지 않음 |

- 사진을 포함한 모든 데이터는 브라우저 저장소 밖으로 나가지 않습니다. 서버·계정·결제·광고·네트워크 호출이 없습니다.
- 브라우저 저장소를 비우거나 홈 화면 아이콘을 삭제하면 곡·주차·악보 사진이 함께 사라집니다 → 백업 권장.

## 개인정보처리방침

- `privacy-policy.html` 한 장으로 제공합니다. 문의처는 개인 이메일을 노출하지 않고 GitHub 저장소 Issues(`https://github.com/yun-sejin/contichord/issues`)로 안내합니다.
- 라이브 주소: `https://yun-sejin.github.io/contichord/privacy-policy.html`

## GitHub Pages 배포 메모

이 폴더의 내용을 공개 저장소(`yun-sejin/contichord`)의 **루트**에 올리고 Settings → Pages → Deploy from a branch(`main` / `/`)로 설정하면 됩니다. `.nojekyll`이 있어 밑줄로 시작하는 파일도 그대로 서빙됩니다.

- 현재 Pages는 `gh-pages` 브랜치(`/` 루트)에서 빌드됩니다. 내용을 바꿀 때는 `main`과 `gh-pages`를 같은 커밋으로 함께 푸시하세요: `git push origin main main:gh-pages` (Settings → Pages에서 소스를 `main`으로 바꾸면 `main` 푸시만으로 배포됩니다).

## 검증

- `scratch/contichord_pwa_test.py` — Playwright 검증 스크립트 (manifest·sw·아이콘 로딩 오류 0건, 콘솔 오류 0건, 곡 추가·카포 변환·사진 업로드(IndexedDB 및 localStorage 폴백), 오프라인 재열기, 설치 배너 닫기, 금지어 0건)
