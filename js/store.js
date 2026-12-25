/* ============================================================================
   콘티코드 · ContiChord — 저장소
   - 상태(곡·주차·체크·메모·설정): localStorage 'contichord_state_v1' (JSON 1개)
   - 악보 사진: IndexedDB 'contichord' > objectStore 'contichord_sheets'
       레코드 = { songId, data(dataURL JPEG), w, h, bytes, updatedAt }
   - 연습 완료 체크 키: state.done['<weekId>:<songId>']  (예전 done_<weekId>:<songId> 규칙)
   ============================================================================ */
const LS_KEY = 'contichord_state_v1';
const IDB_NAME = 'contichord';
const IDB_STORE = 'contichord_sheets';
const MAX_SHEET_WIDTH = 1600;
const SHEET_JPEG_QUALITY = 0.85;

/* ---------- 기본 데모 곡 3개 (저작권 안전: 퍼블릭 도메인 1곡 + 자작 연습 샘플 2곡) ---------- */
const DEFAULT_SONGS = [
  {
    id: 'song_amazing_grace',
    title: 'Amazing Grace',
    artist: 'Traditional · Public Domain',
    key: 'G', capo: 0, time: '3/4', bpm: 76,
    chords: ['G', 'C', 'D', 'D7', 'Em'],
    strum: ['p', 'i', 'm', 'a', 'm', 'i'],
    stroke: '아르페지오 3/4 · p-i-m-a-m-i (한 마디 6음)',
    sections: '1절~4절 · 각 16마디',
    tip: '1절은 여리게 → 2·3절 조금 더 → 4절은 가장 따뜻하게. 끝은 G로 길게 울려요.'
  },
  {
    id: 'song_sample_a',
    title: '연습 샘플 A · 오픈 G 진행',
    artist: '자작 연습 샘플',
    key: 'G', capo: 0, time: '4/4', bpm: 92,
    chords: ['G', 'Em', 'C', 'D', 'G/B', 'Am7', 'D7'],
    strum: ['D', 'D', 'A', 'U', 'D', 'U', 'A', 'U'],
    stroke: '8비트 칼립소 · 2·4박 강세',
    sections: '인트로 4 - A 8 - B 8 - A 8',
    tip: 'G/B는 5번 줄 2프렛을 베이스로 잡아요. 카포 없이 오픈 코드로 반복해 보세요.'
  },
  {
    id: 'song_sample_b',
    title: '연습 샘플 B · F키 카포 3 D폼',
    artist: '자작 연습 샘플',
    key: 'F', capo: 3, time: '4/4', bpm: 84,
    chords: ['F', 'C/E', 'Dm7', 'Bb', 'Gm7', 'C7'],
    strum: ['A', 'D', 'U', 'U', 'A', 'U', 'D', 'U'],
    stroke: '느린 8비트 발라드 · 후렴은 한 단계 힘 있게',
    sections: '인트로 4 - 1절 8 - 후렴 8 - 2절 8 - 후렴 8',
    tip: '카포 3프렛 · D폼으로 잡으면 F키가 그대로 나와요. 카포를 바꾸며 어려운 코드 밴드가 어떻게 바뀌는지 확인해 보세요.'
  }
];

/* ---------- 기본 샘플 주차 1개 ---------- */
const DEFAULT_WEEKS = [
  {
    id: 'week_sample_1',
    date: '2026-12-27',
    name: '첫 연습 주차',
    memo: '샘플 주차예요. 곡을 담고 연습 완료를 체크해 보세요.',
    songIds: ['song_amazing_grace', 'song_sample_a', 'song_sample_b']
  }
];

let state = null;
let SHEETS = new Map();   // songId -> { songId, data, w, h, bytes, updatedAt }

/* ---------- 상태 ---------- */
function defaultState(){
  return {
    version: 1,
    songs: deepClone(DEFAULT_SONGS),
    weeks: deepClone(DEFAULT_WEEKS),
    done: {},
    weekNotes: {},
    memos: {},
    capoOverride: {},
    bpmOverride: {},
    selectedWeek: DEFAULT_WEEKS[0].id,
    settings: { theme: 'dark' }
  };
}

function sanitizeSong(raw){
  if(!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim() || uid('song');
  const title = String(raw.title || '').trim();
  if(!title) return null;
  const key = KEY_OPTIONS.includes(raw.key) ? raw.key : 'G';
  let capo = parseInt(raw.capo, 10);
  if(!(capo >= 0 && capo <= 7)) capo = 0;
  const time = TIME_OPTIONS.includes(raw.time) ? raw.time : '4/4';
  let bpm = parseInt(raw.bpm, 10);
  if(!(bpm >= 40 && bpm <= 220)) bpm = null;
  const chords = [];
  (Array.isArray(raw.chords) ? raw.chords : []).forEach(c => {
    const t = String(c || '').trim();
    if(t && parseChord(t) && !chords.includes(t)) chords.push(t);
  });
  let strum = [];
  if(Array.isArray(raw.strum)) strum = raw.strum.filter(t => STRUM_MAP[t]);
  strum = fitStrumTokens(strum, time);
  return {
    id: id,
    title: title,
    artist: String(raw.artist || '').trim(),
    key: key, capo: capo, time: time, bpm: bpm,
    chords: chords, strum: strum,
    stroke: String(raw.stroke || '').trim(),
    sections: String(raw.sections || '').trim(),
    tip: String(raw.tip || '').trim()
  };
}

function sanitizeWeek(raw){
  if(!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim() || uid('week');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || '')) ? raw.date : '';
  const name = String(raw.name || '').trim() || (date ? date.slice(5).replace('-', '/') : '이름 없는 주차');
  const songIds = (Array.isArray(raw.songIds) ? raw.songIds : []).map(String);
  return { id: id, date: date, name: name, memo: String(raw.memo || '').trim(), songIds: songIds };
}

function loadState(){
  let stored = null;
  try{ stored = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); }catch(e){ stored = null; }
  const base = defaultState();
  if(!stored || typeof stored !== 'object'){
    state = base;
    return;
  }
  state = {
    version: 1,
    songs: (Array.isArray(stored.songs) ? stored.songs : base.songs).map(sanitizeSong).filter(Boolean),
    weeks: (Array.isArray(stored.weeks) ? stored.weeks : base.weeks).map(sanitizeWeek).filter(Boolean),
    done: (stored.done && typeof stored.done === 'object') ? stored.done : {},
    weekNotes: (stored.weekNotes && typeof stored.weekNotes === 'object') ? stored.weekNotes : {},
    memos: (stored.memos && typeof stored.memos === 'object') ? stored.memos : {},
    capoOverride: (stored.capoOverride && typeof stored.capoOverride === 'object') ? stored.capoOverride : {},
    bpmOverride: (stored.bpmOverride && typeof stored.bpmOverride === 'object') ? stored.bpmOverride : {},
    selectedWeek: stored.selectedWeek || (base.weeks[0] && base.weeks[0].id) || null,
    settings: Object.assign({ theme: 'dark' }, stored.settings || {})
  };
  const ids = new Set(state.songs.map(s => s.id));
  state.weeks.forEach(w => { w.songIds = w.songIds.filter(id => ids.has(id)); });
  if(!state.weeks.some(w => w.id === state.selectedWeek)) state.selectedWeek = state.weeks[0] ? state.weeks[0].id : null;
}

function saveState(){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); return true; }
  catch(e){ return false; }
}

/* ---------- 조회 도우미 ---------- */
function getSong(id){ return state.songs.find(s => s.id === id) || null; }
function getWeek(id){ return state.weeks.find(w => w.id === id) || null; }
function sortedWeeks(){
  return state.weeks
    .slice()
    .map((w, i) => ({ w: w, i: i }))
    .sort((a, b) => {
      if(a.w.date && b.w.date && a.w.date !== b.w.date) return b.w.date.localeCompare(a.w.date);
      if(a.w.date && !b.w.date) return -1;
      if(!a.w.date && b.w.date) return 1;
      return a.i - b.i;
    })
    .map(x => x.w);
}
function selectedWeek(){ return getWeek(state.selectedWeek) || sortedWeeks()[0] || null; }
function weekSongs(w){ if(!w) return []; return w.songIds.map(getSong).filter(Boolean); }
function doneKey(weekId, songId){ return weekId + ':' + songId; }          // == done_<weekId>:<songId>
function isDone(weekId, songId){ return !!(weekId && state.done[doneKey(weekId, songId)]); }
function getCapo(song){
  const v = parseInt(state.capoOverride[song.id], 10);
  return (v >= 0 && v <= 7) ? v : (song.capo || 0);
}
function getBpm(song){
  const v = parseInt(state.bpmOverride[song.id], 10);
  return (v >= 40 && v <= 220) ? v : (song.bpm || 76);
}

/* ---------- IndexedDB + localStorage 자동 폴백: 악보 사진 ---------- */
const LS_SHEET_PREFIX = 'contichord_sheet_';
let idbPromise = null;
let idbBlocked = false;

function lsSheetKey(songId){ return LS_SHEET_PREFIX + songId; }
function loadSheetsFromLs(){
  try{
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(!k || k.indexOf(LS_SHEET_PREFIX) !== 0) continue;
      const songId = k.slice(LS_SHEET_PREFIX.length);
      if(!songId || SHEETS.has(songId)) continue;
      try{
        const r = JSON.parse(localStorage.getItem(k) || 'null');
        if(r && r.data) SHEETS.set(songId, Object.assign({ songId: songId }, r));
      }catch(e){}
    }
  }catch(e){}
}
function recompressDataUrl(dataUrl, maxW, quality){
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try{
        const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
        const scale = Math.min(1, maxW / sw);
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const data = canvas.toDataURL('image/jpeg', quality);
        const bytes = Math.round((data.length - data.indexOf(',') - 1) * 0.75);
        resolve({ data: data, w: w, h: h, bytes: bytes });
      }catch(e){ reject(e); }
    };
    img.onerror = () => reject(new Error('이미지 재압축에 실패했어요.'));
    img.src = dataUrl;
  });
}
async function lsPutSheet(rec){
  /* 먼저 그대로 시도, 용량이 크면 단계적으로 압축해 localStorage에 저장 */
  const tries = [
    { maxW: 1200, q: 0.78 },
    { maxW: 1000, q: 0.68 },
    { maxW: 850,  q: 0.58 }
  ];
  try{
    localStorage.setItem(lsSheetKey(rec.songId), JSON.stringify(rec));
    return rec;
  }catch(firstErr){
    for(const t of tries){
      try{
        const c = await recompressDataUrl(rec.data, t.maxW, t.q);
        const nextRec = { songId: rec.songId, data: c.data, w: c.w, h: c.h, bytes: c.bytes, updatedAt: rec.updatedAt };
        localStorage.setItem(lsSheetKey(rec.songId), JSON.stringify(nextRec));
        return nextRec;
      }catch(e){}
    }
    throw new Error('저장 공간이 부족해요. 사용하지 않는 악보 사진을 지우고 다시 시도해 주세요.');
  }
}
function lsDelSheet(songId){
  try{ localStorage.removeItem(lsSheetKey(songId)); }catch(e){}
}

function openIdb(){
  if(idbBlocked) return Promise.reject(new Error('IndexedDB 차단됨'));
  if(idbPromise) return idbPromise;
  idbPromise = new Promise((resolve, reject) => {
    try{
      if(!('indexedDB' in window)){ idbBlocked = true; reject(new Error('IndexedDB 미지원')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if(!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'songId' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { idbBlocked = true; reject(req.error || new Error('IndexedDB 열기 실패')); };
    }catch(err){
      idbBlocked = true;
      reject(err);
    }
  });
  idbPromise.catch(() => { idbPromise = null; });
  return idbPromise;
}
function idbTx(mode, fn){
  return openIdb().then(db => new Promise((resolve, reject) => {
    try{
      const tx = db.transaction(IDB_STORE, mode);
      const store = tx.objectStore(IDB_STORE);
      let result;
      const req = fn(store);
      if(req) req.onsuccess = () => { result = req.result; };
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || new Error('IndexedDB 작업 실패'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB 작업 중단'));
    }catch(err){ reject(err); }
  }));
}
function loadSheets(){
  SHEETS = new Map();
  return idbTx('readonly', store => store.getAll())
    .then(recs => {
      (recs || []).forEach(r => { if(r && r.songId && r.data) SHEETS.set(r.songId, r); });
      loadSheetsFromLs();
      return SHEETS;
    })
    .catch(() => {
      idbBlocked = true;
      loadSheetsFromLs();
      return SHEETS;
    });
}
function idbPutSheet(rec){
  return idbTx('readwrite', store => store.put(rec))
    .catch(() => {
      idbBlocked = true;
      return lsPutSheet(rec).then(saved => {
        if(saved && saved.data) Object.assign(rec, saved);
      });
    });
}
function idbDelSheet(songId){
  lsDelSheet(songId);
  return idbTx('readwrite', store => store.delete(songId)).catch(() => { idbBlocked = true; });
}

/* ---------- 악보 사진 압축: 최대 폭 1600px · JPEG 0.85 ---------- */
function isLikelyImageFile(file){
  if(!file) return false;
  if(/^image\//i.test(file.type || '')) return true;
  if(/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name || '')) return true;
  /* Android WebView·일부 파일 선택기는 type과 확장자가 비어 올 수 있음 → 일단 디코딩 시도 */
  if(!file.type) return true;
  return false;
}
function readFileAsDataURL(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요.'));
    reader.readAsDataURL(file);
  });
}
function compressImageFile(file){
  return new Promise(async (resolve, reject) => {
    if(!isLikelyImageFile(file)){ reject(new Error('이미지 파일만 올릴 수 있어요.')); return; }
    let srcUrl = '';
    try{
      /* Android/iOS 샌드박스 WebView에서 blob: URL img 로딩 실패를 피하기 위해 Data URL 우선 사용 */
      srcUrl = await readFileAsDataURL(file);
    }catch(e){
      try{ srcUrl = URL.createObjectURL(file); }
      catch(e2){ reject(new Error('이미지 파일을 읽지 못했어요.')); return; }
    }
    const isBlob = /^blob:/.test(srcUrl);
    const cleanup = () => { if(isBlob){ try{ URL.revokeObjectURL(srcUrl); }catch(e){} } };
    const img = new Image();
    img.onload = () => {
      try{
        const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
        if(!sw || !sh){ cleanup(); reject(new Error('이미지 크기를 읽을 수 없어요.')); return; }
        const scale = Math.min(1, MAX_SHEET_WIDTH / sw);
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const data = canvas.toDataURL('image/jpeg', SHEET_JPEG_QUALITY);
        cleanup();
        if(!/^data:image\/jpeg/.test(data)){ reject(new Error('이미지를 변환하지 못했어요.')); return; }
        const bytes = Math.round((data.length - data.indexOf(',') - 1) * 0.75);
        resolve({ data: data, w: w, h: h, bytes: bytes });
      }catch(err){ cleanup(); reject(err); }
    };
    img.onerror = () => { cleanup(); reject(new Error('이미지를 불러올 수 없어요. JPG/PNG 사진으로 다시 시도해 주세요.')); };
    img.src = srcUrl;
  });
}

/* ---------- 백업 (JSON) ---------- */
function buildBackup(){
  const recs = Array.from(SHEETS.values());
  const totalBytes = recs.reduce((a, r) => a + (r.bytes || 0), 0);
  const mb = (totalBytes / 1048576).toFixed(1);
  const sheetNote = recs.length
    ? `악보 사진 ${recs.length}장(약 ${mb} MB)은 이 기기(IndexedDB)에만 저장되어 백업 JSON에는 포함되지 않아요.`
    : '등록된 악보 사진은 없어요.';
  return {
    app: 'contichord',
    version: 1,
    exportedAt: new Date().toISOString(),
    songs: deepClone(state.songs),
    weeks: deepClone(state.weeks),
    done: deepClone(state.done),
    weekNotes: deepClone(state.weekNotes),
    memos: deepClone(state.memos),
    capoOverride: deepClone(state.capoOverride),
    bpmOverride: deepClone(state.bpmOverride),
    selectedWeek: state.selectedWeek || null,
    settings: deepClone(state.settings),
    sheets: { count: recs.length, totalBytes: totalBytes, note: sheetNote }
  };
}
function applyBackup(obj){
  if(!obj || typeof obj !== 'object' || obj.app !== 'contichord' || !Array.isArray(obj.songs) || !Array.isArray(obj.weeks)){
    throw new Error('콘티코드 백업 파일(JSON)이 아니에요.');
  }
  const songs = obj.songs.map(sanitizeSong).filter(Boolean);
  const ids = new Set(songs.map(s => s.id));
  const weeks = obj.weeks.map(sanitizeWeek).filter(Boolean).map(w => Object.assign({}, w, { songIds: w.songIds.filter(id => ids.has(id)) }));
  const plainObj = (v) => (v && typeof v === 'object' && !Array.isArray(v)) ? JSON.parse(JSON.stringify(v)) : {};
  state.songs = songs;
  state.weeks = weeks;
  state.done = plainObj(obj.done);
  state.weekNotes = plainObj(obj.weekNotes);
  state.memos = plainObj(obj.memos);
  state.capoOverride = plainObj(obj.capoOverride);
  state.bpmOverride = plainObj(obj.bpmOverride);
  if(obj.settings && typeof obj.settings === 'object') state.settings = Object.assign({ theme: 'dark' }, obj.settings);
  state.selectedWeek = (obj.selectedWeek && weeks.some(w => w.id === obj.selectedWeek)) ? obj.selectedWeek : (weeks[0] ? weeks[0].id : null);
  return { songs: songs.length, weeks: weeks.length };
}
