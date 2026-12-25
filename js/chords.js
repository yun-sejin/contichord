/* ============================================================================
   콘티코드 · ContiChord — 코드 데이터 & 음악 이론 도우미
   외부 CDN·네트워크 의존성 0 (정적 파일만으로 동작)
   - SHAPES: 기타 코드 운지표 데이터 (f: 줄별 프렛, g: 손가락, b: 바레, s: 시작 프렛)
   - CHORD_DICT: 코드 사전 59개 (기타에서 자주 쓰는 코드)
   - 조옮김(카포 변환), 어려운 코드 자동 추출, 스트로크 패턴 파싱/박자표
   ============================================================================ */
const SHAPES = {"A":{"f":[-1,0,2,2,2,0],"g":[0,0,1,2,3,0],"b":[],"s":2},"A/B":{"f":[-1,2,2,2,2,0],"g":[0,1,1,1,1,0],"b":[[2,1,4,1]],"s":2},"A/C#":{"f":[-1,4,2,2,2,0],"g":[0,4,1,1,1,0],"b":[[2,2,4,1]],"s":2},"A2":{"f":[-1,0,2,4,2,0],"g":[0,0,1,3,2,0],"b":[],"s":2},"A7":{"f":[-1,0,2,0,2,0],"g":[0,0,2,0,3,0],"b":[],"s":2},"Ab":{"f":[4,6,6,5,4,4],"g":[1,3,3,2,1,1],"b":[[4,0,5,1],[6,1,2,3]],"s":4},"Ab/Bb":{"f":[-1,1,1,1,1,-1],"g":[0,1,1,1,1,0],"b":[[1,1,4,1]],"s":1},"Ab/C":{"f":[-1,3,1,1,1,-1],"g":[0,2,1,1,1,0],"b":[[1,2,4,1]],"s":1},"Ab2":{"f":[4,6,6,5,4,6],"g":[1,3,3,2,1,3],"b":[[4,0,4,1],[6,1,5,3]],"s":4},"Ab7":{"f":[4,6,4,5,4,4],"g":[1,3,1,2,1,1],"b":[[4,0,5,1]],"s":4},"Abdim7":{"f":[-1,11,12,10,12,-1],"g":[0,2,3,1,4,0],"b":[],"s":10},"Abm":{"f":[4,6,6,4,4,4],"g":[1,2,2,1,1,1],"b":[[4,0,5,1],[6,1,2,2]],"s":4},"Abm6":{"f":[4,6,6,4,6,4],"g":[1,2,2,1,2,1],"b":[[4,0,5,1],[6,1,4,2]],"s":4},"Abm7":{"f":[4,6,4,4,4,4],"g":[1,2,1,1,1,1],"b":[[4,0,5,1]],"s":4},"Abmaj7":{"f":[4,6,5,5,4,4],"g":[1,3,2,2,1,1],"b":[[4,0,5,1],[5,2,3,2]],"s":4},"Absus4":{"f":[4,6,6,6,4,4],"g":[1,2,2,2,1,1],"b":[[4,0,5,1],[6,1,3,2]],"s":4},"Adim7":{"f":[-1,0,1,2,1,2],"g":[0,0,1,3,1,4],"b":[[1,2,4,1]],"s":1},"Am":{"f":[-1,0,2,2,1,0],"g":[0,0,2,3,1,0],"b":[],"s":1},"Am6":{"f":[-1,0,2,2,1,2],"g":[0,0,2,3,1,4],"b":[],"s":1},"Am7":{"f":[-1,0,2,0,1,0],"g":[0,0,2,0,1,0],"b":[],"s":1},"Amaj7":{"f":[-1,0,2,1,2,0],"g":[0,0,2,1,3,0],"b":[],"s":1},"Asus4":{"f":[-1,0,2,2,3,0],"g":[0,0,2,3,4,0],"b":[],"s":2},"B":{"f":[-1,2,4,4,4,2],"g":[0,1,3,3,3,1],"b":[[2,1,5,1],[4,2,4,3]],"s":2},"B/C#":{"f":[-1,4,4,4,4,-1],"g":[0,1,1,1,1,0],"b":[[4,1,4,1]],"s":4},"B/Eb":{"f":[-1,-1,1,4,4,2],"g":[0,0,1,3,3,2],"b":[[4,3,4,3]],"s":1},"B/F#":{"f":[2,2,4,4,4,2],"g":[1,1,3,3,3,1],"b":[[2,0,5,1],[4,2,4,3]],"s":2},"B7":{"f":[-1,2,1,2,0,2],"g":[0,2,1,3,0,4],"b":[],"s":1},"Bb":{"f":[-1,1,3,3,3,1],"g":[0,1,2,3,4,1],"b":[[1,1,5,1]],"s":1},"Bb/C":{"f":[-1,3,3,3,3,1],"g":[0,3,3,3,3,1],"b":[[3,1,4,3]],"s":1},"Bb/D":{"f":[-1,-1,0,3,3,1],"g":[0,0,0,2,2,1],"b":[[3,3,4,2]],"s":1},"Bb/F":{"f":[-1,-1,3,3,3,1],"g":[0,0,2,3,4,1],"b":[],"s":1},"Bb2":{"f":[-1,1,0,3,1,1],"g":[0,1,0,3,2,2],"b":[[1,4,5,2]],"s":1},"Bb7":{"f":[-1,1,3,1,3,1],"g":[0,1,2,1,2,1],"b":[[1,1,5,1],[3,2,4,2]],"s":1},"Bbdim7":{"f":[-1,1,2,0,2,-1],"g":[0,2,3,1,4,0],"b":[],"s":1},"Bbm":{"f":[-1,1,3,3,2,1],"g":[0,1,3,3,2,1],"b":[[1,1,5,1],[3,2,3,3]],"s":1},"Bbm6":{"f":[-1,1,3,3,2,3],"g":[0,1,3,3,2,3],"b":[[3,2,5,3]],"s":1},"Bbm7":{"f":[-1,1,3,1,2,1],"g":[0,1,3,1,2,1],"b":[[1,1,5,1]],"s":1},"Bbmaj7":{"f":[-1,1,3,2,3,1],"g":[0,1,3,2,3,1],"b":[[1,1,5,1],[3,2,4,3]],"s":1},"Bbsus4":{"f":[-1,1,3,3,4,1],"g":[0,1,2,2,3,1],"b":[[1,1,5,1],[3,2,3,2]],"s":1},"Bdim7":{"f":[-1,2,3,1,3,-1],"g":[0,2,3,1,4,0],"b":[],"s":1},"Bm":{"f":[-1,2,4,4,3,2],"g":[0,1,3,4,2,1],"b":[[2,1,5,1]],"s":2},"Bm6":{"f":[-1,2,4,4,3,4],"g":[0,1,3,3,2,3],"b":[[4,2,5,3]],"s":2},"Bm7":{"f":[-1,2,4,2,3,2],"g":[0,1,3,1,2,1],"b":[[2,1,5,1]],"s":2},"Bmaj7":{"f":[-1,2,4,3,4,2],"g":[0,1,3,2,3,1],"b":[[2,1,5,1],[4,2,4,3]],"s":2},"Bsus4":{"f":[-1,2,4,4,5,2],"g":[0,1,2,2,3,1],"b":[[2,1,5,1],[4,2,3,2]],"s":2},"C":{"f":[-1,3,2,0,1,0],"g":[0,3,2,0,1,0],"b":[],"s":1},"C#":{"f":[-1,4,6,6,6,4],"g":[0,1,2,2,2,1],"b":[[4,1,5,1],[6,2,4,2]],"s":4},"C#/Ab":{"f":[4,4,3,1,2,1],"g":[4,4,3,1,2,1],"b":[[1,3,5,1],[4,0,1,4]],"s":1},"C#/F":{"f":[-1,-1,3,1,2,1],"g":[0,0,3,1,2,1],"b":[[1,3,5,1]],"s":1},"C#7":{"f":[-1,4,6,4,6,4],"g":[0,1,2,1,2,1],"b":[[4,1,5,1],[6,2,4,2]],"s":4},"C#dim7":{"f":[-1,4,5,3,5,-1],"g":[0,2,3,1,4,0],"b":[],"s":3},"C#m":{"f":[-1,4,6,6,5,4],"g":[0,1,3,3,2,1],"b":[[4,1,5,1],[6,2,3,3]],"s":4},"C#m7":{"f":[-1,4,6,4,5,4],"g":[0,1,3,1,2,1],"b":[[4,1,5,1]],"s":4},"C#maj7":{"f":[-1,4,6,5,6,4],"g":[0,1,3,2,3,1],"b":[[4,1,5,1],[6,2,4,3]],"s":4},"C#sus4":{"f":[-1,4,6,6,7,4],"g":[0,1,2,2,3,1],"b":[[4,1,5,1],[6,2,3,2]],"s":4},"C/D":{"f":[-1,-1,0,0,1,0],"g":[0,0,0,0,1,0],"b":[],"s":1},"C/E":{"f":[0,3,2,0,1,0],"g":[0,3,2,0,1,0],"b":[],"s":1},"C/G":{"f":[3,3,2,0,1,0],"g":[4,3,2,0,1,0],"b":[],"s":1},"C7":{"f":[-1,3,2,3,1,0],"g":[0,3,2,4,1,0],"b":[],"s":1},"Cadd9":{"f":[-1,3,2,0,3,3],"g":[0,2,1,0,3,4],"b":[],"s":2},"Cdim7":{"f":[-1,3,4,2,4,-1],"g":[0,2,3,1,4,0],"b":[],"s":2},"Cm":{"f":[-1,3,5,5,4,3],"g":[0,1,3,4,2,1],"b":[[3,1,5,1]],"s":3},"Cm6":{"f":[-1,3,1,2,1,3],"g":[0,3,1,2,1,4],"b":[[1,2,4,1]],"s":1},"Cm7":{"f":[-1,3,5,3,4,3],"g":[0,1,3,1,2,1],"b":[[3,1,5,1]],"s":3},"Cmaj7":{"f":[-1,3,2,0,0,0],"g":[0,3,2,0,0,0],"b":[],"s":2},"Csus4":{"f":[-1,3,3,0,1,1],"g":[0,3,4,0,1,1],"b":[[1,4,5,1]],"s":1},"D":{"f":[-1,-1,0,2,3,2],"g":[0,0,0,1,3,2],"b":[],"s":2},"D/A":{"f":[-1,0,0,2,3,2],"g":[0,0,0,1,3,2],"b":[],"s":2},"D/F#":{"f":[2,-1,0,2,3,2],"g":["T",0,0,1,3,2],"b":[],"s":2},"D7":{"f":[-1,-1,0,2,1,2],"g":[0,0,0,2,1,3],"b":[],"s":1},"Dm":{"f":[-1,-1,0,2,3,1],"g":[0,0,0,2,3,1],"b":[],"s":1},"Dm7":{"f":[-1,-1,0,2,1,1],"g":[0,0,0,2,1,1],"b":[[1,4,5,1]],"s":1},"Dmaj7":{"f":[-1,-1,0,2,2,2],"g":[0,0,0,1,1,1],"b":[[2,3,5,1]],"s":2},"Dsus4":{"f":[-1,-1,0,2,3,3],"g":[0,0,0,1,3,4],"b":[],"s":2},"E":{"f":[0,2,2,1,0,0],"g":[0,2,3,1,0,0],"b":[],"s":1},"E/Ab":{"f":[4,2,2,4,-1,-1],"g":[2,1,1,2,0,0],"b":[[2,1,2,1],[4,0,3,2]],"s":2},"E/B":{"f":[-1,2,2,1,0,0],"g":[0,2,3,1,0,0],"b":[],"s":1},"E/F#":{"f":[2,2,2,1,0,0],"g":[2,2,2,1,0,0],"b":[[2,0,2,2]],"s":1},"E/G#":{"f":[4,2,2,1,0,0],"g":[4,2,3,1,0,0],"b":[],"s":1},"E2":{"f":[-1,7,9,11,9,7],"g":[0,1,2,3,2,1],"b":[[7,1,5,1],[9,2,4,2]],"s":7},"E7":{"f":[0,2,0,1,0,0],"g":[0,2,0,1,0,0],"b":[],"s":1},"Eb":{"f":[-1,6,8,8,8,6],"g":[0,1,2,2,2,1],"b":[[6,1,5,1],[8,2,4,2]],"s":6},"Eb/Bb":{"f":[-1,1,1,0,-1,3],"g":[0,1,1,0,0,2],"b":[[1,1,2,1]],"s":1},"Eb/F":{"f":[1,1,1,0,-1,-1],"g":[1,1,1,0,0,0],"b":[[1,0,2,1]],"s":1},"Eb/G":{"f":[3,1,1,0,-1,-1],"g":[2,1,1,0,0,0],"b":[[1,1,2,1]],"s":1},"Eb2":{"f":[-1,6,8,10,8,6],"g":[0,1,2,3,2,1],"b":[[6,1,5,1],[8,2,4,2]],"s":6},"Eb7":{"f":[-1,6,8,6,8,6],"g":[0,1,2,1,2,1],"b":[[6,1,5,1],[8,2,4,2]],"s":6},"Ebm":{"f":[-1,6,8,8,7,6],"g":[0,1,3,3,2,1],"b":[[6,1,5,1],[8,2,3,3]],"s":6},"Ebm7":{"f":[-1,6,8,6,7,6],"g":[0,1,3,1,2,1],"b":[[6,1,5,1]],"s":6},"Ebmaj7":{"f":[-1,6,8,7,8,6],"g":[0,1,3,2,3,1],"b":[[6,1,5,1],[8,2,4,3]],"s":6},"Em":{"f":[0,2,2,0,0,0],"g":[0,2,3,0,0,0],"b":[],"s":2},"Em7":{"f":[0,2,0,0,0,0],"g":[0,2,0,0,0,0],"b":[],"s":2},"Emaj7":{"f":[0,2,1,1,0,0],"g":[0,2,1,1,0,0],"b":[[1,2,3,1]],"s":1},"F":{"f":[1,3,3,2,1,1],"g":[1,3,4,2,1,1],"b":[[1,0,5,1]],"s":1},"F#":{"f":[2,4,4,3,2,2],"g":[1,3,3,2,1,1],"b":[[2,0,5,1],[4,1,2,3]],"s":2},"F#/Ab":{"f":[4,4,4,3,2,2],"g":[3,3,3,2,1,1],"b":[[2,4,5,1],[4,0,2,3]],"s":2},"F#/Bb":{"f":[-1,1,-1,3,2,2],"g":[0,1,0,3,2,2],"b":[[2,4,5,2]],"s":1},"F#/C#":{"f":[-1,4,4,3,2,2],"g":[0,3,3,2,1,1],"b":[[2,4,5,1],[4,1,2,3]],"s":2},"F#2":{"f":[2,4,4,3,2,4],"g":[1,3,3,2,1,3],"b":[[2,0,4,1],[4,1,5,3]],"s":2},"F#7":{"f":[2,4,2,3,2,2],"g":[1,3,1,2,1,1],"b":[[2,0,5,1]],"s":2},"F#dim7":{"f":[-1,9,10,8,10,-1],"g":[0,2,3,1,4,0],"b":[],"s":8},"F#m":{"f":[2,4,4,2,2,2],"g":[1,2,2,1,1,1],"b":[[2,0,5,1],[4,1,2,2]],"s":2},"F#m6":{"f":[2,4,4,2,4,2],"g":[1,2,2,1,2,1],"b":[[2,0,5,1],[4,1,4,2]],"s":2},"F#m7":{"f":[2,4,2,2,2,2],"g":[1,2,1,1,1,1],"b":[[2,0,5,1]],"s":2},"F#maj7":{"f":[2,4,3,3,2,2],"g":[1,3,2,2,1,1],"b":[[2,0,5,1],[3,2,3,2]],"s":2},"F#sus4":{"f":[2,4,4,4,2,2],"g":[1,2,2,2,1,1],"b":[[2,0,5,1],[4,1,3,2]],"s":2},"F/A":{"f":[-1,0,3,2,1,1],"g":[0,0,4,3,1,1],"b":[[1,4,5,1]],"s":1},"F/C":{"f":[-1,3,3,2,1,1],"g":[0,3,4,2,1,1],"b":[[1,4,5,1]],"s":1},"F/G":{"f":[3,-1,3,2,1,1],"g":[3,0,4,2,1,1],"b":[[1,4,5,1]],"s":1},"F2":{"f":[1,3,3,2,1,3],"g":[1,3,3,2,1,3],"b":[[1,0,4,1],[3,1,5,3]],"s":1},"F7":{"f":[1,3,1,2,1,1],"g":[1,3,1,2,1,1],"b":[[1,0,5,1]],"s":1},"Fm":{"f":[1,3,3,1,1,1],"g":[1,3,4,1,1,1],"b":[[1,0,5,1]],"s":1},"Fm6":{"f":[1,3,3,1,3,1],"g":[1,2,2,1,2,1],"b":[[1,0,5,1],[3,1,4,2]],"s":1},"Fm7":{"f":[1,3,1,1,1,1],"g":[1,3,1,1,1,1],"b":[[1,0,5,1]],"s":1},"Fmaj7":{"f":[-1,-1,3,2,1,0],"g":[0,0,3,2,1,0],"b":[],"s":1},"Fsus4":{"f":[1,3,3,3,1,1],"g":[1,2,2,2,1,1],"b":[[1,0,5,1],[3,1,3,2]],"s":1},"G":{"f":[3,2,0,0,0,3],"g":[3,2,0,0,0,4],"b":[],"s":2},"G/A":{"f":[-1,0,0,0,0,3],"g":[0,0,0,0,0,4],"b":[],"s":3},"G/B":{"f":[-1,2,0,0,0,3],"g":[0,1,0,0,0,3],"b":[],"s":2},"G/D":{"f":[-1,-1,0,4,3,3],"g":[0,0,0,3,1,1],"b":[[3,4,5,1]],"s":3},"G2":{"f":[3,2,0,2,0,3],"g":[3,2,0,1,0,4],"b":[],"s":2},"G7":{"f":[3,2,0,0,0,1],"g":[3,2,0,0,0,1],"b":[],"s":1},"Gdim7":{"f":[-1,10,11,9,11,-1],"g":[0,2,3,1,4,0],"b":[],"s":9},"Gm":{"f":[3,5,5,3,3,3],"g":[1,3,4,1,1,1],"b":[[3,0,5,1]],"s":3},"Gm6":{"f":[3,5,5,3,5,3],"g":[1,2,2,1,2,1],"b":[[3,0,5,1],[5,1,4,2]],"s":3},"Gm7":{"f":[3,5,3,3,3,3],"g":[1,3,1,1,1,1],"b":[[3,0,5,1]],"s":3},"Gmaj7":{"f":[3,2,0,0,0,2],"g":[3,2,0,0,0,1],"b":[],"s":2},"Gsus4":{"f":[3,5,5,5,3,3],"g":[1,3,3,3,1,1],"b":[[3,0,5,1],[5,2,4,3]],"s":3}};

const DICT_CATS = [['all','전체'],['major','메이저'],['minor','마이너'],['7','7th'],['m7','m7'],['maj7','maj7'],['susadd','sus·add'],['slash','슬래시'],['other','기타']];
const CAT_LABEL = {major:'메이저', minor:'마이너', '7':'7th', m7:'m7', maj7:'maj7', susadd:'sus·add', slash:'슬래시', other:'기타'};
const CHORD_DICT = [
  ['C','major'], ['D','major'], ['E','major'], ['F','major'], ['G','major'], ['A','major'], ['B','major'], ['Bb','major'],
  ['Am','minor'], ['Bm','minor'], ['Cm','minor'], ['Dm','minor'], ['Em','minor'], ['Fm','minor'], ['Gm','minor'], ['A7','7'],
  ['B7','7'], ['C7','7'], ['D7','7'], ['E7','7'], ['G7','7'], ['Am7','m7'], ['Bm7','m7'], ['Cm7','m7'],
  ['Dm7','m7'], ['Em7','m7'], ['Fm7','m7'], ['Gm7','m7'], ['Amaj7','maj7'], ['Cmaj7','maj7'], ['Dmaj7','maj7'], ['Emaj7','maj7'],
  ['Fmaj7','maj7'], ['Gmaj7','maj7'], ['Asus4','susadd'], ['Csus4','susadd'], ['Dsus4','susadd'], ['Gsus4','susadd'], ['Cadd9','susadd'], ['G2','susadd'],
  ['Bb2','susadd'], ['A2','susadd'], ['C/E','slash'], ['D/F#','slash'], ['G/B','slash'], ['D/A','slash'], ['C/G','slash'], ['G/D','slash'],
  ['E/B','slash'], ['E/G#','slash'], ['A/C#','slash'], ['F/A','slash'], ['F/C','slash'], ['Bb/C','slash'], ['G/A','slash'], ['C/D','slash'],
  ['Am6','other'], ['Cm6','other'], ['C#dim7','other'],
].map(([name, cat]) => ({ name, cat }));

/* ---------- 작은 도우미 ---------- */
function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function uid(prefix){ return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function deepClone(o){ return JSON.parse(JSON.stringify(o)); }

/* ---------- 음이름 · 조옮김 ---------- */
const PC = {C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
const NAMES = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];          // 운지표 사전의 기준 표기
const SHARP_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];    // 올림표 키(G·D·A·E·B·F#)
const FLAT_NAMES = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];     // 내림표 키(F·Bb·Eb·Ab·Db)
const FLAT_KEY_PCS = new Set([1,3,5,8,10]);                                    // Db, Eb, F, Ab, Bb
const KEY_OPTIONS = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const TIME_OPTIONS = ['4/4','3/4','6/8'];

function parseChord(ch){
  if(typeof ch !== 'string') return null;
  const t = ch.trim();
  if(!t) return null;
  let body = t, bass = null;
  const si = t.indexOf('/');
  if(si >= 0){
    body = t.slice(0, si);
    const bs = t.slice(si + 1);
    if(PC[bs] === undefined) return null;
    bass = PC[bs];
  }
  const m = body.match(/^([A-G][#b]?)([a-zA-Z0-9#+\-()]*)$/);
  if(!m) return null;
  return { root: PC[m[1]], q: m[2], bass: bass };
}
function transposeChord(ch, down, names){
  const p = parseChord(ch);
  if(!p) return ch;
  const nm = names || NAMES;
  const mod = (n) => ((n % 12) + 12) % 12;
  let out = nm[mod(p.root - down)] + p.q;
  if(p.bass !== null) out += '/' + nm[mod(p.bass - down)];
  return out;
}
function namesForKey(key, down){
  const p = parseChord(key);
  const mod = (n) => ((n % 12) + 12) % 12;
  const pc = p ? mod(p.root - (down || 0)) : 0;
  return FLAT_KEY_PCS.has(pc) ? FLAT_NAMES : SHARP_NAMES;
}
function formKeyOf(song, capo){
  const d = (capo == null) ? (song.capo || 0) : capo;
  return transposeChord(song.key, d, namesForKey(song.key, d));
}
function canonicalChord(ch){
  const p = parseChord(ch);
  if(!p) return ch;
  let out = NAMES[p.root] + p.q;
  if(p.bass !== null) out += '/' + NAMES[p.bass];
  return out;
}
function shapeFor(sym){ return SHAPES[sym] || SHAPES[canonicalChord(sym)] || null; }
function uniqueChords(song){
  const seen = new Set(), out = [];
  for(const ch of song.chords){ if(!seen.has(ch)){ seen.add(ch); out.push(ch); } }
  return out;
}
function baseOf(sh){ return sh.f.indexOf(0) >= 0 ? 1 : sh.s; }

/* ---------- 운지표 SVG (악보 종이 위 잉크 느낌 — 테마와 무관하게 크림 종이 + 갈색 잉크) ---------- */
const FB = {ink:'#2a1b11', mut:'#a8482a', line:'#94806a', str:'#6f5b48', dot:'#9c5716', dotInk:'#fff8ec', lbl:'#6f5844'};
function fretboardSVG(sym){
  const sh = shapeFor(sym);
  if(!sh) return '';
  const f = sh.f, g = sh.g, barres = sh.b, base = baseOf(sh);
  const xs = [20,40,60,80,100,120];
  const y0 = 38, sp = 27;
  const nF = Math.max(4, Math.max.apply(null, f) - base + 1);
  const bottomY = y0 + sp * nF, viewH = bottomY + 30;
  const p = [];
  for(const x of xs) p.push(`<line x1="${x}" y1="${y0}" x2="${x}" y2="${bottomY}" stroke="${FB.str}" stroke-width="1.25"/>`);
  for(let i=0;i<=nF;i++){
    const y = y0 + i*sp;
    const nut = (i===0 && base===1);
    p.push(`<line x1="${xs[0]-8}" y1="${y}" x2="${xs[5]+8}" y2="${y}" stroke="${nut?FB.ink:FB.line}" stroke-width="${nut?4.2:1.3}" stroke-linecap="round"/>`);
  }
  if(base > 1) p.push(`<text x="10" y="${y0+17}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="${FB.ink}">${base}</text>`);
  for(let i=0;i<6;i++){
    const x = xs[i];
    if(f[i] === 0){
      p.push(`<circle cx="${x}" cy="18" r="5" fill="none" stroke="${FB.ink}" stroke-width="1.9"/>`);
    } else if(f[i] < 0){
      p.push(`<path d="M${x-4.2} 13.8L${x+4.2} 22.2M${x+4.2} 13.8L${x-4.2} 22.2" stroke="${FB.mut}" stroke-width="2.1" stroke-linecap="round"/>`);
    }
  }
  const covered = new Set();
  for(const br of (barres || [])){
    const fret = br[0], from = br[1], to = br[2], finger = br[3];
    const yc = y0 + (fret - base) * sp + sp / 2;
    const x1 = xs[from] - 7, x2 = xs[to] + 7;
    p.push(`<rect x="${x1}" y="${yc-9}" width="${x2-x1}" height="18" rx="9" fill="${FB.dot}"/>`);
    p.push(`<text x="${(xs[from]+xs[to])/2}" y="${yc}" text-anchor="middle" dominant-baseline="central" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${FB.dotInk}">${esc(finger)}</text>`);
    for(let i=from;i<=to;i++){ if(f[i] === fret) covered.add(i); }
  }
  for(let i=0;i<6;i++){
    if(f[i] > 0 && !covered.has(i)){
      const yc = y0 + (f[i] - base) * sp + sp / 2;
      p.push(`<circle cx="${xs[i]}" cy="${yc}" r="10.5" fill="${FB.dot}"/>`);
      p.push(`<text x="${xs[i]}" y="${yc}" text-anchor="middle" dominant-baseline="central" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${FB.dotInk}">${esc(g[i])}</text>`);
    }
  }
  ['E','A','D','G','B','e'].forEach((n,i)=>p.push(`<text x="${xs[i]}" y="${bottomY+17}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="${FB.lbl}">${n}</text>`));
  return `<svg class="fretboard" viewBox="0 0 136 ${viewH}" role="img" aria-label="${esc(sym)} 코드 운지표">${p.join('')}</svg>`;
}
function fretText(sh){ return sh.f.map(x => x < 0 ? 'x' : String(x)).join(' '); }
function fingerText(sh){ return sh.g.map(x => x === 0 ? '–' : String(x)).join(' '); }

/* ---------- 어려운 코드: 현재 카포로 변환된 '잡는 코드' 중 바레·슬래시·하이 포지션 자동 추출 ---------- */
function hardFormsFor(song, capo){
  const useCapo = (capo == null) ? (song.capo || 0) : capo;
  const nm = namesForKey(song.key, useCapo);
  const seen = new Set(), out = [];
  for(const ch of uniqueChords(song)){
    const form = transposeChord(ch, useCapo, nm);
    if(seen.has(form)) continue;
    seen.add(form);
    const sh = shapeFor(form);
    const kinds = [];
    if(form.includes('/')) kinds.push('슬래시');
    if(sh && sh.b && sh.b.length) kinds.push('바레');
    if(sh && !(sh.b && sh.b.length) && baseOf(sh) > 1) kinds.push('하이 포지션');
    if(kinds.length) out.push({ orig: ch, form: form, kind: kinds.join(' · '), sh: sh });
  }
  return out;
}

/* ---------- 스트로크 패턴 ---------- */
const STRUM_MAP = {
  D: {cls:'down', txt:'↓', aria:'다운'},
  U: {cls:'up', txt:'↑', aria:'업'},
  A: {cls:'accent', txt:'↓', aria:'강세 다운'},
  x: {cls:'mute', txt:'✕', aria:'뮤트'},
  '.': {cls:'rest', txt:'·', aria:'쉼'},
  p: {cls:'finger', txt:'p', aria:'베이스'},
  i: {cls:'finger', txt:'i', aria:'3번줄'},
  m: {cls:'finger', txt:'m', aria:'2번줄'},
  a: {cls:'finger', txt:'a', aria:'1번줄'}
};
/* 박자별 한 마디 칸 수: 4/4 → 8칸(8분음표), 3/4 → 6칸, 6/8 → 6칸 */
function strumCells(time){
  if(time === '3/4') return [{l:'1',b:1},{l:'&',b:0},{l:'2',b:1},{l:'&',b:0},{l:'3',b:1},{l:'&',b:0}];
  if(time === '6/8') return [{l:'1',b:1},{l:'2',b:0},{l:'3',b:0},{l:'4',b:1},{l:'5',b:0},{l:'6',b:0}];
  return [{l:'1',b:1},{l:'&',b:0},{l:'2',b:1},{l:'&',b:0},{l:'3',b:1},{l:'&',b:0},{l:'4',b:1},{l:'&',b:0}];
}
function cellsPerBar(time){ return strumCells(time).length; }
function parseStrumString(str){
  const s = String(str == null ? '' : str).replace(/[,\n\t]+/g, ' ').trim();
  const out = []; let bad = false; let i = 0;
  while(i < s.length){
    const ch = s[i];
    if(/\s/.test(ch)){ i++; continue; }
    if(ch === '↓' || ch === 'D'){
      const nx = s[i+1];
      if(nx === '*' || nx === '!' || nx === '>'){ out.push('A'); i += 2; } else { out.push('D'); i++; }
      continue;
    }
    if(ch === '↑' || ch === 'U'){
      if(s[i+1] === '*' || s[i+1] === '!' || s[i+1] === '>'){ i += 2; } else { i++; }
      out.push('U'); continue;
    }
    if(ch === '✕' || ch === 'x' || ch === 'X'){ out.push('x'); i++; continue; }
    if(ch === '.' || ch === '·' || ch === '-' || ch === 'ㅡ'){ out.push('.'); i++; continue; }
    if(ch === 'p' || ch === 'i' || ch === 'm' || ch === 'a'){ out.push(ch); i++; continue; }
    bad = true; i++;
  }
  return { tokens: out, bad: bad };
}
function fitStrumTokens(tokens, time){
  const cells = cellsPerBar(time);
  if(!tokens || !tokens.length) return [];
  if(tokens.length === cells) return tokens.slice();
  if(tokens.length < cells) return tokens.concat(new Array(cells - tokens.length).fill('.'));
  return tokens.slice(0, cells);
}
function strumToText(tokens){
  return (tokens || []).map(t => t === 'A' ? '↓*' : (STRUM_MAP[t] ? STRUM_MAP[t].txt : t)).join(' ');
}
const STRUM_PRESETS = {
  '4/4': [
    {name:'8비트 칼립소 (2·4박 강세)', tokens:['D','D','A','U','D','U','A','U']},
    {name:'8비트 고고', tokens:['D','D','U','U','D','U','D','U']},
    {name:'느린 8비트 발라드', tokens:['A','D','U','U','A','U','D','U']},
    {name:'4분음표 다운', tokens:['D','.','D','.','D','.','D','.']},
    {name:'뮤트 펑크', tokens:['D','x','D','x','D','x','D','x']}
  ],
  '3/4': [
    {name:'3/4 왈츠 스트로크', tokens:['D','U','D','U','D','U']},
    {name:'3/4 아르페지오 p-i-m-a-m-i', tokens:['p','i','m','a','m','i']},
    {name:'3/4 다운 스트로크', tokens:['D','.','D','.','D','.']}
  ],
  '6/8': [
    {name:'6/8 아르페지오 p-i-m-a-m-i', tokens:['p','i','m','a','m','i']},
    {name:'6/8 스트로크', tokens:['D','D','D','U','D','U']}
  ]
};
function strumGridHTML(time, tokens){
  const toks = tokens || [];
  if(!toks.length) return '';
  const cells = strumCells(time);
  const n = Math.min(toks.length, cells.length);
  let html = '';
  for(let i = 0; i < n; i++){
    const tok = toks[i];
    const m = STRUM_MAP[tok] || STRUM_MAP['.'];
    const c = cells[i];
    html += `<div class="sg-cell${c.b ? ' is-beat' : ''}"><span class="sg-beat">${esc(c.l)}</span><span class="sg-mark ${m.cls}" aria-label="${m.aria}">${m.txt}</span></div>`;
  }
  const aria = toks.map(t => (STRUM_MAP[t] || STRUM_MAP['.']).aria).join(', ');
  return `<div class="strum-grid" style="--sg-n:${n}" role="img" aria-label="스트로크 박자표 ${esc(time)}: ${esc(aria)}">${html}</div>`;
}
function strumLegendHTML(tokens){
  const toks = tokens || [];
  if(toks.some(t => ['p','i','m','a'].includes(t))) return `<div class="strum-legend"><span><b>p</b> 베이스</span><span><b>i</b> 3번줄</span><span><b>m</b> 2번줄</span><span><b>a</b> 1번줄</span><span>한 마디 ${toks.length}음 아르페지오</span></div>`;
  return `<div class="strum-legend"><span><b>↓</b> 다운</span><span><b>↑</b> 업</span><span><b>↓&gt;</b> 강세</span><span>✕ 뮤트</span><span>· 쉼</span></div>`;
}
