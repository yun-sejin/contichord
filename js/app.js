/* ============================================================================
   콘티코드 · ContiChord — 화면 · 라우팅 · 실전 연주 기능
   의존: js/chords.js (데이터·이론), js/store.js (상태·IndexedDB·백업)
   ============================================================================ */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const pad2 = n => String(n).padStart(2, '0');
function rich(text){ return esc(text).replace(/\[([^\]]*[↓↑][^\]]*)\]/g, '<span class="arrows">[$1]</span>'); }

/* ---------- 아이콘 ---------- */
const CHECK_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const PLAY_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const STOP_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="1.6"/></svg>';
const ZOOM_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 7.8v5.4M7.8 10.5h5.4"/></svg>';
const ARROW_LEFT_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
const SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2L20 20"/></svg>';
const SUN_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
const MOON_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const PRINT_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/></svg>';
const CAMERA_SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="13" width="36" height="26" rx="5"/><path d="M17 13l3-5h8l3 5"/><circle cx="24" cy="26" r="7"/><circle cx="24" cy="26" r="2.4" fill="currentColor" stroke="none"/></svg>';
const DOWNLOAD_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 19.5h14"/></svg>';
const UPLOAD_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V4.5M7.5 9L12 4.5 16.5 9M5 19.5h14"/></svg>';
const NOTE_SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 35V11l18-4v24"/><ellipse cx="14" cy="35" rx="5.4" ry="4.3" fill="currentColor" stroke="none"/><ellipse cx="32" cy="31" rx="5.4" ry="4.3" fill="currentColor" stroke="none"/></svg>';

/* ---------- 상태(화면) ---------- */
const main = $('#main');
let route = { view: 'weeks' };
let curSong = null, curWeekId = null, curCapo = 0, curBpm = 76;
let dictFilter = 'all', dictQuery = '', libQuery = '';
let memoTimer = null, savedTimer = null, weekNoteTimer = null, weekSavedTimer = null, toastTimer = null;
let pendingSheet;   // 곡 모달: undefined = 변경 없음 · null = 사진 삭제 · {data,w,h,bytes} = 새 사진
let pickerWeekId = null, pickerDraft = [];

/* ---------- 날짜 도우미 ---------- */
const WD = ['일', '월', '화', '수', '목', '금', '토'];
function fmtDateKR(dateStr){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
  if(!m) return '';
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return `${+m[2]}/${+m[3]} (${WD[d.getDay()]})`;
}
function todayISO(){
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function capoBadgeFor(song, capo){
  const c = (capo == null) ? getCapo(song) : capo;
  const fk = formKeyOf(song, c);
  return c > 0 ? `카포 ${c} · ${fk}폼` : `카포 없음 · ${fk}폼`;
}

/* ---------- 토스트 ---------- */
function showToast(msg){
  const el = $('#toast');
  if(!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ============================================================================
   주차 콘티 탭
   ============================================================================ */
function weekChipHTML(w, activeId){
  const songs = weekSongs(w);
  const done = songs.filter(s => isDone(w.id, s.id)).length;
  const meta = (w.date ? fmtDateKR(w.date) + ' · ' : '') + (songs.length ? `${done}/${songs.length}` : '0곡');
  return `<button type="button" class="week-chip" data-week-chip="${esc(w.id)}" aria-pressed="${w.id === activeId}" aria-label="${esc(w.name)} ${esc(meta)}"><span class="wc-label">${esc(w.name)}</span><span class="wc-meta">${esc(meta)}</span></button>`;
}
function weekRowHTML(s, weekId, idx, total){
  const done = isDone(weekId, s.id);
  const hasSheet = SHEETS.has(s.id);
  return `<article class="song-row ${done ? 'is-done' : ''}" data-row="${esc(s.id)}">
    <div class="row-main">
      <button type="button" class="song-open" data-open-week-song="${esc(s.id)}" data-weeklink="${esc(weekId)}" aria-label="${esc(s.title)} 상세 보기">
        <span class="song-no">${pad2(idx + 1)}</span>
        <span class="song-info">
          <span class="song-title">${esc(s.title)}</span>
          ${s.artist ? `<span class="song-sub">${esc(s.artist)}</span>` : ''}
          <span class="song-meta">
            <span class="badge badge-key">${esc(s.key)}키</span>
            <span class="meta-arrow" aria-hidden="true">→</span>
            <span class="badge">${esc(capoBadgeFor(s, getCapo(s)))}</span>
            <span class="badge badge-bpm">${esc(s.time)}</span>
            ${s.bpm ? `<span class="badge badge-bpm">${s.bpm} BPM</span>` : ''}
            ${hasSheet ? '<span class="badge badge-sheet">악보 있음</span>' : ''}
          </span>
        </span>
      </button>
      <button type="button" class="check" data-done="${esc(s.id)}" data-week="${esc(weekId)}" aria-pressed="${done}" aria-label="${esc(s.title)} 연습 완료 ${done ? '해제' : '체크'}">${CHECK_SVG}</button>
    </div>
    <div class="row-tools">
      <button type="button" class="tool-btn" data-move-up="${esc(s.id)}" ${idx === 0 ? 'disabled' : ''} aria-label="${esc(s.title)} 위로 이동">↑ 위로</button>
      <button type="button" class="tool-btn" data-move-down="${esc(s.id)}" ${idx === total - 1 ? 'disabled' : ''} aria-label="${esc(s.title)} 아래로 이동">↓ 아래로</button>
      <span class="tool-spacer"></span>
      <button type="button" class="tool-btn tool-danger" data-remove-from-week="${esc(s.id)}" aria-label="${esc(s.title)} 주차에서 빼기">주차에서 빼기</button>
    </div>
  </article>`;
}
function viewWeeks(){
  const weeks = sortedWeeks();
  const head = `<section class="page-head">
      <div>
        <h2 class="list-title">주차 콘티</h2>
        <p class="list-desc">주차를 만들고 곡을 담아 순서를 정하세요. 연습 완료를 체크하면 진행률이 쌓여요.</p>
      </div>
      <div class="head-actions"><button type="button" class="btn-primary" data-new-week>＋ 새 주차 만들기</button></div>
    </section>`;
  if(!weeks.length){
    return head + `<div class="card empty-card">
      ${NOTE_SVG}
      <p class="empty-title">아직 주차가 없어요</p>
      <p class="empty-desc">‘＋ 새 주차 만들기’로 첫 주차를 만들고, 곡 라이브러리에서 곡을 담아 보세요.</p>
      <button type="button" class="btn-primary" data-new-week>＋ 새 주차 만들기</button>
    </div>`;
  }
  const w = selectedWeek();
  if(state.selectedWeek !== w.id) state.selectedWeek = w.id;
  const songs = weekSongs(w);
  const total = songs.length;
  const done = songs.filter(s => isDone(w.id, s.id)).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const chips = weeks.map(x => weekChipHTML(x, w.id)).join('');
  const memo = state.weekNotes[w.id] || '';
  return `${head}
    <div class="week-strip" role="group" aria-label="주차 선택">${chips}</div>
    <section class="card week-card" aria-label="${esc(w.name)} 콘티">
      <div class="week-head">
        <div class="week-head-main">
          <span class="week-date">${esc(w.name)}</span>
          <span class="week-badge">${w.date ? esc(fmtDateKR(w.date)) : '날짜 미정'} · ${total}곡</span>
        </div>
        <div class="week-actions">
          ${total ? `<button type="button" class="print-btn" data-print-act="week" aria-label="${esc(w.name)} 콘티 전체를 인쇄하거나 PDF로 저장">${PRINT_SVG}<span>콘티 전체 출력</span></button>` : ''}
          <button type="button" class="mini-btn" data-edit-week="${esc(w.id)}">주차 수정</button>
          <button type="button" class="mini-btn danger" data-del-week="${esc(w.id)}">삭제</button>
        </div>
      </div>
      <p class="week-note"><span class="week-note-k">예배 / 합주 메모</span>${w.memo ? esc(w.memo) : '아직 메모가 없어요 — 주차 수정에서 적어 두세요.'}</p>
      <div class="progress-top"><span class="progress-label">연습 진행률</span><span class="progress-num" id="progressNum">${total ? `${done} / ${total} · ${pct}%` : '0 / 0 · 곡 없음'}</span></div>
      <div class="progress-track" id="progressTrack" role="progressbar" aria-label="${total ? `연습 완료 ${done}곡 / ${total}곡` : '아직 곡이 없는 주차'}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><div class="progress-fill" id="progressFill" style="width:${pct}%"></div></div>
      ${total === 0 ? `<div class="week-empty">
          <p class="week-empty-title">아직 이 주차 콘티가 비어 있어요</p>
          <p class="week-empty-desc">곡 라이브러리에서 곡을 골라 이 주차에 담아 보세요. 담은 순서대로 연주 순서가 돼요.</p>
          <button type="button" class="btn-ghost" data-open-picker="${esc(w.id)}">＋ 곡 담기</button>
        </div>` : ''}
    </section>
    ${total ? `<div class="list-tools">
        <button type="button" class="btn-ghost" data-open-picker="${esc(w.id)}">＋ 곡 담기 · 빼기</button>
        <span class="list-tools-note">↑ ↓ 로 순서를 바꾸고, 오른쪽 동그라미로 연습 완료를 체크해요.</span>
      </div>
      <div class="song-list">${songs.map((s, i) => weekRowHTML(s, w.id, i, total)).join('')}</div>` : ''}
    <section class="card week-note-card" aria-labelledby="t-week-note">
      <div class="card-head"><h3 class="card-title" id="t-week-note">주차 메모</h3><span class="pill">이 주차에 자동 저장</span></div>
      <label class="sr-only" for="weekNote">${esc(w.name)} 메모</label>
      <textarea id="weekNote" class="memo" rows="3" placeholder="예: 다음 주 후보곡, 카포 메모, 기도 제목">${esc(memo)}</textarea>
      <div class="memo-foot"><span>주차별로 따로 저장돼요.</span><span class="saved" id="weekSaved">저장됨 ✓</span></div>
    </section>`;
}
function refreshWeekProgress(){
  const w = selectedWeek(); if(!w) return;
  const songs = weekSongs(w);
  const done = songs.filter(s => isDone(w.id, s.id)).length;
  const total = songs.length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const num = $('#progressNum'), fill = $('#progressFill'), track = $('#progressTrack');
  if(num) num.textContent = total ? `${done} / ${total} · ${pct}%` : '0 / 0 · 곡 없음';
  if(fill) fill.style.width = pct + '%';
  if(track){
    track.setAttribute('aria-valuenow', String(done));
    track.setAttribute('aria-valuemax', String(total));
    track.setAttribute('aria-label', total ? `연습 완료 ${done}곡 / ${total}곡` : '아직 곡이 없는 주차');
  }
  $$('.week-chip').forEach(chip => {
    const cw = getWeek(chip.dataset.weekChip); if(!cw) return;
    const cs = weekSongs(cw);
    const cd = cs.filter(s => isDone(cw.id, s.id)).length;
    const txt = (cw.date ? fmtDateKR(cw.date) + ' · ' : '') + (cs.length ? `${cd}/${cs.length}` : '0곡');
    const meta = chip.querySelector('.wc-meta');
    if(meta) meta.textContent = txt;
    chip.setAttribute('aria-label', `${cw.name} ${txt}`);
  });
}
function saveWeekNote(){
  const ta = $('#weekNote'); const w = selectedWeek(); if(!ta || !w) return;
  state.weekNotes[w.id] = ta.value;
  saveState();
  const el = $('#weekSaved');
  if(el){ el.classList.add('show'); clearTimeout(weekSavedTimer); weekSavedTimer = setTimeout(() => el.classList.remove('show'), 1500); }
}
function flushWeekNote(){
  if(weekNoteTimer){ clearTimeout(weekNoteTimer); weekNoteTimer = null; saveWeekNote(); }
}
function attachWeekHandlers(){
  const ta = $('#weekNote'); if(!ta) return;
  ta.addEventListener('input', () => {
    clearTimeout(weekNoteTimer);
    weekNoteTimer = setTimeout(() => { weekNoteTimer = null; saveWeekNote(); }, 220);
  });
  ta.addEventListener('blur', flushWeekNote);
}
function selectWeek(id){
  if(!getWeek(id) || state.selectedWeek === id) return;
  flushWeekNote();
  state.selectedWeek = id;
  saveState();
  renderRoute(false);
}
function moveWeekSong(weekId, songId, dir){
  const w = getWeek(weekId); if(!w) return;
  const i = w.songIds.indexOf(songId), j = i + dir;
  if(i < 0 || j < 0 || j >= w.songIds.length) return;
  const tmp = w.songIds[i]; w.songIds[i] = w.songIds[j]; w.songIds[j] = tmp;
  saveState();
  renderRoute(true);
}
async function removeFromWeek(weekId, songId){
  const w = getWeek(weekId), s = getSong(songId); if(!w || !s) return;
  const ok = await confirmDialog({
    title: '주차에서 빼기',
    message: `‘${esc(s.title)}’을(를) ‘${esc(w.name)}’ 주차에서 뺄까요?<br>곡 라이브러리에는 그대로 남아 있어요.`,
    okLabel: '빼기', danger: true
  });
  if(!ok) return;
  w.songIds = w.songIds.filter(id => id !== songId);
  saveState();
  showToast('주차에서 뺐어요 · 곡 라이브러리에는 그대로 있어요');
  renderRoute(true);
}
async function deleteWeek(weekId){
  const w = getWeek(weekId); if(!w) return;
  const ok = await confirmDialog({
    title: '주차 삭제',
    message: `‘${esc(w.name)}’ 주차를 삭제할까요?<br>이 주차의 연습 완료 체크와 메모도 함께 지워져요. (곡 라이브러리의 곡과 악보 사진은 그대로 남아요)`,
    okLabel: '삭제', danger: true
  });
  if(!ok) return;
  state.weeks = state.weeks.filter(x => x.id !== weekId);
  Object.keys(state.done).forEach(k => { if(k.indexOf(weekId + ':') === 0) delete state.done[k]; });
  delete state.weekNotes[weekId];
  if(state.selectedWeek === weekId){
    const rest = sortedWeeks();
    state.selectedWeek = rest[0] ? rest[0].id : null;
  }
  saveState();
  showToast('주차를 삭제했어요');
  renderRoute(false);
}

/* ============================================================================
   곡 라이브러리 탭
   ============================================================================ */
function libraryCardHTML(s){
  const capo = getCapo(s);
  const hasSheet = SHEETS.has(s.id);
  const search = [s.title, s.artist, s.chords.join(' '), s.key].join(' ').toLowerCase();
  return `<article class="lib-card ${hasSheet ? 'has-sheet' : ''}" data-song-card="${esc(s.id)}" data-search="${esc(search)}">
    <button type="button" class="lib-open" data-open-song="${esc(s.id)}" aria-label="${esc(s.title)} 상세 보기">
      <span class="lib-title">${esc(s.title)}</span>
      ${s.artist ? `<span class="lib-artist">${esc(s.artist)}</span>` : ''}
      <span class="lib-meta">
        <span class="badge badge-key">${esc(s.key)}키</span>
        <span class="meta-arrow" aria-hidden="true">→</span>
        <span class="badge">${esc(capoBadgeFor(s, capo))}</span>
        <span class="badge badge-bpm">${esc(s.time)}</span>
        ${s.bpm ? `<span class="badge badge-bpm">${s.bpm} BPM</span>` : ''}
        <span class="badge ${hasSheet ? 'badge-sheet' : 'badge-nosheet'}">${hasSheet ? '악보 있음' : '악보 없음'}</span>
      </span>
      <span class="lib-chords mono">${esc(s.chords.length ? s.chords.join(' · ') : '코드 없음')}</span>
    </button>
    <div class="lib-actions">
      <button type="button" class="mini-btn" data-edit-song="${esc(s.id)}">수정</button>
      <button type="button" class="mini-btn danger" data-del-song="${esc(s.id)}">삭제</button>
    </div>
  </article>`;
}
function backupNoteText(){
  const recs = Array.from(SHEETS.values());
  const totalBytes = recs.reduce((a, r) => a + (r.bytes || 0), 0);
  if(!recs.length) return '백업 JSON에는 곡·주차·체크·메모가 담겨요. 등록된 악보 사진은 아직 없어요.';
  return `백업 JSON에는 곡·주차·체크·메모가 담겨요. 악보 사진 ${recs.length}장(약 ${(totalBytes / 1048576).toFixed(1)} MB)은 기기(IndexedDB)에만 저장되어 백업에는 포함되지 않아요.`;
}
function viewSongs(){
  const songs = state.songs;
  return `<section class="page-head">
      <div>
        <h2 class="list-title">곡 라이브러리</h2>
        <p class="list-desc">곡 정보와 내 악보 사진을 저장하고 주차 콘티에 담아 보세요. (${songs.length}곡)</p>
      </div>
      <div class="head-actions"><button type="button" class="btn-primary" data-add-song>＋ 새 곡 추가</button></div>
    </section>
    <div class="lib-tools">
      <div class="search-box">${SEARCH_SVG}<input id="libSearch" type="search" placeholder="곡명 · 아티스트 · 코드 검색" value="${esc(libQuery)}" aria-label="곡 검색" autocomplete="off"></div>
      <div class="lib-tool-btns">
        <button type="button" class="btn-ghost sm" data-export>${DOWNLOAD_SVG}<span>백업 내보내기</span></button>
        <button type="button" class="btn-ghost sm" data-import>${UPLOAD_SVG}<span>백업 가져오기</span></button>
      </div>
    </div>
    <p class="backup-note" id="backupNote">${esc(backupNoteText())}</p>
    ${songs.length
      ? `<div class="lib-grid" id="libGrid">${songs.map(libraryCardHTML).join('')}</div>
         <p class="dict-empty" id="libNoResult" hidden>검색 결과가 없어요.</p>`
      : `<div class="card empty-card">
          ${NOTE_SVG}
          <p class="empty-title">아직 곡이 없어요</p>
          <p class="empty-desc">‘＋ 새 곡 추가’로 첫 곡을 만들거나, 샘플 곡으로 다시 시작해 보세요.</p>
          <div class="empty-actions"><button type="button" class="btn-primary" data-add-song>＋ 새 곡 추가</button><button type="button" class="btn-ghost" data-restore-samples>샘플 곡 다시 넣기</button></div>
        </div>`}`;
}
function applyLibraryFilter(){
  const q = libQuery.trim().toLowerCase();
  let shown = 0;
  $$('.lib-card').forEach(c => {
    const hit = !q || (c.dataset.search || '').indexOf(q) >= 0;
    c.hidden = !hit;
    if(hit) shown++;
  });
  const no = $('#libNoResult'); if(no) no.hidden = shown > 0;
}
function attachLibraryHandlers(){
  const input = $('#libSearch');
  if(input) input.addEventListener('input', () => { libQuery = input.value; applyLibraryFilter(); });
  applyLibraryFilter();
}
async function deleteSong(songId){
  const s = getSong(songId); if(!s) return;
  const ok = await confirmDialog({
    title: '곡 삭제',
    message: `‘${esc(s.title)}’을(를) 곡 라이브러리에서 삭제할까요?<br>주차 콘티에서도 빠지고, 저장한 악보 사진과 메모도 지워져요.`,
    okLabel: '삭제', danger: true
  });
  if(!ok) return;
  state.songs = state.songs.filter(x => x.id !== songId);
  state.weeks.forEach(w => { w.songIds = w.songIds.filter(id => id !== songId); });
  Object.keys(state.done).forEach(k => { if(k.lastIndexOf(':' + songId) === k.length - songId.length - 1) delete state.done[k]; });
  delete state.memos[songId]; delete state.capoOverride[songId]; delete state.bpmOverride[songId];
  try{ await idbDelSheet(songId); }catch(e){}
  SHEETS.delete(songId);
  saveState();
  showToast('곡을 삭제했어요');
  if(route.view === 'song' && route.songId === songId){ location.hash = '#/songs'; }
  else renderRoute(route.view === 'song');
}
function restoreSamples(){
  let added = 0;
  DEFAULT_SONGS.forEach(s => { if(!getSong(s.id)){ state.songs.push(deepClone(s)); added++; } });
  if(!state.weeks.length){
    state.weeks = deepClone(DEFAULT_WEEKS);
    state.selectedWeek = state.weeks[0] ? state.weeks[0].id : null;
  }
  saveState();
  showToast(added ? `샘플 곡 ${added}개를 넣었어요` : '이미 샘플 곡이 모두 있어요');
  renderRoute(false);
}

/* ============================================================================
   곡 상세 (실전 연주)
   ============================================================================ */
function songContext(song){
  let week = curWeekId ? getWeek(curWeekId) : null;
  if(week && week.songIds.indexOf(song.id) < 0) week = null;
  if(!week) week = sortedWeeks().find(w => w.songIds.indexOf(song.id) >= 0) || null;
  const list = week ? weekSongs(week) : state.songs;
  const idx = Math.max(0, list.findIndex(s => s.id === song.id));
  return { week: week, list: list, idx: idx, songNo: idx + 1 };
}
function hardBandHTML(song){
  const items = hardFormsFor(song, curCapo);
  const formKey = formKeyOf(song, curCapo);
  const capoTxt = curCapo === 0 ? '카포 없음' : `카포 ${curCapo}`;
  if(!items.length){
    return `<section class="card hard-band is-clear" aria-live="polite" aria-label="어려운 코드 안내">
      <div class="hb-head"><span class="hb-title">어려운 코드</span><span class="hb-capo">${capoTxt} · ${esc(formKey)}폼 기준</span></div>
      <p class="hb-clear">✨ 이번 카포에선 어려운 코드가 없어요!</p>
    </section>`;
  }
  const chips = items.map(it => `<button type="button" class="hard-chip" data-hard-chord="${esc(it.orig)}" aria-label="${esc(it.form)} ${esc(it.kind)} 운지표 열기">
      ${it.sh ? fretboardSVG(it.form) : ''}
      <span class="hc-name">${esc(it.form)}</span>
      <span class="hc-kind">${esc(it.kind)}</span>
    </button>`).join('');
  return `<section class="card hard-band" aria-live="polite" aria-label="어려운 코드 안내">
    <div class="hb-head">
      <span class="hb-title"><span class="hb-warn" aria-hidden="true">⚠</span> 어려운 코드 (주의)</span>
      <span class="hb-capo">${capoTxt} · ${esc(formKey)}폼 기준 · ${items.length}개</span>
    </div>
    <div class="hard-row">${chips}</div>
    <p class="hb-hint">코드를 누르면 자세한 운지표가 열려요 · 카포를 바꾸면 목록도 함께 바뀌어요.</p>
  </section>`;
}
function guideCardHTML(song){
  const grid = strumGridHTML(song.time, song.strum);
  const strumBlock = grid
    ? `${grid}${strumLegendHTML(song.strum)}`
    : `<p class="guide-empty">스트로크 패턴이 없어요. 곡 수정에서 패턴을 추가해 보세요.</p>`;
  return `<section class="card card-guide" aria-labelledby="t-guide">
      <div class="card-head"><h2 class="card-title" id="t-guide">스트로크 · 송폼 · 합주</h2><span class="pill">${esc(song.time)}${song.bpm ? ' · ' + song.bpm + ' BPM' : ' · BPM 미표기'}</span></div>
      <div class="guide-cols">
        <div class="guide-strum">
          <div class="guide-k">스트로크 박자표</div>
          ${strumBlock}
          ${song.stroke ? `<p class="guide-stroke">${rich(song.stroke)}</p>` : ''}
        </div>
        <div class="guide-rows">
          <div class="guide-row"><span class="guide-k">송폼</span><span class="guide-v">${song.sections ? esc(song.sections) : '송폼 표기 없음 · 악보의 절·후렴 순서를 따라가세요'}</span></div>
          <div class="guide-row"><span class="guide-k">합주 팁</span><span class="guide-v">${song.tip ? rich(song.tip) : '적어 둔 팁이 없어요'}</span></div>
        </div>
      </div>
    </section>`;
}
function capoSumHTML(song){
  const fk = formKeyOf(song, curCapo);
  let html = curCapo === 0
    ? `카포 없음 · <b>${esc(fk)}폼</b>으로 잡고 실제 소리는 <b>${esc(song.key)}키</b>`
    : `카포 <b>${curCapo}프렛</b> · <b>${esc(fk)}폼</b>으로 잡고 실제 소리는 <b>${esc(song.key)}키</b>`;
  if(curCapo === song.capo) html += ' <span class="same">✓ 악보와 같은 카포</span>';
  else html += ` <span class="diff">· 기본 카포(${song.capo > 0 ? '카포 ' + song.capo : '카포 없음'})와 달라요</span>`;
  return html;
}
function chipsHTML(song){
  const nm = namesForKey(song.key, curCapo);
  return uniqueChords(song).map(ch => {
    const form = transposeChord(ch, curCapo, nm);
    return `<button type="button" class="chip" data-chord="${esc(ch)}" aria-label="${esc(ch)} → ${esc(form)} 운지표 보기">${form !== ch ? `<span class="chip-sound">${esc(ch)} →</span>` : ''}<span class="chip-form">${esc(form)}</span></button>`;
  }).join('');
}
function metroHintText(song, bpm){
  if(song.bpm){
    const changed = bpm !== song.bpm;
    return `악보 BPM ${song.bpm}${changed ? ` · 지금 ${bpm} BPM으로 조절됨` : ''}. 시각 박자와 함께 기기에서 클릭음을 재생해요.`;
  }
  return `악보에 BPM 표기 없음 · 기본 ${bpm} BPM부터 맞춰 보세요.`;
}
function viewSong(song){
  const ctx = songContext(song);
  const week = ctx.week, list = ctx.list, idx = ctx.idx, songNo = ctx.songNo;
  const inWeek = !!(route.weekId && week && week.id === route.weekId);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx < list.length - 1 ? list[idx + 1] : null;
  const done = week ? isDone(week.id, song.id) : false;
  const sheet = SHEETS.get(song.id) || null;
  const memo = state.memos[song.id] || '';
  curBpm = getBpm(song);
  const beatsN = parseInt(song.time, 10) || 4;
  const beatDots = Array.from({ length: beatsN }, (_, i) => `<span class="beat ${i === 0 ? 'first' : ''}" data-beat="${i}">${i + 1}</span>`).join('');
  const capoBtns = [0, 1, 2, 3, 4, 5, 6, 7].map(n => `<button type="button" data-capo="${n}" aria-pressed="${n === curCapo}">${n}</button>`).join('');
  const kicker = inWeek ? `${week.name} 콘티` : '곡 라이브러리';
  return `<div class="detail-top">
      <button type="button" class="back-btn" data-back="${inWeek ? 'weeks' : 'songs'}">${ARROW_LEFT_SVG}<span>${inWeek ? '주차 콘티로' : '곡 라이브러리로'}</span></button>
      <div class="detail-tools">
        <span class="crumb">${pad2(songNo)} / ${pad2(list.length)}</span>
        <button type="button" class="mini-btn" data-edit-song="${esc(song.id)}">수정</button>
        <button type="button" class="print-btn" data-print-act="song" aria-label="이 곡 악보를 인쇄하거나 PDF로 저장">${PRINT_SVG}<span>이 곡 악보 출력</span></button>
      </div>
    </div>
    <header class="hero">
      <div class="hero-no">${esc(kicker)} · ${pad2(songNo)}</div>
      <h2 class="hero-title">${esc(song.title)}</h2>
      ${song.artist ? `<div class="hero-artist">${esc(song.artist)}</div>` : ''}
      <div class="hero-chips">
        <span class="pill">원곡 ${esc(song.key)}키</span>
        <span class="pill" id="heroCapo">${esc(capoBadgeFor(song, curCapo))}</span>
        <span class="pill pill-mono">${esc(song.time)}</span>
        ${song.bpm ? `<span class="pill pill-mono">${song.bpm} BPM</span>` : ''}
      </div>
    </header>
    <div id="hardBand">${hardBandHTML(song)}</div>
    ${guideCardHTML(song)}
    <div class="detail-grid">
      <section class="card card-capo" aria-labelledby="t-capo">
        <div class="card-head"><h2 class="card-title" id="t-capo">카포 변환기</h2><span class="pill">악보 기준 · ${song.capo > 0 ? '카포 ' + song.capo : '카포 없음'} ${esc(formKeyOf(song, song.capo))}폼</span></div>
        <div class="capo-seg" role="group" aria-label="카포 프렛 선택 0부터 7까지">${capoBtns}</div>
        <p class="capo-sum" id="capoSum">${capoSumHTML(song)}</p>
        <div class="chips" id="chips" role="group" aria-label="원곡 → 변환 코드 매핑 — 누르면 운지표가 열려요">${chipsHTML(song)}</div>
        <p class="chips-hint">실제 소리 → 잡는 코드 순서로 표시돼요 · 코드를 누르면 자세한 운지표가 열려요.</p>
      </section>

      <section class="card card-sheet" aria-labelledby="t-sheet">
        <div class="card-head"><h2 class="card-title" id="t-sheet">내 악보 사진</h2>${sheet ? '<span class="pill">탭해서 크게 보기</span>' : '<span class="pill">사진 없음</span>'}</div>
        ${sheet ? `<button type="button" class="sheet-wrap" data-zoom="1" aria-label="${esc(song.title)} 악보 크게 보기">
            <img src="${sheet.data}" alt="${esc(song.title)} 악보 사진" draggable="false">
            <span class="sheet-tap">${ZOOM_SVG} 크게 보기</span>
          </button>
          <div class="sheet-btns">
            <button type="button" class="btn-ghost sm" data-sheet-add>사진 바꾸기</button>
            <button type="button" class="btn-ghost sm danger" data-sheet-del>사진 삭제</button>
          </div>
          <p class="sheet-hint">악보를 누르면 전체 화면으로 열려요 · 핀치 또는 −／＋ 버튼으로 확대·축소, 끌어서 이동.</p>`
        : `<div class="sheet-empty">
            <div class="sheet-empty-ico">${CAMERA_SVG}</div>
            <p class="sheet-empty-title">내 악보 사진을 추가하세요</p>
            <p class="sheet-empty-desc">악보를 촬영하거나 앨범에서 고르면 최대 1600px로 압축해 이 기기에만 저장해요.</p>
            <button type="button" class="btn-primary" data-sheet-add>＋ 악보 사진 추가</button>
          </div>`}
        <p class="copyright-note">내 기기에만 저장되는 개인 악보입니다.</p>
      </section>

      <section class="card card-info" aria-labelledby="t-info">
        <div class="card-head"><h2 class="card-title" id="t-info">곡 정보</h2><span class="pill pill-mono">${esc(song.time)}${song.bpm ? ' · ' + song.bpm + ' BPM' : ' · BPM 미표기'}</span></div>
        <div class="info-list">
          <div class="info-item"><span class="info-k">원곡 키</span><span class="info-v"><span class="mono">${esc(song.key)}키</span> · 기본 카포 ${song.capo > 0 ? song.capo + '프렛' : '없음'} (${esc(formKeyOf(song, song.capo))}폼)</span></div>
          <div class="info-item"><span class="info-k">박자 · 빠르기</span><span class="info-v"><span class="mono">${esc(song.time)}</span> · <span class="mono">${song.bpm ? song.bpm + ' BPM' : 'BPM 미표기'}</span></span></div>
          <div class="info-item"><span class="info-k">코드 진행</span><span class="info-v mono">${esc(song.chords.join(' · '))}</span></div>
          ${song.artist ? `<div class="info-item"><span class="info-k">아티스트</span><span class="info-v">${esc(song.artist)}</span></div>` : ''}
        </div>
      </section>

      <section class="card card-metro" aria-labelledby="t-metro">
        <div class="card-head"><h2 class="card-title" id="t-metro">메트로놈</h2><span class="pill pill-mono">${esc(song.time)}${song.bpm ? ' · ' + song.bpm + ' BPM' : ''}</span></div>
        <div class="metro-row">
          <button type="button" class="btn-metro" id="metroBtn" aria-pressed="false">${PLAY_SVG}<span>메트로놈 시작</span></button>
          <div class="bpm-box" role="group" aria-label="BPM 조절">
            <button type="button" class="bpm-step" data-bpm-delta="-1" aria-label="BPM 1 낮추기">−</button>
            <div class="bpm-num"><span id="bpmVal">${curBpm}</span><small>BPM</small></div>
            <button type="button" class="bpm-step" data-bpm-delta="1" aria-label="BPM 1 높이기">+</button>
          </div>
        </div>
        <div class="beats" id="beats" aria-hidden="true">${beatDots}</div>
        <p class="metro-hint" id="metroHint">${metroHintText(song, curBpm)}</p>
      </section>

      <section class="card card-memo" aria-labelledby="t-memo">
        <div class="card-head"><h2 class="card-title" id="t-memo">나만의 메모</h2><span class="pill">이 기기에 자동 저장</span></div>
        <label class="sr-only" for="memo">${esc(song.title)} 연습 메모</label>
        <textarea id="memo" class="memo" rows="3" placeholder="예: 후렴에서 힘 빼기 · 2절 전 카포 확인">${esc(memo)}</textarea>
        <div class="memo-foot"><span>카포·메모·연습 완료 체크는 곡과 주차별로 저장돼요.</span><span class="saved" id="saved">저장됨 ✓</span></div>
      </section>

      <section class="card card-done">
        ${week
          ? `<button type="button" class="btn-done" id="doneBtn" data-done="${esc(song.id)}" data-week="${esc(week.id)}" aria-pressed="${done}">${CHECK_SVG}<span>${done ? `연습 완료됨 (${esc(week.name)}) · 다시 탭하면 해제` : `연습 완료로 표시 · ${esc(week.name)}`}</span></button>`
          : `<p class="done-hint">이 곡을 주차에 담으면 주차별 연습 완료를 기록할 수 있어요.</p>`}
      </section>
    </div>
    <nav class="song-nav" aria-label="이전 곡 다음 곡">
      ${prev ? `<button type="button" class="nav-btn prev" data-nav="${esc(prev.id)}"><small>← 이전 곡</small><strong>${pad2(idx)}. ${esc(prev.title)}</strong></button>` : '<span class="nav-spacer" aria-hidden="true"></span>'}
      ${next ? `<button type="button" class="nav-btn next" data-nav="${esc(next.id)}"><small>다음 곡 →</small><strong>${pad2(idx + 2)}. ${esc(next.title)}</strong></button>` : '<span class="nav-spacer" aria-hidden="true"></span>'}
    </nav>`;
}
function saveMemo(songId, val){
  state.memos[songId] = val;
  saveState();
  const el = $('#saved');
  if(el){ el.classList.add('show'); clearTimeout(savedTimer); savedTimer = setTimeout(() => el.classList.remove('show'), 1500); }
}
function flushSongMemo(){
  if(memoTimer && curSong){
    clearTimeout(memoTimer); memoTimer = null;
    const ta = $('#memo'); if(ta) saveMemo(curSong.id, ta.value);
  }
}
function attachSongHandlers(song){
  const ta = $('#memo');
  if(!ta) return;
  ta.addEventListener('input', () => {
    clearTimeout(memoTimer);
    memoTimer = setTimeout(() => { memoTimer = null; saveMemo(song.id, ta.value); }, 220);
  });
  ta.addEventListener('blur', () => {
    if(memoTimer){ clearTimeout(memoTimer); memoTimer = null; }
    saveMemo(song.id, ta.value);
  });
}
function setCapo(n){
  if(!curSong || !(n >= 0 && n <= 7)) return;
  curCapo = n;
  state.capoOverride[curSong.id] = n;
  saveState();
  $$('.capo-seg button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.capo) === n)));
  const sum = $('#capoSum'); if(sum) sum.innerHTML = capoSumHTML(curSong);
  const chips = $('#chips'); if(chips) chips.innerHTML = chipsHTML(curSong);
  const hb = $('#hardBand'); if(hb) hb.innerHTML = hardBandHTML(curSong);
  const hc = $('#heroCapo'); if(hc) hc.textContent = capoBadgeFor(curSong, n);
  refreshPrint();
}
function toggleDone(songId, weekId){
  if(!weekId) return;
  const k = doneKey(weekId, songId);
  const nv = !state.done[k];
  if(nv) state.done[k] = true; else delete state.done[k];
  saveState();
  const song = getSong(songId);
  if(route.view === 'weeks'){
    const row = document.querySelector(`.song-row[data-row="${(window.CSS && CSS.escape) ? CSS.escape(songId) : songId}"]`);
    if(row){
      row.classList.toggle('is-done', nv);
      const b = row.querySelector('.check');
      if(b){
        b.setAttribute('aria-pressed', String(nv));
        b.setAttribute('aria-label', `${song ? song.title : ''} 연습 완료 ${nv ? '해제' : '체크'}`);
      }
    }
    refreshWeekProgress();
  } else if(route.view === 'song' && curSong && curSong.id === songId){
    const b = $('#doneBtn');
    if(b){
      b.setAttribute('aria-pressed', String(nv));
      const sp = b.querySelector('span');
      const w = getWeek(weekId);
      if(sp) sp.textContent = nv ? `연습 완료됨 (${w ? w.name : ''}) · 다시 탭하면 해제` : `연습 완료로 표시 · ${w ? w.name : ''}`;
    }
  }
}
function adjustBpm(delta){
  if(!curSong) return;
  const b = Math.max(40, Math.min(220, curBpm + delta));
  if(b === curBpm) return;
  curBpm = b;
  state.bpmOverride[curSong.id] = b;
  saveState();
  const val = $('#bpmVal'); if(val) val.textContent = String(b);
  const hint = $('#metroHint');
  if(hint && !hint.classList.contains('warn')) hint.textContent = metroHintText(curSong, b);
  metro.bpm = b;
}
function goSong(id){
  if(route.weekId) location.hash = '#/week/' + encodeURIComponent(route.weekId) + '/song/' + encodeURIComponent(id);
  else location.hash = '#/song/' + encodeURIComponent(id);
}

/* ============================================================================
   코드 사전 탭
   ============================================================================ */
function viewChords(){
  return `<section class="dict-head">
      <h2 class="list-title">코드 사전</h2>
      <p class="list-desc">기타에서 자주 쓰는 코드 ${CHORD_DICT.length}개 · 검색하거나 분류를 골라 운지표를 확인하세요.</p>
    </section>
    <div class="dict-controls">
      <div class="search-box">${SEARCH_SVG}<input id="dictSearch" type="search" placeholder="코드 이름 검색 (예: Am7, G/B)" value="${esc(dictQuery)}" aria-label="코드 검색" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
      <div class="filter-strip" role="group" aria-label="코드 분류">${DICT_CATS.map(([v, l]) => `<button type="button" class="filter-btn" data-filter="${v}" aria-pressed="${dictFilter === v}">${l}</button>`).join('')}</div>
      <div class="dict-count" id="dictCount"></div>
    </div>
    <div class="dict-grid" id="dictGrid"></div>`;
}
function renderDictGrid(){
  const grid = $('#dictGrid'), count = $('#dictCount');
  if(!grid) return;
  const q = dictQuery.trim().toLowerCase().replace(/\s+/g, '');
  const items = CHORD_DICT.filter(it => {
    if(dictFilter !== 'all' && it.cat !== dictFilter) return false;
    if(!q) return true;
    const hay = (it.name + ' ' + (CAT_LABEL[it.cat] || '')).toLowerCase();
    return hay.indexOf(q) >= 0;
  });
  if(count) count.textContent = `전체 ${CHORD_DICT.length}개 중 ${items.length}개`;
  if(!items.length){
    grid.innerHTML = '<p class="dict-empty">검색 결과가 없어요.<br>예: Am7, G/B, Cadd9, 슬래시</p>';
    return;
  }
  grid.innerHTML = items.map(it => {
    const sh = shapeFor(it.name);
    return `<article class="chord-card">
      <div class="cc-name">${esc(it.name)}</div>
      ${sh ? fretboardSVG(it.name) : ''}
      <div class="cc-fret">${sh ? fretText(sh) : ''}</div>
      <div class="cc-cat">${CAT_LABEL[it.cat] || ''}${sh && baseOf(sh) > 1 ? ` · ${baseOf(sh)}프렛부터` : ''}</div>
    </article>`;
  }).join('');
}
function attachDictHandlers(){
  const input = $('#dictSearch');
  if(input) input.addEventListener('input', () => { dictQuery = input.value; renderDictGrid(); });
  renderDictGrid();
}
function setDictFilter(f){
  dictFilter = f;
  $$('.filter-btn').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === dictFilter)));
  renderDictGrid();
}

/* ============================================================================
   모달 (공용)
   ============================================================================ */
let modalOnClose = null;
function openModal(opt){
  const wrap = $('#modal');
  wrap.dataset.size = opt.size || 'md';
  $('#modalTitle').textContent = opt.title || '';
  $('#modalBody').innerHTML = opt.body || '';
  const foot = $('#modalFoot');
  foot.innerHTML = opt.foot || '';
  foot.hidden = !opt.foot;
  wrap.hidden = false;
  document.documentElement.classList.add('no-scroll');
  modalOnClose = opt.onClose || null;
  if(opt.onMount) opt.onMount($('#modalBody'), foot);
}
function closeModal(){
  const wrap = $('#modal');
  if(!wrap || wrap.hidden) return;
  wrap.hidden = true;
  document.documentElement.classList.remove('no-scroll');
  const oc = modalOnClose;
  modalOnClose = null;
  if(oc) oc();
}
function confirmDialog(opt){
  return new Promise(resolve => {
    let answered = false;
    openModal({
      title: opt.title || '확인',
      size: 'sm',
      body: `<p class="confirm-msg">${opt.message || ''}</p>`,
      foot: `<button type="button" class="btn-ghost" data-confirm-no>취소</button><button type="button" class="${opt.danger ? 'btn-danger' : 'btn-primary'}" data-confirm-yes>${esc(opt.okLabel || '확인')}</button>`,
      onMount(body, foot){
        foot.querySelector('[data-confirm-no]').onclick = () => { answered = true; resolve(false); closeModal(); };
        foot.querySelector('[data-confirm-yes]').onclick = () => { answered = true; resolve(true); closeModal(); };
      },
      onClose(){ if(!answered) resolve(false); }
    });
  });
}

/* ---------- 주차 추가/수정 모달 ---------- */
function openWeekModal(weekId){
  const w = weekId ? getWeek(weekId) : null;
  const s = w || { date: todayISO(), name: '', memo: '' };
  openModal({
    title: w ? '주차 수정' : '새 주차 만들기',
    size: 'md',
    body: `<form id="weekForm" novalidate>
      <div class="form-grid">
        <label class="field field-full"><span class="field-k">날짜</span><input id="wf-date" type="date" value="${esc(s.date)}"></label>
        <label class="field field-full"><span class="field-k">주차 이름</span><input id="wf-name" type="text" maxlength="50" placeholder="예: 12/27 주일 · 1월 1주차" value="${esc(s.name)}" autocomplete="off"></label>
      </div>
      <label class="field"><span class="field-k">예배 / 합주 메모</span><textarea id="wf-memo" rows="3" placeholder="예: 카포 3 유지 · 후렴 강하게 · 기도 제목">${esc(s.memo)}</textarea></label>
      <p class="field-err" id="wf-err" role="alert" hidden></p>
    </form>`,
    foot: `<button type="button" class="btn-ghost" data-modal-close>취소</button><button type="button" class="btn-primary" id="wf-save">${w ? '저장' : '주차 만들기'}</button>`,
    onMount(body, foot){
      const dateEl = body.querySelector('#wf-date');
      const nameEl = body.querySelector('#wf-name');
      const memoEl = body.querySelector('#wf-memo');
      const errEl = body.querySelector('#wf-err');
      if(!w) setTimeout(() => nameEl.focus(), 30);
      const save = () => {
        errEl.hidden = true;
        const date = dateEl.value || '';
        let name = nameEl.value.trim();
        if(!name && date) name = fmtDateKR(date);
        if(!name){ errEl.textContent = '날짜나 주차 이름을 하나 이상 넣어 주세요.'; errEl.hidden = false; nameEl.focus(); return; }
        if(w){
          w.date = date; w.name = name; w.memo = memoEl.value.trim();
        } else {
          const nw = { id: uid('week'), date: date, name: name, memo: memoEl.value.trim(), songIds: [] };
          state.weeks.push(nw);
          state.selectedWeek = nw.id;
        }
        saveState();
        closeModal();
        showToast(w ? '주차를 수정했어요' : '새 주차를 만들었어요. 곡을 담아 보세요');
        if(location.hash !== '#/weeks'){ location.hash = '#/weeks'; }
        else renderRoute(false);
      };
      foot.querySelector('#wf-save').onclick = save;
      body.querySelector('#weekForm').addEventListener('submit', (e) => { e.preventDefault(); save(); });
    }
  });
}

/* ---------- 곡 담기(피커) 모달 ---------- */
function pickerListHTML(){
  if(!state.songs.length) return '<p class="dict-empty">곡 라이브러리가 비어 있어요. 먼저 곡을 추가해 주세요.</p>';
  return state.songs.map(s => {
    const ord = pickerDraft.indexOf(s.id);
    return `<button type="button" class="picker-item" data-pick="${esc(s.id)}" aria-pressed="${ord >= 0}">
      <span class="pi-mark">${ord >= 0 ? ord + 1 : '＋'}</span>
      <span class="pi-text"><span class="pi-title">${esc(s.title)}</span><span class="pi-meta">${esc(s.key)}키 · ${esc(capoBadgeFor(s, getCapo(s)))} · ${esc(s.time)}${s.bpm ? ' · ' + s.bpm + ' BPM' : ''}</span></span>
    </button>`;
  }).join('');
}
function openPicker(weekId){
  const w = getWeek(weekId); if(!w) return;
  pickerWeekId = weekId;
  pickerDraft = w.songIds.filter(id => getSong(id));
  openModal({
    title: `${w.name} · 곡 담기`,
    size: 'md',
    body: `<p class="picker-sub">곡 라이브러리에서 누르는 순서대로 담겨요. 이미 담긴 곡은 번호가 표시돼요.</p><div id="pickerList" class="picker-list">${pickerListHTML()}</div>`,
    foot: `<span class="picker-count" id="pickerCount"><b>${pickerDraft.length}</b>곡 담김</span><button type="button" class="btn-ghost" data-modal-close>취소</button><button type="button" class="btn-primary" id="pickerSave">이 주차에 담기</button>`,
    onMount(body, foot){
      const listEl = body.querySelector('#pickerList');
      const countEl = foot.querySelector('#pickerCount');
      listEl.addEventListener('click', (e) => {
        const item = e.target.closest('[data-pick]'); if(!item) return;
        const id = item.dataset.pick;
        const i = pickerDraft.indexOf(id);
        if(i >= 0) pickerDraft.splice(i, 1); else pickerDraft.push(id);
        listEl.innerHTML = pickerListHTML();
        listEl.scrollTop = listEl.scrollTop;
        countEl.innerHTML = `<b>${pickerDraft.length}</b>곡 담김`;
      });
      foot.querySelector('#pickerSave').onclick = () => {
        const tw = getWeek(pickerWeekId);
        if(tw){
          tw.songIds = pickerDraft.slice();
          saveState();
          showToast(tw.songIds.length ? `${tw.name}에 ${tw.songIds.length}곡을 담았어요` : `${tw.name}의 곡을 모두 뺐어요`);
        }
        closeModal();
        renderRoute(false);
      };
    },
    onClose(){ pickerWeekId = null; }
  });
}

/* ---------- 곡 추가/수정 모달 ---------- */
function songModalHTML(s){
  const strumText = s.strum && s.strum.length ? strumToText(s.strum) : '';
  return `<form id="songForm" novalidate>
    <div class="form-grid">
      <label class="field field-full"><span class="field-k">곡명 <b aria-hidden="true">*</b></span>
        <input id="sf-title" type="text" maxlength="80" placeholder="예: Amazing Grace" value="${esc(s.title)}" autocomplete="off"></label>
      <label class="field field-full"><span class="field-k">아티스트 / 메모</span>
        <input id="sf-artist" type="text" maxlength="120" placeholder="예: Traditional · Public Domain" value="${esc(s.artist)}" autocomplete="off"></label>
      <label class="field"><span class="field-k">원곡 키</span>
        <select id="sf-key">${KEY_OPTIONS.map(k => `<option value="${k}" ${k === s.key ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="field"><span class="field-k">기본 카포</span>
        <select id="sf-capo">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === s.capo ? 'selected' : ''}>${n === 0 ? '0 (카포 없음)' : n + '프렛'}</option>`).join('')}</select></label>
      <label class="field"><span class="field-k">박자</span>
        <select id="sf-time">${TIME_OPTIONS.map(t => `<option value="${t}" ${t === s.time ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="field"><span class="field-k">BPM</span>
        <input id="sf-bpm" type="number" inputmode="numeric" min="40" max="220" step="1" placeholder="예: 92" value="${s.bpm ? s.bpm : ''}"></label>
    </div>
    <label class="field"><span class="field-k">코드 목록</span>
      <input id="sf-chords" type="text" placeholder="공백이나 쉼표로 구분 (예: G Em C D G/B)" value="${esc(s.chords.join(' '))}" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <span class="field-hint">공백·쉼표로 구분해요. 슬래시 코드(G/B)와 7th·m7도 인식해요.</span></label>
    <div class="chord-preview" id="sf-chordPreview" aria-live="polite"></div>
    <div class="field">
      <span class="field-k">스트로크 패턴</span>
      <div class="strum-edit">
        <input id="sf-strum" type="text" placeholder="예: ↓ ↓ ↑ ↑ ↓ ↑ · 또는 프리셋 선택" value="${esc(strumText)}" autocomplete="off" spellcheck="false">
        <select id="sf-preset" aria-label="스트로크 프리셋"></select>
      </div>
      <span class="field-hint">↓ 다운 · ↑ 업 · ↓* 강세 · ✕ 뮤트 · · 쉼 · p i m a 아르페지오 손가락</span>
      <div class="strum-preview" id="sf-strumPreview" aria-live="polite"></div>
    </div>
    <label class="field"><span class="field-k">스트로크 메모 (선택)</span>
      <input id="sf-stroke" type="text" maxlength="120" placeholder="예: 8비트 칼립소 · 2·4박 강세" value="${esc(s.stroke)}" autocomplete="off"></label>
    <label class="field"><span class="field-k">송폼</span>
      <textarea id="sf-sections" rows="2" placeholder="예: 인트로 4 - 1절 8 - 후렴 8 - 2절 8 - 후렴 8">${esc(s.sections)}</textarea></label>
    <label class="field"><span class="field-k">합주 팁</span>
      <textarea id="sf-tip" rows="2" placeholder="예: 후렴에서 강세 주기 · 2절 전 카포 확인">${esc(s.tip)}</textarea></label>
    <div class="field">
      <span class="field-k">내 악보 사진</span>
      <div id="sf-sheetBox"></div>
      <input type="file" id="sf-file" accept="image/*" hidden>
      <p class="copyright-note">내 기기에만 저장되는 개인 악보입니다.</p>
    </div>
    <p class="field-err" id="sf-err" role="alert" hidden></p>
  </form>`;
}
function openSongModal(songId){
  const existing = songId ? getSong(songId) : null;
  const s = existing || { title: '', artist: '', key: 'G', capo: 0, time: '4/4', bpm: null, chords: [], strum: [], stroke: '', sections: '', tip: '' };
  pendingSheet = undefined;
  openModal({
    title: existing ? '곡 수정' : '새 곡 추가',
    size: 'lg',
    body: songModalHTML(s),
    foot: `<button type="button" class="btn-ghost" data-modal-close>취소</button><button type="button" class="btn-primary" id="sf-save">${existing ? '저장' : '곡 추가'}</button>`,
    onMount(body, foot){
      const $t = (id) => body.querySelector('#' + id);
      const titleEl = $t('sf-title'), chordInput = $t('sf-chords'), strumInput = $t('sf-strum');
      const timeSel = $t('sf-time'), presetSel = $t('sf-preset'), errEl = $t('sf-err');
      const splitChords = (str) => String(str || '').split(/[\s,]+/).map(t => t.trim()).filter(Boolean);

      const updateChordPreview = () => {
        const box = $t('sf-chordPreview');
        const toks = splitChords(chordInput.value);
        if(!toks.length){ box.innerHTML = '<span class="pv-empty">코드를 입력하면 여기에 미리 보여요.</span>'; return; }
        const seen = new Set();
        box.innerHTML = toks.map(t => {
          if(seen.has(t)) return '';
          seen.add(t);
          const ok = !!parseChord(t);
          return `<span class="pv-chip ${ok ? '' : 'is-bad'}">${esc(t)}${ok ? '' : ' ?'}</span>`;
        }).join('');
      };
      const fillPresets = () => {
        const list = STRUM_PRESETS[timeSel.value] || STRUM_PRESETS['4/4'];
        presetSel.innerHTML = '<option value="">프리셋 선택</option>' + list.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('');
      };
      const updateStrumPreview = () => {
        const box = $t('sf-strumPreview');
        const time = timeSel.value;
        const parsed = parseStrumString(strumInput.value);
        if(!parsed.tokens.length){ box.innerHTML = '<span class="pv-empty">패턴을 입력하거나 프리셋을 고르면 박자표가 그려져요.</span>'; return; }
        const cells = cellsPerBar(time);
        const fitted = fitStrumTokens(parsed.tokens, time);
        let note = '';
        if(parsed.tokens.length < cells) note = `${time}는 ${cells}칸 기준이라 남는 ${cells - parsed.tokens.length}칸은 쉼(·)으로 채워요.`;
        else if(parsed.tokens.length > cells) note = `${time}는 ${cells}칸 기준이라 뒤의 ${parsed.tokens.length - cells}개는 잘려요.`;
        if(parsed.bad) note += (note ? ' ' : '') + '일부 기호는 무시했어요.';
        box.innerHTML = strumGridHTML(time, fitted) + strumLegendHTML(fitted) + (note ? `<p class="pv-note">${esc(note)}</p>` : '');
      };
      const updateSheetBox = () => {
        const box = $t('sf-sheetBox');
        const current = pendingSheet === undefined ? (existing ? SHEETS.get(existing.id) : null) : pendingSheet;
        if(current && current.data){
          box.innerHTML = `<div class="sheet-edit is-on">
            <img class="sheet-thumb" src="${current.data}" alt="악보 사진 미리보기">
            <div class="sheet-edit-btns">
              <button type="button" class="btn-ghost sm" data-sf-pick>사진 바꾸기</button>
              <button type="button" class="btn-ghost sm danger" data-sf-clear>사진 삭제</button>
            </div>
            <p class="sheet-edit-meta">${current.w ? current.w + '×' + current.h + 'px' : ''}${current.bytes ? ' · 약 ' + Math.max(1, Math.round(current.bytes / 1024)) + ' KB' : ''}${pendingSheet && pendingSheet.data ? ' · 저장을 누르면 반영돼요' : ''}</p>
          </div>`;
        } else {
          box.innerHTML = `<div class="sheet-edit-empty">
            <p>등록된 악보 사진이 없어요.</p>
            <button type="button" class="btn-ghost sm" data-sf-pick>＋ 악보 사진 추가</button>
          </div>`;
        }
      };

      chordInput.addEventListener('input', updateChordPreview);
      strumInput.addEventListener('input', updateStrumPreview);
      timeSel.addEventListener('change', () => { fillPresets(); updateStrumPreview(); });
      presetSel.addEventListener('change', () => {
        const list = STRUM_PRESETS[timeSel.value] || STRUM_PRESETS['4/4'];
        const p = list[Number(presetSel.value)];
        if(!p) return;
        strumInput.value = strumToText(p.tokens);
        updateStrumPreview();
      });
      $t('sf-sheetBox').addEventListener('click', (e) => {
        if(e.target.closest('[data-sf-pick]')) $t('sf-file').click();
        else if(e.target.closest('[data-sf-clear]')){ pendingSheet = null; updateSheetBox(); }
      });
      $t('sf-file').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if(!file) return;
        try{
          const c = await compressImageFile(file);
          pendingSheet = c;
          updateSheetBox();
          showToast('악보 사진을 압축했어요 · 저장을 누르면 반영돼요');
        }catch(err){ showToast(err.message || '이미지를 불러올 수 없어요'); }
      });

      const save = async () => {
        const showErr = (msg) => { errEl.textContent = msg; errEl.hidden = false; };
        errEl.hidden = true;
        const title = titleEl.value.trim();
        if(!title){ showErr('곡명을 입력해 주세요.'); titleEl.focus(); return; }
        const toks = splitChords(chordInput.value);
        const bad = toks.filter(t => !parseChord(t));
        if(bad.length){ showErr('인식할 수 없는 코드가 있어요: ' + Array.from(new Set(bad)).join(', ') + ' (예: G, Em, C, D, G/B, Am7)'); chordInput.focus(); return; }
        const chords = Array.from(new Set(toks));
        if(!chords.length){ showErr('코드를 하나 이상 입력해 주세요.'); chordInput.focus(); return; }
        let bpm = null;
        const bpmRaw = $t('sf-bpm').value.trim();
        if(bpmRaw !== ''){
          const n = Number(bpmRaw);
          if(!Number.isFinite(n) || n < 40 || n > 220){ showErr('BPM은 40~220 사이 숫자로 넣어 주세요.'); $t('sf-bpm').focus(); return; }
          bpm = Math.round(n);
        }
        const time = timeSel.value;
        const strum = fitStrumTokens(parseStrumString(strumInput.value).tokens, time);
        const data = {
          title: title,
          artist: $t('sf-artist').value.trim(),
          key: $t('sf-key').value,
          capo: parseInt($t('sf-capo').value, 10) || 0,
          time: time, bpm: bpm, chords: chords, strum: strum,
          stroke: $t('sf-stroke').value.trim(),
          sections: $t('sf-sections').value.trim(),
          tip: $t('sf-tip').value.trim()
        };
        let songId;
        if(existing){
          Object.assign(existing, data);
          songId = existing.id;
        } else {
          songId = uid('song');
          state.songs.push(Object.assign({ id: songId }, data));
        }
        let sheetErr = false;
        if(pendingSheet === null){
          try{ await idbDelSheet(songId); }catch(e){ sheetErr = true; }
          SHEETS.delete(songId);
        } else if(pendingSheet && pendingSheet.data){
          const rec = { songId: songId, data: pendingSheet.data, w: pendingSheet.w, h: pendingSheet.h, bytes: pendingSheet.bytes, updatedAt: new Date().toISOString() };
          try{ await idbPutSheet(rec); SHEETS.set(songId, rec); }catch(e){ sheetErr = true; }
        }
        saveState();
        closeModal();
        if(sheetErr) showToast('곡은 저장했지만 악보 사진을 기기에 저장하지 못했어요.');
        else showToast(existing ? '곡을 저장했어요' : '새 곡을 추가했어요');
        renderRoute(route.view === 'song');
      };
      foot.querySelector('#sf-save').onclick = save;
      body.querySelector('#songForm').addEventListener('submit', (e) => { e.preventDefault(); save(); });

      fillPresets();
      updateChordPreview();
      updateStrumPreview();
      updateSheetBox();
      if(!existing) setTimeout(() => titleEl.focus(), 30);
    },
    onClose(){ pendingSheet = undefined; }
  });
}

/* ---------- 코드 운지표 모달 ---------- */
function openChordModal(orig){
  if(!curSong) return;
  const form = transposeChord(orig, curCapo, namesForKey(curSong.key, curCapo));
  const sh = shapeFor(form);
  const kinds = [];
  if(form.indexOf('/') >= 0) kinds.push('슬래시');
  if(sh && sh.b && sh.b.length) kinds.push('바레');
  if(sh && !(sh.b && sh.b.length) && baseOf(sh) > 1) kinds.push('하이 포지션');
  const body = sh ? `<div class="pop-body">
      ${fretboardSVG(form)}
      <div class="pop-meta">
        <div class="row"><span class="lbl">잡는 코드</span><span class="val">${esc(form)}</span></div>
        ${form !== orig ? `<div class="row"><span class="lbl">실제 소리</span><span class="val">${esc(orig)}</span></div>` : ''}
        ${kinds.length ? `<div class="row"><span class="lbl">구분</span><span class="val">${esc(kinds.join(' · '))}</span></div>` : ''}
        <div class="row"><span class="lbl">프렛</span><span class="val">${fretText(sh)}</span></div>
        <div class="row"><span class="lbl">손가락</span><span class="val">${fingerText(sh)}</span></div>
        <div class="row"><span class="lbl">시작</span><span class="val">${baseOf(sh) > 1 ? baseOf(sh) + '프렛' : '개방현 포함 · 1프렛'}</span></div>
      </div>
    </div>` : `<p class="pop-none">이 카포에서의 ${esc(form)} 운지표는 준비되어 있지 않아요. 다른 카포로 맞춰 보세요.</p>`;
  openModal({ title: `${form} 운지표`, size: 'sm', body: body });
}

/* ============================================================================
   상세 화면 — 악보 사진 추가/삭제 (이 기기 IndexedDB)
   ============================================================================ */
async function deleteSheet(){
  if(!curSong) return;
  const songId = curSong.id;
  const ok = await confirmDialog({
    title: '악보 사진 삭제',
    message: `‘${esc(curSong.title)}’의 악보 사진을 이 기기에서 삭제할까요?`,
    okLabel: '삭제', danger: true
  });
  if(!ok) return;
  try{ await idbDelSheet(songId); }catch(e){}
  SHEETS.delete(songId);
  showToast('악보 사진을 삭제했어요');
  renderRoute(true);
}

/* ============================================================================
   메트로놈
   ============================================================================ */
const metro = { on: false, ctx: null, timer: null, vTimers: [], beat: 0, nextT: 0, bpm: 76, beats: 4 };
function clickSound(ctx, accent, when){
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(accent ? 1318 : 880, when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(0.32, when + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(when); osc.stop(when + 0.09);
}
function pulseBeat(i){
  const dots = $$('#beats .beat');
  dots.forEach(d => d.classList.remove('on'));
  const d = dots[i];
  if(d){
    d.classList.add('on');
    const t = setTimeout(() => d.classList.remove('on'), 140);
    metro.vTimers.push(t);
  }
}
function stopMetro(){
  metro.on = false;
  if(metro.timer){ clearInterval(metro.timer); clearTimeout(metro.timer); metro.timer = null; }
  metro.vTimers.forEach(t => { clearTimeout(t); clearInterval(t); });
  metro.vTimers = [];
  $$('#beats .beat.on').forEach(d => d.classList.remove('on'));
  const btn = $('#metroBtn');
  if(btn){ btn.setAttribute('aria-pressed', 'false'); btn.innerHTML = `${PLAY_SVG}<span>메트로놈 시작</span>`; }
}
function startMetro(){
  if(!curSong) return;
  metro.beats = parseInt(curSong.time, 10) || 4;
  metro.bpm = curBpm;
  metro.beat = 0;
  const AC = window.AudioContext || window.webkitAudioContext;
  if(AC){
    try{
      if(!metro.ctx) metro.ctx = new AC();
      if(metro.ctx.state === 'suspended' && metro.ctx.resume) metro.ctx.resume();
    }catch(e){ metro.ctx = null; }
  } else metro.ctx = null;
  metro.on = true;
  const btn = $('#metroBtn');
  if(btn){ btn.setAttribute('aria-pressed', 'true'); btn.innerHTML = `${STOP_SVG}<span>메트로놈 정지</span>`; }
  const hint = $('#metroHint');
  if(hint){ hint.classList.remove('warn'); hint.textContent = metroHintText(curSong, curBpm); }
  if(metro.ctx){
    metro.nextT = metro.ctx.currentTime + 0.06;
    const tick = () => {
      if(!metro.on || !metro.ctx) return;
      while(metro.nextT < metro.ctx.currentTime + 0.12){
        const beat = metro.beat, when = metro.nextT;
        try{ clickSound(metro.ctx, beat === 0, when); }catch(e){}
        const delay = Math.max(0, (when - metro.ctx.currentTime) * 1000);
        metro.vTimers.push(setTimeout(() => pulseBeat(beat), delay));
        metro.nextT += 60 / metro.bpm;
        metro.beat = (metro.beat + 1) % metro.beats;
      }
    };
    tick();
    metro.timer = setInterval(tick, 25);
  } else {
    if(hint){ hint.textContent = '이 기기에서는 클릭음(AudioContext)을 지원하지 않아 시각 박자만 표시합니다.'; hint.classList.add('warn'); }
    const loop = () => {
      if(!metro.on) return;
      pulseBeat(metro.beat);
      metro.beat = (metro.beat + 1) % metro.beats;
      metro.timer = setTimeout(loop, 60000 / metro.bpm);
    };
    loop();
  }
}
function toggleMetro(){ if(metro.on) stopMetro(); else startMetro(); }

/* ============================================================================
   악보 확대 보기 (전체 화면 · 핀치/버튼 확대·축소 · 끌어서 이동)
   ============================================================================ */
const lb = { scale: 1, tx: 0, ty: 0, pointers: new Map(), pinch: null, lastTap: 0, moved: false, img: null, view: null };
function lbApply(){
  const img = lb.img;
  if(!img) return;
  img.style.transform = `translate(${lb.tx}px, ${lb.ty}px) scale(${lb.scale})`;
  const pct = $('#lbPct'); if(pct) pct.textContent = Math.round(lb.scale * 100) + '%';
  const out = $('#lbOut'); if(out) out.disabled = lb.scale <= 1;
  const inn = $('#lbIn'); if(inn) inn.disabled = lb.scale >= 4;
}
function lbClamp(){
  if(!lb.img || !lb.view) return;
  const vw = lb.view.clientWidth, vh = lb.view.clientHeight;
  const iw = lb.img.offsetWidth * lb.scale, ih = lb.img.offsetHeight * lb.scale;
  const mx = Math.max(0, (iw - vw) / 2), my = Math.max(0, (ih - vh) / 2);
  lb.tx = Math.max(-mx, Math.min(mx, lb.tx));
  lb.ty = Math.max(-my, Math.min(my, lb.ty));
  if(lb.scale <= 1){ lb.tx = 0; lb.ty = 0; }
}
function lbReset(){ lb.scale = 1; lb.tx = 0; lb.ty = 0; lb.pinch = null; lb.pointers.clear(); lbApply(); }
function lbZoom(factor){
  lb.scale = Math.max(1, Math.min(4, lb.scale * factor));
  if(lb.scale === 1){ lb.tx = 0; lb.ty = 0; }
  lbClamp(); lbApply();
}
function openLightbox(song){
  const sh = SHEETS.get(song.id); if(!sh) return;
  const box = $('#lightbox'), img = $('#lbImg'), view = $('#lbView'), title = $('#lbTitle');
  lb.img = img; lb.view = view;
  img.src = sh.data;
  img.alt = song.title + ' 악보 사진';
  title.textContent = song.title + (song.artist ? ' · ' + song.artist : '');
  box.hidden = false;
  document.documentElement.classList.add('no-scroll');
  lbReset();
}
function closeLightbox(){
  const box = $('#lightbox');
  if(!box || box.hidden) return;
  box.hidden = true;
  document.documentElement.classList.remove('no-scroll');
  lb.pointers.clear(); lb.pinch = null;
  if(lb.img) lb.img.style.transform = '';
  lb.scale = 1; lb.tx = 0; lb.ty = 0;
}
function initLightbox(){
  const view = $('#lbView'), img = $('#lbImg');
  lb.view = view; lb.img = img;
  $('#lbClose').addEventListener('click', closeLightbox);
  $('#lbIn').addEventListener('click', () => lbZoom(1.3));
  $('#lbOut').addEventListener('click', () => lbZoom(1 / 1.3));
  $('#lbReset').addEventListener('click', lbReset);
  view.addEventListener('wheel', (e) => { e.preventDefault(); lbZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  view.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try{ view.setPointerCapture(e.pointerId); }catch(err){}
    lb.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: Date.now() });
    lb.moved = false;
    if(lb.pointers.size === 2) lb.pinch = null;
  });
  view.addEventListener('pointermove', (e) => {
    const p = lb.pointers.get(e.pointerId);
    if(!p) return;
    const px = p.x, py = p.y;
    p.x = e.clientX; p.y = e.clientY;
    if(Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy) > 6) lb.moved = true;
    const arr = Array.from(lb.pointers.values());
    if(arr.length >= 2){
      const a = arr[0], b = arr[1];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if(lb.pinch){
        const f = dist / lb.pinch.dist;
        lb.scale = Math.max(1, Math.min(4, lb.scale * f));
        lb.tx += mid.x - lb.pinch.mid.x;
        lb.ty += mid.y - lb.pinch.mid.y;
        if(lb.scale === 1){ lb.tx = 0; lb.ty = 0; }
        lbClamp(); lbApply();
      }
      lb.pinch = { dist: dist, mid: mid };
    } else if(arr.length === 1){
      lb.tx += e.clientX - px;
      lb.ty += e.clientY - py;
      lbClamp(); lbApply();
    }
  });
  const endPointer = (e) => {
    const p = lb.pointers.get(e.pointerId);
    lb.pointers.delete(e.pointerId);
    lb.pinch = null;
    if(p && lb.pointers.size === 0){
      const dt = Date.now() - p.t;
      const tap = !lb.moved && dt < 320;
      if(tap){
        const now = Date.now();
        if(now - lb.lastTap < 320){
          if(lb.scale > 1){ lb.scale = 1; lb.tx = 0; lb.ty = 0; }
          else { lb.scale = 2; lb.tx = 0; lb.ty = 0; }
          lbApply(); lb.lastTap = 0;
        } else lb.lastTap = now;
      }
    }
  };
  view.addEventListener('pointerup', endPointer);
  view.addEventListener('pointercancel', endPointer);
}

/* ============================================================================
   인쇄용 DOM (화면 숨김 · @media print에서 표시)
   ============================================================================ */
function printSongPageHTML(song, capo, opt){
  opt = opt || {};
  const nm = namesForKey(song.key, capo);
  const formKey = transposeChord(song.key, capo, nm);
  const capoTxt = capo > 0 ? `카포 ${capo}프렛 · ${formKey}폼` : `카포 없음 · ${formKey}폼`;
  const hard = hardFormsFor(song, capo);
  const kicker = opt.kicker || '콘티코드';
  const seqTxt = opt.total ? `${pad2(opt.seq)} / ${pad2(opt.total)}` : '';
  const metaAll = [
    `원곡 ${esc(song.key)}키`, esc(capoTxt), esc(song.time),
    song.bpm ? song.bpm + ' BPM' : 'BPM 미표기',
    song.artist ? esc(song.artist) : ''
  ].filter(Boolean).join(' · ');
  const sheet = SHEETS.get(song.id);
  const grid = strumGridHTML(song.time, song.strum);
  const isFinger = (song.strum || []).some(t => ['p', 'i', 'm', 'a'].indexOf(t) >= 0);
  const convChords = uniqueChords(song).map(ch => transposeChord(ch, capo, nm)).join(' · ');
  return `<article class="print-page pp-song">
    <header class="pp-head">
      <div class="pp-kicker">${esc(kicker)}${seqTxt ? ` · ${seqTxt}` : ''}</div>
      <h1 class="pp-title">${esc(song.title)}</h1>
      <div class="pp-meta">${metaAll}</div>
    </header>
    <section class="pp-hard">
      <h2>⚠ 어려운 코드 (${esc(capoTxt)} 기준)${hard.length ? ` · ${hard.length}개` : ''}</h2>
      ${hard.length
        ? `<div class="pp-hard-row">${hard.map(it => `<div class="pp-hard-item">${it.sh ? fretboardSVG(it.form) : ''}<b>${esc(it.form)}</b><small>${esc(it.kind)}</small></div>`).join('')}</div>`
        : '<p class="pp-clear">이번 카포에선 어려운 코드가 없어요.</p>'}
    </section>
    <section class="pp-guide">
      <div class="pp-strum">
        <h2>스트로크 박자표 · ${esc(song.time)}</h2>
        ${grid || '<p class="pp-clear">스트로크 패턴이 없어요.</p>'}
        ${grid ? `<div class="pp-legend">${isFinger ? 'p 베이스 · i 3번줄 · m 2번줄 · a 1번줄' : '↓ 다운 · ↑ 업 · ↓&gt; 강세 · ✕ 뮤트 · · 쉼'}</div>` : ''}
        ${song.stroke ? `<p class="pp-stroke">${rich(song.stroke)}</p>` : ''}
      </div>
      <div class="pp-rows">
        <div class="pp-row"><h2>송폼</h2><p>${song.sections ? esc(song.sections) : '악보의 절·후렴 순서를 따라가세요.'}</p></div>
        <div class="pp-row"><h2>합주 팁</h2><p>${song.tip ? rich(song.tip) : '—'}</p></div>
        <div class="pp-row"><h2>코드 진행 (잡는 코드)</h2><p class="mono">${esc(convChords)}</p></div>
      </div>
    </section>
    <section class="pp-sheet">${sheet ? `<img src="${sheet.data}" alt="${esc(song.title)} 악보 사진">` : '<div class="pp-noimg">악보 사진이 아직 없어요 — 곡 상세에서 ‘내 악보 사진’을 추가하면 여기에 인쇄돼요.</div>'}</section>
    <footer class="pp-foot">콘티코드 · ContiChord · ${esc(song.title)} · ${esc(kicker)} · 현재 카포 ${capo > 0 ? capo + '프렛' : '없음'}</footer>
  </article>`;
}
function printWeekSummaryHTML(w){
  const songs = weekSongs(w);
  const rows = songs.map((s, i) => {
    const capo = getCapo(s);
    const nm = namesForKey(s.key, capo);
    const formKey = transposeChord(s.key, capo, nm);
    const capoTxt = capo > 0 ? `카포 ${capo} · ${formKey}폼` : `카포 없음 · ${formKey}폼`;
    const conv = uniqueChords(s).map(ch => { const f = transposeChord(ch, capo, nm); return f === ch ? f : ch + '→' + f; }).join(' · ');
    const hard = hardFormsFor(s, capo).map(it => it.form).join(', ');
    const done = isDone(w.id, s.id);
    return `<tr>
      <td class="num">${pad2(i + 1)}</td>
      <td><b>${esc(s.title)}</b>${s.artist ? ` <small>${esc(s.artist)}</small>` : ''}<div class="conv">${esc(conv)}</div></td>
      <td class="nowrap">${esc(s.key)}키</td>
      <td class="nowrap">${esc(capoTxt)}</td>
      <td>${hard ? esc(hard) : '—'}</td>
      <td class="nowrap">${done ? '✓ 완료' : '—'}</td>
    </tr>`;
  }).join('');
  const hardMap = new Map();
  songs.forEach(s => hardFormsFor(s, getCapo(s)).forEach(it => { if(!hardMap.has(it.form)) hardMap.set(it.form, it); }));
  const hardList = Array.from(hardMap.values());
  const wm = state.weekNotes[w.id] || '';
  const doneN = songs.filter(s => isDone(w.id, s.id)).length;
  return `<article class="print-page pp-summary">
    <header class="pp-head">
      <div class="pp-kicker">콘티코드 · 주차 콘티</div>
      <h1 class="pp-title">${esc(w.name)}</h1>
      <div class="pp-meta">${w.date ? esc(fmtDateKR(w.date)) + ' · ' : ''}${songs.length}곡 · 완료 ${doneN}/${songs.length}</div>
      ${w.memo ? `<p class="pp-note">${esc(w.memo)}</p>` : ''}
    </header>
    <section class="pp-toc">
      <h2>요약 · 곡 목차와 카포 변환</h2>
      <table class="pp-table">
        <thead><tr><th>#</th><th>곡 · 변환 코드 (원곡→잡는 코드)</th><th class="nowrap">원곡</th><th class="nowrap">현재 카포</th><th>어려운 코드</th><th class="nowrap">연습</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
    <section class="pp-hard">
      <h2>어려운 코드 모음 (곡별 현재 카포 기준)</h2>
      ${hardList.length
        ? `<div class="pp-hard-row">${hardList.map(it => `<div class="pp-hard-item">${it.sh ? fretboardSVG(it.form) : ''}<b>${esc(it.form)}</b><small>${esc(it.kind)}</small></div>`).join('')}</div>`
        : '<p class="pp-clear">이번 주차엔 어려운 코드가 없어요.</p>'}
    </section>
    <footer class="pp-foot">주차 메모: ${wm ? esc(wm) : '—'} · 카포는 곡 상세에서 바꾼 값이 그대로 반영됩니다.</footer>
  </article>`;
}
function refreshPrint(){
  const ps = $('#printSong'), pw = $('#printWeek'), body = document.body;
  if(!ps || !pw) return;
  if(route.view === 'song' && curSong){
    const ctx = songContext(curSong);
    ps.innerHTML = printSongPageHTML(curSong, curCapo, { kicker: ctx.week ? `${ctx.week.name} 콘티` : '곡 라이브러리', seq: ctx.songNo, total: ctx.list.length });
    pw.innerHTML = '';
    body.dataset.print = 'song';
  } else if(route.view === 'weeks'){
    const w = selectedWeek();
    const songs = w ? weekSongs(w) : [];
    if(songs.length){
      pw.innerHTML = printWeekSummaryHTML(w) + songs.map((s, i) => printSongPageHTML(s, getCapo(s), { kicker: `${w.name} 콘티`, seq: i + 1, total: songs.length })).join('');
      ps.innerHTML = '';
      body.dataset.print = 'week';
    } else {
      ps.innerHTML = ''; pw.innerHTML = ''; body.dataset.print = '';
    }
  } else {
    ps.innerHTML = ''; pw.innerHTML = ''; body.dataset.print = '';
  }
}

/* ============================================================================
   백업 내보내기 / 가져오기
   ============================================================================ */
function exportBackup(){
  const data = buildBackup();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const d = new Date();
  const stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  const a = document.createElement('a');
  a.href = url;
  a.download = `contichord-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showToast(`백업 파일을 내보냈어요 · 곡 ${data.songs.length} · 주차 ${data.weeks.length}${data.sheets.count ? ` · 악보 사진 ${data.sheets.count}장은 제외` : ''}`);
}

/* ============================================================================
   라우팅
   ============================================================================ */
function parseHash(){
  const raw = location.hash.replace(/^#\/?/, '');
  let parts = [];
  try{ parts = raw.split('/').filter(Boolean).map(decodeURIComponent); }catch(e){ parts = raw.split('/').filter(Boolean); }
  if(parts[0] === 'chords') return { view: 'chords' };
  if(parts[0] === 'songs') return { view: 'songs' };
  if(parts[0] === 'song' && parts[1]) return { view: 'song', songId: parts[1], weekId: null };
  if(parts[0] === 'week' && parts[1] && parts[2] === 'song' && parts[3]) return { view: 'song', songId: parts[3], weekId: parts[1] };
  return { view: 'weeks' };
}
function syncTabs(r){
  const active = r.view === 'chords' ? 'chords' : r.view === 'songs' ? 'songs' : r.view === 'weeks' ? 'weeks' : (r.weekId ? 'weeks' : 'songs');
  $$('.tabs [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === active)));
}
function renderRoute(keepScroll){
  const y = window.scrollY;
  route = parseHash();
  syncTabs(route);
  stopMetro();
  clearTimeout(memoTimer); memoTimer = null;
  if(route.view === 'song'){
    const song = getSong(route.songId);
    if(!song){ location.hash = '#/songs'; return; }
    curWeekId = (route.weekId && getWeek(route.weekId)) ? route.weekId : null;
    if(!curSong || curSong.id !== song.id){ curCapo = getCapo(song); curBpm = getBpm(song); }
    curSong = song;
    main.innerHTML = viewSong(song);
    attachSongHandlers(song);
  } else if(route.view === 'chords'){
    curSong = null; curWeekId = null;
    main.innerHTML = viewChords();
    attachDictHandlers();
  } else if(route.view === 'songs'){
    curSong = null; curWeekId = null;
    main.innerHTML = viewSongs();
    attachLibraryHandlers();
  } else {
    curSong = null; curWeekId = null;
    main.innerHTML = viewWeeks();
    attachWeekHandlers();
  }
  refreshPrint();
  window.scrollTo(0, keepScroll ? y : 0);
}

/* ============================================================================
   전역 이벤트 · 초기화
   ============================================================================ */
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t);
  const btn = $('#themeBtn');
  if(btn){
    const dark = t === 'dark';
    btn.innerHTML = dark ? SUN_SVG : MOON_SVG;
    btn.setAttribute('aria-label', dark ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기');
  }
}
function initStaticHandlers(){
  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    state.settings.theme = next;
    saveState();
    applyTheme(next);
  });
  $$('.tabs [role="tab"]').forEach(b => b.addEventListener('click', () => {
    location.hash = '#/' + b.dataset.tab;
  }));
  $('#modal').addEventListener('click', (e) => {
    if(e.target.closest('[data-modal-close]')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if(e.key !== 'Escape') return;
    if(!$('#lightbox').hidden) closeLightbox();
    else if(!$('#modal').hidden) closeModal();
  });

  /* 상세 화면 — 악보 사진 추가/교체 */
  $('#sheetFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if(!file) return;
    if(!curSong || route.view !== 'song'){ showToast('곡 상세 화면에서 사진을 추가할 수 있어요.'); return; }
    const songId = curSong.id;
    let msg = '악보 사진을 저장했어요';
    try{
      const c = await compressImageFile(file);
      const rec = { songId: songId, data: c.data, w: c.w, h: c.h, bytes: c.bytes, updatedAt: new Date().toISOString() };
      await idbPutSheet(rec);
      SHEETS.set(songId, rec);
    }catch(err){ msg = err.message || '악보 사진을 저장하지 못했어요'; }
    showToast(msg);
    renderRoute(true);
  });

  /* 백업 가져오기 */
  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if(!file) return;
    let obj;
    try{ obj = JSON.parse(await file.text()); }
    catch(err){ showToast('JSON 파일을 읽지 못했어요.'); return; }
    if(!obj || obj.app !== 'contichord' || !Array.isArray(obj.songs) || !Array.isArray(obj.weeks)){
      showToast('콘티코드 백업 파일(JSON)이 아니에요.');
      return;
    }
    const ok = await confirmDialog({
      title: '백업 가져오기',
      message: `곡 ${obj.songs.length}개 · 주차 ${obj.weeks.length}개의 백업을 불러올까요?<br>지금 이 기기의 곡·주차·체크·메모가 백업 내용으로 바뀌어요. (악보 사진은 그대로 남아요)`,
      okLabel: '가져오기'
    });
    if(!ok) return;
    try{
      const res = applyBackup(obj);
      saveState();
      applyTheme(state.settings.theme === 'light' ? 'light' : 'dark');
      showToast(`백업을 불러왔어요 · 곡 ${res.songs} · 주차 ${res.weeks}`);
      renderRoute(false);
    }catch(err){ showToast(err.message || '백업을 불러오지 못했어요'); }
  });

  window.addEventListener('pagehide', () => { flushWeekNote(); flushSongMemo(); });
}

main.addEventListener('click', (e) => {
  const t = e.target;
  const chip = t.closest('[data-week-chip]'); if(chip){ selectWeek(chip.dataset.weekChip); return; }
  if(t.closest('[data-new-week]')){ openWeekModal(); return; }
  const ew = t.closest('[data-edit-week]'); if(ew){ openWeekModal(ew.dataset.editWeek); return; }
  const dw = t.closest('[data-del-week]'); if(dw){ deleteWeek(dw.dataset.delWeek); return; }
  const op = t.closest('[data-open-picker]'); if(op){ openPicker(op.dataset.openPicker); return; }
  const pa = t.closest('[data-print-act]'); if(pa){ refreshPrint(); window.print(); return; }
  const ows = t.closest('[data-open-week-song]');
  if(ows){ location.hash = '#/week/' + encodeURIComponent(ows.dataset.weeklink) + '/song/' + encodeURIComponent(ows.dataset.openWeekSong); return; }
  const os = t.closest('[data-open-song]'); if(os){ location.hash = '#/song/' + encodeURIComponent(os.dataset.openSong); return; }
  const dn = t.closest('[data-done]'); if(dn){ toggleDone(dn.dataset.done, dn.dataset.week || null); return; }
  const mu = t.closest('[data-move-up]'); if(mu){ const w = selectedWeek(); if(w) moveWeekSong(w.id, mu.dataset.moveUp, -1); return; }
  const md = t.closest('[data-move-down]'); if(md){ const w = selectedWeek(); if(w) moveWeekSong(w.id, md.dataset.moveDown, 1); return; }
  const rw = t.closest('[data-remove-from-week]'); if(rw){ const w = selectedWeek(); if(w) removeFromWeek(w.id, rw.dataset.removeFromWeek); return; }
  const back = t.closest('[data-back]'); if(back){ location.hash = back.dataset.back === 'weeks' ? '#/weeks' : '#/songs'; return; }
  const capo = t.closest('[data-capo]'); if(capo){ setCapo(Number(capo.dataset.capo)); return; }
  const ch = t.closest('[data-chord]'); if(ch){ openChordModal(ch.dataset.chord); return; }
  const hc = t.closest('[data-hard-chord]'); if(hc){ openChordModal(hc.dataset.hardChord); return; }
  const es = t.closest('[data-edit-song]'); if(es){ openSongModal(es.dataset.editSong); return; }
  const ds = t.closest('[data-del-song]'); if(ds){ deleteSong(ds.dataset.delSong); return; }
  if(t.closest('[data-add-song]')){ openSongModal(); return; }
  if(t.closest('[data-export]')){ exportBackup(); return; }
  if(t.closest('[data-import]')){ $('#importFile').click(); return; }
  if(t.closest('[data-restore-samples]')){ restoreSamples(); return; }
  if(t.closest('[data-sheet-add]')){ $('#sheetFile').click(); return; }
  if(t.closest('[data-sheet-del]')){ deleteSheet(); return; }
  const zm = t.closest('[data-zoom]'); if(zm && curSong){ openLightbox(curSong); return; }
  const nav = t.closest('[data-nav]'); if(nav){ goSong(nav.dataset.nav); return; }
  const bpm = t.closest('[data-bpm-delta]'); if(bpm){ adjustBpm(Number(bpm.dataset.bpmDelta)); return; }
  if(t.closest('#metroBtn')){ toggleMetro(); return; }
  const fl = t.closest('[data-filter]'); if(fl){ setDictFilter(fl.dataset.filter); return; }
});

async function init(){
  loadState();
  applyTheme(state.settings.theme === 'light' ? 'light' : 'dark');
  try{ await loadSheets(); }catch(e){ SHEETS = new Map(); }
  initStaticHandlers();
  initLightbox();
  window.addEventListener('hashchange', () => renderRoute(false));
  if(!location.hash) history.replaceState(null, '', '#/weeks');
  renderRoute(false);
  document.documentElement.dataset.ready = '1';
}
init();
