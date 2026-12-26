console.log("🚀 form-admin.js loaded");

/*===== FORM ADMIN LOGIN (real Firebase Auth — no password stored here) =====*/
const FORM_ADMIN_EMAIL = "talentversebd5@gmail.com";
const FORM_ALLOWED = [FORM_ADMIN_EMAIL, "talentversebangladesh@gmail.com"];

/*===== TOAST (self-contained, no dependency on main.js) =====*/
function toast(msg, isErr = false) {
  const t = document.getElementById('toast');
  const ico = document.getElementById('t-ico');
  const tmsg = document.getElementById('t-msg');
  if(!t) return;
  if(ico) ico.textContent = isErr ? '❌' : '✅';
  if(tmsg) tmsg.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

/*===== LOGIN / LOGOUT =====*/
let faUser = null, faFull = false, faSharedOnly = false;
let faBusy = false, faWatching = false, faBooted = false, faFresh = false;

async function doFormAdminLogin() {
  if(faBusy) return;
  const u = document.getElementById('flu').value.trim();
  const p = document.getElementById('flp').value;
  const err = document.getElementById('flerr');
  const showErr = m => { err.textContent = m; err.classList.add('show'); setTimeout(() => err.classList.remove('show'), 4000); };

  if(!u || !p) return showErr("Please enter both email and password!");

  faBusy = true; faFresh = true;
  try { await tvbdAdminAuth.login(u, p, FORM_ALLOWED, 'forms'); }
  catch(e) { faFresh = false; showErr(tvbdAdminAuth.friendlyError(e)); }
  finally { faBusy = false; }
}

async function doFormAdminLogout() {
  try { await tvbdAdminAuth.logout(); } catch(e) {}
  window.location.reload();
}

function checkFormAdminAuth() {
  if(faWatching) return;
  faWatching = true;
  const login = document.getElementById('fadm-login');
  const shell = document.getElementById('fadm-shell');
  tvbdAdminAuth.watch(FORM_ALLOWED,
    (user, access) => {
      login.style.display = 'none';
      shell.style.display = 'flex';
      faUser = user; faFull = !!(access && access.all); faSharedOnly = !!(access && access.sharedOnly);
      const nb = document.querySelector('.fadm-top .add-btn');
      if(nb) nb.style.display = faSharedOnly ? 'none' : '';
      const slb = document.getElementById('sl-open-btn'); if(slb) slb.style.display = faIsMain() ? '' : 'none';
      if(!faBooted) {
        faBooted = true;
        (faFull ? loadCustomForms() : loadMyCustomForms(user.uid)).then(() => renderFormsTable());
        if(faFresh) toast("Welcome back! 👋");
      }
    },
    () => {
      faBooted = false;
      login.style.display = 'flex';
      shell.style.display = 'none';
    },
    'forms'
  ).catch(e => toast(tvbdAdminAuth.friendlyError(e), true));
}

document.addEventListener('DOMContentLoaded', checkFormAdminAuth);

/*===== MODAL HELPERS =====*/
function openFM(id) { document.getElementById(id)?.classList.add('open'); }
function closeFM(id) { document.getElementById(id)?.classList.remove('open'); }

/*===== FIELD TYPE LABELS =====*/
const FIELD_TYPES = {
  short: 'Short answer',
  paragraph: 'Paragraph',
  mcq: 'Multiple choice',
  checkbox: 'Checkboxes',
  dropdown: 'Dropdown',
  file: 'Image upload',
  section: 'Section'
};

let ffCover = ''; // cover picture URL of the form being edited
let ffFields = []; // working list of fields while the builder modal is open
let ffIsQuiz = false;
let ffBranching = false; // section routing on/off while the builder modal is open

function onToggleBranching(on) {
  ffBranching = !!on;
  const ms = document.getElementById('ff-multistep');
  if(ms) { if(on) ms.checked = false; ms.disabled = !!on; }
  renderFieldRows();
}

function genFieldId() {
  return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Converts an epoch-ms timestamp to the local value a <input type="datetime-local"> expects.
function ffTsToLocalInput(ts) {
  if(!ts) return '';
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function onToggleQuizMode(checked) {
  ffIsQuiz = checked;
  document.getElementById('ff-duration-wrap').style.display = checked ? 'block' : 'none';
  renderFieldRows();
}

/*===== OPEN BUILDER (CREATE) =====*/
function openFormBuilder() {
  document.getElementById('ffm-title').textContent = "Create Form";
  document.getElementById('ff-eid').value = '';
  document.getElementById('ff-title').value = '';
  document.getElementById('ff-desc').value = '';
  ffCover = ''; ffRenderCover();
  document.getElementById('ff-status').value = 'draft';
  document.getElementById('ff-isquiz').checked = false;
  document.getElementById('ff-multistep').checked = false;
  document.getElementById('ff-multistep').disabled = false;
  document.getElementById('ff-branching').checked = false;
  ffBranching = false;
  ffIsQuiz = false;
  document.getElementById('ff-duration-wrap').style.display = 'none';
  document.getElementById('ff-duration').value = '';
  document.getElementById('ff-startat').value = '';
  document.getElementById('ff-endat').value = '';
  document.getElementById('ff-closedmsg').value = '';
  document.getElementById('ff-thankyoutitle').value = '';
  document.getElementById('ff-thankyoumsg').value = '';
  document.getElementById('ff-share-wrap').style.display = 'none';
  ffFields = [];
  addFormFieldRow();
  renderFieldRows();
  openFM('ffm');
}

/*===== OPEN BUILDER (EDIT) =====*/
function editCustomForm(id) {
  const f = getCustomForms().find(x => x.id === id);
  if(!f) return toast("Form not found!", true);

  document.getElementById('ffm-title').textContent = "Edit Form";
  document.getElementById('ff-eid').value = f.id;
  document.getElementById('ff-title').value = f.title || '';
  document.getElementById('ff-desc').value = f.description || '';
  ffCover = f.coverImage || ''; ffRenderCover();
  document.getElementById('ff-status').value = f.status || 'draft';
  document.getElementById('ff-isquiz').checked = !!f.isQuiz;
  document.getElementById('ff-multistep').checked = !!f.multiStep && !f.branching;
  document.getElementById('ff-branching').checked = !!f.branching;
  document.getElementById('ff-multistep').disabled = !!f.branching;
  ffBranching = !!f.branching;
  ffIsQuiz = !!f.isQuiz;
  document.getElementById('ff-duration-wrap').style.display = ffIsQuiz ? 'block' : 'none';
  document.getElementById('ff-duration').value = f.duration || '';
  document.getElementById('ff-startat').value = ffTsToLocalInput(f.startAt);
  document.getElementById('ff-endat').value = ffTsToLocalInput(f.endAt);
  document.getElementById('ff-closedmsg').value = f.closedMessage || '';
  document.getElementById('ff-thankyoutitle').value = f.thankYouTitle || '';
  document.getElementById('ff-thankyoumsg').value = f.thankYouMessage || '';

  const shareWrap = document.getElementById('ff-share-wrap');
  if(f.status === 'published') {
    shareWrap.style.display = 'block';
    document.getElementById('ff-share-url').value = `${window.location.origin}${window.location.pathname.replace('form-admin.html', '')}form.html?id=${f.id}`;
  } else {
    shareWrap.style.display = 'none';
  }

  ffFields = JSON.parse(JSON.stringify(f.fields || []));
  if(!ffFields.length) addFormFieldRow();
  renderFieldRows();
  openFM('ffm');
}


/*===== PICTURES (form cover + per question/section) — uploaded with the same ImgBB uploader =====*/
function ffSafeImg(u) { return /^https?:\/\/[^\s"'<>]+$/i.test(u || '') ? u : ''; }
function ffRenderCover() {
  const box = document.getElementById('ff-cover-box');
  if(!box) return;
  const u = ffSafeImg(ffCover);
  box.innerHTML = u
    ? `<img src="${u}" style="max-width:100%;max-height:150px;border-radius:10px;border:1px solid var(--bdr);display:block;margin-bottom:8px;">
       <button type="button" class="qf-addopt" onclick="document.getElementById('ff-cover-file').click()">🖼️ Change picture</button>
       <button type="button" class="qf-addopt" onclick="ffCover='';ffRenderCover()" style="color:#f87171;">✕ Remove</button>`
    : `<button type="button" class="qf-addopt" onclick="document.getElementById('ff-cover-file').click()">🖼️ Add cover picture</button>`;
}
async function ffCoverChosen(input) {
  const file = input.files[0]; input.value = '';
  if(!file) return;
  if(!file.type.startsWith('image/')) return toast('Choose an image file', true);
  const box = document.getElementById('ff-cover-box');
  box.innerHTML = '<span style="font-size:.8rem;">⏳ Uploading…</span>';
  const r = await uploadToImgBB(file);
  if(r.success) { ffCover = r.url; toast('Picture added'); }
  else toast('Upload failed — try again', true);
  ffRenderCover();
}
function ffImgHtml(f) {
  const u = ffSafeImg(f.image);
  return `<div style="margin:8px 0 2px;">
    ${u ? `<img src="${u}" style="max-width:100%;max-height:120px;border-radius:8px;border:1px solid var(--bdr);display:block;margin-bottom:6px;">` : ''}
    <button type="button" class="qf-addopt" onclick="ffPickImg('${f.id}')">🖼️ ${u ? 'Change picture' : 'Add picture'}</button>
    ${u ? `<button type="button" class="qf-addopt" onclick="ffRemoveImg('${f.id}')" style="color:#f87171;">✕ Remove</button>` : ''}
    <input type="file" accept="image/*" id="ff-img-${f.id}" style="display:none;" onchange="ffImgChosen(this,'${f.id}')">
  </div>`;
}
function ffPickImg(fid) { const el = document.getElementById('ff-img-' + fid); if(el) el.click(); }
function ffRemoveImg(fid) { const f = ffFields.find(x => x.id === fid); if(f) { delete f.image; renderFieldRows(); } }
async function ffImgChosen(input, fid) {
  const file = input.files[0]; input.value = '';
  if(!file) return;
  if(!file.type.startsWith('image/')) return toast('Choose an image file', true);
  toast('Uploading picture…');
  const r = await uploadToImgBB(file);
  const f = ffFields.find(x => x.id === fid);
  if(r.success && f) { f.image = r.url; toast('Picture added'); renderFieldRows(); }
  else toast('Upload failed — try again', true);
}


/*===== IMPORT A READY-MADE FORM FROM A JSON FILE (opens in the builder so you can edit, then Save) =====*/
const FF_TYPE_ALIAS = { short: 'short', text: 'short', shorttext: 'short', paragraph: 'paragraph', textarea: 'paragraph', longtext: 'paragraph',
  mcq: 'mcq', radio: 'mcq', multiplechoice: 'mcq', multiple_choice: 'mcq', checkbox: 'checkbox', checkboxes: 'checkbox',
  dropdown: 'dropdown', select: 'dropdown', file: 'file', image: 'file', section: 'section' };

function ffImportTime(v) {
  if(v === undefined || v === null || v === '') return '';
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : ffTsToLocalInput(d.getTime());
}
// correct answer may be the option text, a letter (A-D) or a number counted from 0 (0 = first option)
function ffImportPick(options, v) {
  if(typeof v === 'number') return options[v] || '';
  v = String(v ?? '').trim();
  if(/^[A-Za-z]$/.test(v) && !options.includes(v)) return options[v.toUpperCase().charCodeAt(0) - 65] || '';
  if(/^\d+$/.test(v) && !options.includes(v)) return options[parseInt(v)] || '';
  return options.includes(v) ? v : '';
}

function ffParseImport(d) {
  const list = d.questions || d.fields;
  if(!Array.isArray(list) || !list.length) throw new Error('No "questions" list found');
  if(list.length > 200) throw new Error('Too many questions (max 200)');
  const isQuiz = !!(d.quiz ?? d.isQuiz);
  const fields = list.map((q, i) => {
    const n = i + 1;
    const type = FF_TYPE_ALIAS[String(q.type || 'short').toLowerCase().replace(/[\s-]/g, '')];
    if(!type) throw new Error(`Question ${n}: unknown type "${q.type}"`);
    const label = String(q.label ?? q.question ?? q.title ?? '').trim();
    if(!label) throw new Error(`Question ${n}: text is missing`);
    const f = newField(type);
    f.type = type;
    f.label = label;
    f.description = String(q.description ?? '').trim();
    if(type === 'section') { delete f.options; return f; }
    f.required = !!q.required;
    if(['mcq', 'checkbox', 'dropdown'].includes(type)) {
      const opts = (q.options || q.choices || []).map(o => String(o).trim()).filter(Boolean);
      if(opts.length < 2) throw new Error(`Question ${n}: needs at least 2 options`);
      f.options = opts;
      f.points = Number.isFinite(+q.points) && q.points !== undefined ? +q.points : 1;
      if(isQuiz) {
        const c = q.correct ?? q.answer ?? q.correctAnswer;
        if(type === 'checkbox') {
          f.correctAnswers = (Array.isArray(c) ? c : [c]).map(x => ffImportPick(opts, x)).filter(Boolean);
          if(!f.correctAnswers.length) throw new Error(`Question ${n}: correct answer(s) not found in options`);
        } else {
          f.correctAnswer = ffImportPick(opts, c);
          if(!f.correctAnswer) throw new Error(`Question ${n}: correct answer not found in options`);
        }
      }
    } else { f.options = []; }
    if(q.image) f.image = String(q.image);
    return f;
  });
  if(!fields.some(f => f.type !== 'section')) throw new Error('Only sections found, add questions');
  const startAt = ffImportTime(d.startAt), endAt = ffImportTime(d.endAt);
  if(startAt === null || endAt === null) throw new Error('startAt / endAt is not a valid date (use like 2026-12-20T10:00)');
  return { title: String(d.title || '').trim(), description: String(d.description || '').trim(), isQuiz, fields, startAt, endAt,
    duration: d.durationMinutes ?? d.duration ?? '', closedMessage: String(d.closedMessage || ''), thankYouTitle: String(d.thankYouTitle || ''),
    thankYouMessage: String(d.thankYouMessage || ''), cover: d.coverImage ? String(d.coverImage) : '' };
}

function ffImportFile(input) {
  const file = input.files[0]; input.value = '';
  if(!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const p = ffParseImport(JSON.parse(String(rd.result).replace(/^\uFEFF/, '')));
      openFormBuilder();
      document.getElementById('ffm-title').textContent = 'Create Form (imported — review, then Save)';
      document.getElementById('ff-title').value = p.title;
      document.getElementById('ff-desc').value = p.description;
      document.getElementById('ff-isquiz').checked = p.isQuiz;
      onToggleQuizMode(p.isQuiz);
      document.getElementById('ff-duration').value = p.isQuiz && p.duration ? p.duration : '';
      document.getElementById('ff-startat').value = p.startAt;
      document.getElementById('ff-endat').value = p.endAt;
      document.getElementById('ff-closedmsg').value = p.closedMessage;
      document.getElementById('ff-thankyoutitle').value = p.thankYouTitle;
      document.getElementById('ff-thankyoumsg').value = p.thankYouMessage;
      ffCover = /^https?:\/\//i.test(p.cover) ? p.cover : ''; ffRenderCover();
      ffFields = p.fields;
      renderFieldRows();
      toast(`Imported ${p.fields.filter(f => f.type !== 'section').length} questions — check and press Save`);
    } catch(e) {
      toast('Import failed: ' + (e.message || e), true);
    }
  };
  rd.readAsText(file);
}

/*===== FIELD ROW MANAGEMENT =====*/
function newField(type) {
  if(type === 'section') return { id: genFieldId(), type: 'section', label: '', description: '' };
  return { id: genFieldId(), type: 'short', label: '', description: '', required: false, options: ['Option 1'], points: 1, correctAnswer: '', correctAnswers: [] };
}

// type: 'question' (default) or 'section'. afterId: insert right below that row; omit to append at the end.
function addFormFieldRow(type, afterId) {
  const f = newField(type === 'section' ? 'section' : 'short');
  const idx = afterId ? ffFields.findIndex(x => x.id === afterId) : -1;
  if(idx > -1) ffFields.splice(idx + 1, 0, f); else ffFields.push(f);
  renderFieldRows();
  // scroll to and focus the new row so you can type straight away
  setTimeout(() => {
    const el = document.querySelector(`[data-fid="${f.id}"]`);
    if(el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.querySelector('input.fi[type="text"]')?.focus(); }
  }, 30);
}

function removeFormFieldRow(fid) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  const hasContent = (f.label || '').trim() || (f.options || []).some(o => o && !/^Option \d+$/.test(o));
  if(hasContent && !confirm('Delete this ' + (f.type === 'section' ? 'section' : 'question') + '?')) return;
  ffFields = ffFields.filter(x => x.id !== fid);
  if(f.type === 'section') ffCleanRouting();
  renderFieldRows();
}

/* Keep routing data valid: a route / "after section" may only point to '__submit' or to
   an existing Section that comes AFTER the question / section (so a form can never loop). */
function ffCleanRouting() {
  const secIdx = {};
  ffFields.forEach((x, i) => { if(x.type === 'section') secIdx[x.id] = i; });
  const ok = (t, fromIdx) => t === '__submit' || (secIdx[t] != null && secIdx[t] > fromIdx);
  ffFields.forEach((x, i) => {
    if(x.type === 'section') {
      if(x.after && !ok(x.after, i)) delete x.after;
      if(!x.after) delete x.after;
      return;
    }
    if(x.routes) {
      const opts = x.options || [];
      const clean = {};
      Object.keys(x.routes).forEach(k => { if(opts.includes(k) && x.routes[k] && ok(x.routes[k], i)) clean[k] = x.routes[k]; });
      if(['mcq', 'checkbox', 'dropdown'].includes(x.type) && Object.keys(clean).length) x.routes = clean; else delete x.routes;
    }
  });
}

function setFieldRoute(fid, oi, value) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  const key = (f.options || [])[oi];
  f.routes = f.routes || {};
  if(value) f.routes[key] = value; else delete f.routes[key];
}

function setSectionAfter(fid, value) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  if(value) f.after = value; else delete f.after;
}

function moveFieldRow(fid, dir) {
  const i = ffFields.findIndex(x => x.id === fid);
  const j = i + dir;
  if(i < 0 || j < 0 || j >= ffFields.length) return;
  [ffFields[i], ffFields[j]] = [ffFields[j], ffFields[i]];
  renderFieldRows();
  document.querySelector(`[data-fid="${fid}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function duplicateFieldRow(fid) {
  const i = ffFields.findIndex(x => x.id === fid);
  if(i < 0) return;
  const copy = JSON.parse(JSON.stringify(ffFields[i]));
  copy.id = genFieldId();
  ffFields.splice(i + 1, 0, copy);
  renderFieldRows();
}

/* drag & drop reordering (rows are draggable only while the ⠿ handle is held) */
let ffDragId = null;
function ffDragStart(e, fid) { ffDragId = fid; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', fid); } catch(_) {} e.currentTarget.classList.add('qf-dragging'); }
function ffDragOver(e, fid) { if(!ffDragId || ffDragId === fid) return; e.preventDefault(); e.currentTarget.classList.add('qf-dragover'); }
function ffDragLeave(e) { e.currentTarget.classList.remove('qf-dragover'); }
function ffDragEnd() { ffDragId = null; document.querySelectorAll('.qf-dragging,.qf-dragover').forEach(el => el.classList.remove('qf-dragging', 'qf-dragover')); }
function ffDrop(e, fid) {
  e.preventDefault();
  const from = ffFields.findIndex(x => x.id === ffDragId);
  const to = ffFields.findIndex(x => x.id === fid);
  ffDragEnd();
  if(from < 0 || to < 0 || from === to) return;
  const [moved] = ffFields.splice(from, 1);
  ffFields.splice(to, 0, moved);
  renderFieldRows();
}

function updateFieldProp(fid, prop, value) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  f[prop] = value;
  if(prop === 'type' && !['mcq', 'checkbox', 'dropdown'].includes(value)) delete f.routes;
  if(prop === 'type' && ['mcq', 'checkbox', 'dropdown'].includes(value) && (!f.options || !f.options.length)) {
    f.options = ['Option 1'];
    renderFieldRows();
  } else if(prop === 'type') {
    renderFieldRows();
  }
}

function addFieldOption(fid) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  f.options = f.options || [];
  f.options.push(`Option ${f.options.length + 1}`);
  renderFieldRows();
}

function updateFieldOption(fid, idx, value) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  const oldVal = f.options[idx];
  f.options[idx] = value;
  // keep this option's route attached to it after a rename
  if(f.routes && oldVal !== value && f.routes[oldVal] !== undefined) { f.routes[value] = f.routes[oldVal]; delete f.routes[oldVal]; }
  // Keep correct-answer references pointing at the right option after a text edit.
  if(f.correctAnswer === oldVal) f.correctAnswer = value;
  if(Array.isArray(f.correctAnswers)) {
    const ci = f.correctAnswers.indexOf(oldVal);
    if(ci > -1) f.correctAnswers[ci] = value;
  }
}

function removeFieldOption(fid, idx) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  const removedVal = f.options[idx];
  f.options.splice(idx, 1);
  if(f.routes) delete f.routes[removedVal];
  if(f.correctAnswer === removedVal) f.correctAnswer = '';
  if(Array.isArray(f.correctAnswers)) f.correctAnswers = f.correctAnswers.filter(v => v !== removedVal);
  renderFieldRows();
}

function setFieldCorrectSingle(fid, value) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  f.correctAnswer = value;
  renderFieldRows();
}

function toggleFieldCorrectMulti(fid, value, checked) {
  const f = ffFields.find(x => x.id === fid);
  if(!f) return;
  f.correctAnswers = f.correctAnswers || [];
  if(checked) { if(!f.correctAnswers.includes(value)) f.correctAnswers.push(value); }
  else { f.correctAnswers = f.correctAnswers.filter(v => v !== value); }
}

/* Sections that come after field index i (valid routing targets), numbered like the builder shows them. */
function ffSectionsAfter(i) {
  let n = 0;
  const out = [];
  ffFields.forEach((x, j) => {
    if(x.type !== 'section') return;
    n++;
    if(j > i) out.push({ id: x.id, label: `Section ${n}: ${(x.label || '(untitled)').replace(/</g, '&lt;')}` });
  });
  return out;
}

function ffRoutingHtml(f, i) {
  const targets = ffSectionsAfter(i);
  const esc = x => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const count = Object.keys(f.routes || {}).length;
  const rows = (f.options || []).map((opt, oi) => {
    const cur = (f.routes || {})[opt] || '';
    return `<div style="margin-top:8px;">
      <div style="font-size:.84rem;font-weight:600;">${esc(opt) || '(empty)'}</div>
      <select class="fi" style="margin-top:3px;" onchange="setFieldRoute('${f.id}', ${oi}, this.value)">
        <option value="" ${!cur ? 'selected' : ''}>Continue to next section</option>
        ${targets.map(t => `<option value="${t.id}" ${cur === t.id ? 'selected' : ''}>Go to ${t.label}</option>`).join('')}
        <option value="__submit" ${cur === '__submit' ? 'selected' : ''}>Submit form</option>
      </select>
    </div>`;
  }).join('');
  return `<details ${count ? 'open' : ''} style="margin-top:12px;padding:8px 12px;border:1px dashed var(--blue-br);border-radius:10px;">
    <summary style="cursor:pointer;font-weight:700;font-size:.85rem;">Go to section based on answer ${count ? `<span style="color:#34d399;">(${count})</span>` : ''}</summary>
    ${targets.length ? rows : '<p style="font-size:.75rem;color:var(--muted);margin:6px 0 0;">Add a section below this question first.</p>'}
  </details>`;
}

/* compact map of the whole form */
function ffMapHtml() {
  const esc = x => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const secNo = {};
  let n = 0;
  ffFields.forEach(x => { if(x.type === 'section') secNo[x.id] = ++n; });
  const name = id => id === '__submit' ? 'Submit' : `Section ${secNo[id]}`;
  const pages = [];
  let cur = null;
  ffFields.forEach(x => {
    if(x.type === 'section') { cur = { title: `Section ${secNo[x.id]}: ${esc(x.label || '(untitled)')}`, sec: x, qs: [] }; pages.push(cur); }
    else { if(!cur) { cur = { title: 'Start', sec: null, qs: [] }; pages.push(cur); } cur.qs.push(x); }
  });
  const rows = pages.map((pg, pi) => {
    const routes = pg.qs.filter(q => q.routes && Object.keys(q.routes).length).map(q =>
      `<div style="margin-left:12px;color:var(--lblue);">${esc(q.label)}: ` + Object.entries(q.routes).map(([k, v]) => `${esc(k)} → ${name(v)}`).join(', ') + `</div>`).join('');
    const after = pg.sec && pg.sec.after ? name(pg.sec.after) : (pi + 1 < pages.length ? 'next' : 'Submit');
    return `<div style="margin-bottom:4px;"><b>${pg.title}</b>${routes}<div style="margin-left:12px;color:var(--muted);">then → ${after}</div></div>`;
  }).join('');
  return `<div style="background:var(--card2);border:1px solid var(--bdr2);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:.76rem;line-height:1.45;"><div style="font-weight:800;margin-bottom:4px;">Flow</div>${rows}</div>`;
}

/* One tap: a "choose segments" checkbox question + one section per segment */
function ffSegmentWizard() {
  const q = prompt('Question', 'Select your segment');
  if(q === null) return;
  const segsRaw = prompt('Segments (comma separated)', 'Segment A, Segment B, Segment C');
  if(segsRaw === null) return;
  const segs = [...new Set(segsRaw.split(',').map(s => s.trim()).filter(Boolean))];
  if(segs.length < 2) return toast('Enter at least 2 segments', true);
  const qf = Object.assign(newField('question'), { type: 'checkbox', label: (q || '').trim() || 'Select your segment', required: true, options: segs, routes: {} });
  const secs = segs.map(sg => Object.assign(newField('section'), { label: sg, description: '', after: '__submit' }));
  segs.forEach((sg, i) => { qf.routes[sg] = secs[i].id; });
  if(ffFields.length === 1 && ffFields[0].type !== 'section' && !(ffFields[0].label || '').trim()) ffFields = [];
  ffFields.push(qf, ...secs);
  document.getElementById('ff-branching').checked = true;
  onToggleBranching(true);
  toast('Done — add message / group link in each section');
}

function renderFieldRows() {
  const wrap = document.getElementById('ff-fields');
  let qNum = 0, secNum = 0;
  const dragAttrs = f => `ondragstart="ffDragStart(event,'${f.id}')" ondragover="ffDragOver(event,'${f.id}')" ondragleave="ffDragLeave(event)" ondrop="ffDrop(event,'${f.id}')" ondragend="ffDragEnd()"`;
  const rowTools = (f, i) => `
    <span class="qf-tools">
      <button type="button" class="qf-tbtn" title="Move up" ${i === 0 ? 'disabled' : ''} onclick="moveFieldRow('${f.id}', -1)">▲</button>
      <button type="button" class="qf-tbtn" title="Move down" ${i === ffFields.length - 1 ? 'disabled' : ''} onclick="moveFieldRow('${f.id}', 1)">▼</button>
      <button type="button" class="qf-tbtn" title="Duplicate" onclick="duplicateFieldRow('${f.id}')">⧉</button>
    </span>
    <button type="button" class="qf-qdel" onclick="removeFormFieldRow('${f.id}')">Delete</button>`;
  const insertBar = f => `
    <div class="qf-insert">
      <button type="button" onclick="addFormFieldRow('question','${f.id}')">+ Question here</button>
      <button type="button" onclick="addFormFieldRow('section','${f.id}')">+ Section here</button>
    </div>`;
  let pageNo = 0;
  const band = (title, color) => ffBranching ? `<div style="margin:14px 0 6px;padding:5px 12px;border-radius:8px;background:${color};font-weight:800;font-size:.78rem;">Page ${++pageNo} · ${title}</div>` : '';
  wrap.innerHTML = (ffBranching ? ffMapHtml() : '') + ffFields.map((f, i) => {
    const startBand = (i === 0 && f.type !== 'section') ? band('Start', 'rgba(59,130,246,.18)') : '';
    if(f.type === 'section') {
      secNum++;
      return band(((f.label || '(untitled)').replace(/</g, '&lt;')), 'rgba(34,197,94,.18)') + `
      <div class="qf-qrow" data-fid="${f.id}" ${dragAttrs(f)} style="border-left:3px solid var(--blue-br);">
        <div class="qf-qrow-head">
          <span class="qf-grip" title="Drag to move" onmousedown="this.closest('.qf-qrow').draggable=true" onmouseup="this.closest('.qf-qrow').draggable=false" ontouchstart="">⠿</span>
          <span class="qf-qnum">Section ${secNum}</span>
          <select class="fi" style="width:auto;" onchange="updateFieldProp('${f.id}', 'type', this.value)">
            ${Object.entries(FIELD_TYPES).map(([val, lbl]) => `<option value="${val}" ${f.type === val ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
          ${rowTools(f, i)}
        </div>
        <input class="fi" type="text" value="${(f.label || '').replace(/"/g, '&quot;')}"
          placeholder="Section title" onchange="updateFieldProp('${f.id}', 'label', this.value)" style="margin-bottom:8px;font-weight:700;">
        <textarea class="fi" placeholder="Description (message, instructions, group link…)" onchange="updateFieldProp('${f.id}', 'description', this.value)" style="min-height:50px;">${(f.description || '')}</textarea>
        ${ffImgHtml(f)}
        ${ffBranching ? `
        <div class="fg" style="margin:10px 0 0;">
          <label>After this section</label>
          <select class="fi" onchange="setSectionAfter('${f.id}', this.value)">
            <option value="" ${!f.after ? 'selected' : ''}>Continue to next section</option>
            <option value="__submit" ${f.after === '__submit' ? 'selected' : ''}>Submit form</option>
            ${ffSectionsAfter(i).map(s => `<option value="${s.id}" ${f.after === s.id ? 'selected' : ''}>Go to ${s.label}</option>`).join('')}
          </select>
        </div>` : `<p style="font-size:.7rem;color:var(--muted);margin-top:6px;">Section — splits the form into parts.</p>`}
      </div>${insertBar(f)}`;
    }

    const needsOptions = ['mcq', 'checkbox', 'dropdown'].includes(f.type);
    qNum++;
    const gradable = ffIsQuiz && needsOptions;
    const optionsHtml = needsOptions ? `
      <div class="ff-opts">
        ${(f.options || []).map((opt, oi) => {
          const escOpt = (opt || '').replace(/"/g, '&quot;');
          let correctCtrl = '';
          if(gradable && f.type !== 'checkbox') {
            correctCtrl = `<input type="radio" name="correct-${f.id}" title="Mark as correct answer"
              ${f.correctAnswer === opt ? 'checked' : ''} onclick="setFieldCorrectSingle('${f.id}', this.value)" value="${escOpt}" style="accent-color:#22c55e;flex-shrink:0;">`;
          } else if(gradable && f.type === 'checkbox') {
            correctCtrl = `<input type="checkbox" title="Mark as correct answer"
              ${(f.correctAnswers || []).includes(opt) ? 'checked' : ''} onclick="toggleFieldCorrectMulti('${f.id}', this.value, this.checked)" value="${escOpt}" style="accent-color:#22c55e;flex-shrink:0;">`;
          }
          return `
          <div class="qf-opt-row">
            ${correctCtrl}
            <span>${f.type === 'checkbox' ? '☐' : (f.type === 'dropdown' ? (oi + 1) + '.' : '○')}</span>
            <input class="fi" type="text" value="${escOpt}"
              onchange="updateFieldOption('${f.id}', ${oi}, this.value)" placeholder="Option ${oi + 1}">
            <button class="qf-opt-del" onclick="removeFieldOption('${f.id}', ${oi})">✕</button>
          </div>`;
        }).join('')}
        <button class="qf-addopt" onclick="addFieldOption('${f.id}')">+ Add option</button>
        ${gradable ? `<p style="font-size:.7rem;color:var(--muted);margin-top:6px;">✅ Mark the correct answer${f.type === 'checkbox' ? '(s)' : ''}.</p>` : ''}
        ${ffBranching ? ffRoutingHtml(f, i) : ''}
      </div>` : (f.type === 'file'
        ? `<p style="font-size:.72rem;color:var(--muted);margin-top:4px;">📎 One image upload (photo / screenshot).</p>`
        : (ffIsQuiz ? `<p style="font-size:.72rem;color:var(--muted);margin-top:4px;">This is a short/paragraph answer — it won't be auto-scored.</p>` : ''));

    const pointsHtml = gradable ? `
      <div class="fg" style="max-width:120px;margin-top:10px;margin-bottom:0;">
        <label>Points</label>
        <input class="fi" type="number" min="0" value="${f.points ?? 1}" onchange="updateFieldProp('${f.id}', 'points', parseFloat(this.value) || 0)">
      </div>` : '';

    return startBand + `
      <div class="qf-qrow" data-fid="${f.id}" ${dragAttrs(f)}>
        <div class="qf-qrow-head">
          <span class="qf-grip" title="Drag to move" onmousedown="this.closest('.qf-qrow').draggable=true" onmouseup="this.closest('.qf-qrow').draggable=false">⠿</span>
          <span class="qf-qnum">Q${qNum}</span>
          <select class="fi" style="width:auto;" onchange="updateFieldProp('${f.id}', 'type', this.value)">
            ${Object.entries(FIELD_TYPES).map(([val, lbl]) => `<option value="${val}" ${f.type === val ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
          ${rowTools(f, i)}
        </div>
        <input class="fi" type="text" value="${(f.label || '').replace(/"/g, '&quot;')}"
          placeholder="Question" onchange="updateFieldProp('${f.id}', 'label', this.value)" style="margin-bottom:8px;">
        <textarea class="fi" placeholder="Description (optional) — প্রশ্নের নিচে ছোট করে লেখা দেখাবে" onchange="updateFieldProp('${f.id}', 'description', this.value)" style="min-height:44px;margin-bottom:8px;">${(f.description || '').replace(/&/g,'&amp;').replace(/</g,'&lt;')}</textarea>
        ${ffImgHtml(f)}
        ${optionsHtml}
        ${pointsHtml}
        <div class="chk-wrap">
          <input type="checkbox" id="req-${f.id}" ${f.required ? 'checked' : ''} onchange="updateFieldProp('${f.id}', 'required', this.checked)">
          <label for="req-${f.id}">Required</label>
        </div>
      </div>${insertBar(f)}`;
  }).join('');
}

/*===== SAVE FORM =====*/
async function saveCustomForm() {
  const eid = document.getElementById('ff-eid').value;
  const title = document.getElementById('ff-title').value.trim();
  const description = document.getElementById('ff-desc').value.trim();
  const status = document.getElementById('ff-status').value;
  const isQuiz = document.getElementById('ff-isquiz').checked;
  const durationVal = document.getElementById('ff-duration').value;
  const duration = isQuiz && durationVal ? parseInt(durationVal) : null;
  const startatVal = document.getElementById('ff-startat').value;
  const endatVal = document.getElementById('ff-endat').value;
  const startAt = startatVal ? new Date(startatVal).getTime() : null;
  const endAt = endatVal ? new Date(endatVal).getTime() : null;
  const closedMessage = document.getElementById('ff-closedmsg').value.trim();
  const thankYouTitle = document.getElementById('ff-thankyoutitle').value.trim();
  const thankYouMessage = document.getElementById('ff-thankyoumsg').value.trim();

  if(!title) return toast("Form title is required", true);
  if(startAt && endAt && endAt <= startAt) return toast("Closing time must be after opening time", true);
  if(!ffFields.length) return toast("Add at least one question", true);
  if(!ffFields.some(f => f.type !== 'section')) return toast("Add at least one question (not just a section)", true);
  for(const f of ffFields) {
    if(!f.label.trim()) return toast("Every question needs text", true);
    if(['mcq', 'checkbox', 'dropdown'].includes(f.type) && (!f.options || f.options.filter(o => o.trim()).length < 2)) {
      return toast(`"${f.label}" needs at least 2 options`, true);
    }
    if(isQuiz && ['mcq', 'dropdown'].includes(f.type) && !f.correctAnswer) {
      return toast(`Mark the correct answer for "${f.label}"`, true);
    }
    if(isQuiz && f.type === 'checkbox' && (!f.correctAnswers || !f.correctAnswers.length)) {
      return toast(`Mark at least one correct answer for "${f.label}"`, true);
    }
  }

  const branching = document.getElementById('ff-branching').checked;
  const multiStep = !branching && document.getElementById('ff-multistep').checked;
  if(branching) {
    ffCleanRouting();
    if(!ffFields.some(f => f.type === 'section')) return toast("Routing needs at least one section", true);
  }
  const formData = { multiStep, branching, title, description, coverImage: ffCover || '', status, isQuiz, duration, startAt, endAt, closedMessage, thankYouTitle, thankYouMessage, fields: ffFields };
  if(!eid) { formData.ownerUid = faUser ? faUser.uid : ''; formData.ownerEmail = faUser ? (faUser.email || '') : ''; formData.editors = []; formData.editorCodes = []; }
  const result = eid ? await updateCustomForm(eid, formData) : await addCustomForm(formData);

  if(result.success) {
    toast(eid ? "Form updated!" : "Form created!");
    closeFM('ffm');
    renderFormsTable();
  } else {
    toast("Something went wrong. Try again.", true);
  }
}

/*===== DELETE FORM =====*/
async function deleteFormAction(id) {
  if(!confirm("Delete this form and all of its saved responses' link? This can't be undone.")) return;
  const ok = await deleteCustomForm(id);
  if(ok) { toast("Form deleted."); renderFormsTable(); }
  else toast("Failed to delete form.", true);
}

/*===== TOGGLE PUBLISH STATUS QUICKLY =====*/
async function toggleFormStatus(id) {
  const f = getCustomForms().find(x => x.id === id);
  if(!f) return;
  const newStatus = f.status === 'published' ? 'draft' : 'published';
  const result = await updateCustomForm(id, { ...f, status: newStatus });
  if(result.success) { toast(newStatus === 'published' ? "Form published!" : "Form set to draft."); renderFormsTable(); }
  else toast("Failed to update status.", true);
}

/*===== RENDER FORMS TABLE =====*/
function renderFormsTable() {
  const tbody = document.getElementById('fadm-tbl');
  const forms = getCustomForms();
  if(!forms.length && window.__cfErr) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">⚠️ ফর্মের তালিকা আনা যায়নি (${window.__cfErr}) — নেট বা Rules সমস্যা হতে পারে।<br><button class="add-btn" style="margin-top:10px;" onclick="faReloadForms()">🔄 আবার চেষ্টা করো</button></td></tr>`;
    return;
  }
  if(!forms.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">${faFull || !faSharedOnly ? 'No forms yet. Click "+ New Form" to create one.' : 'No forms shared with you yet.'}</td></tr>`;
    return;
  }
  tbody.innerHTML = forms.map(f => {
    const avail = getFormAvailability(f);
    const availBadge = {
      draft:     `<span class="bs bs-past">—</span>`,
      scheduled: `<span class="bs bs-upcoming" title="Opens ${new Date(avail.startAt).toLocaleString()}">🕒 Opens ${new Date(avail.startAt).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</span>`,
      open:      `<span class="bs bs-active">🟢 Open Now</span>`,
      closed:    `<span class="bs bs-past" title="Closed ${new Date(avail.endAt).toLocaleString()}">⛔ Closed</span>`
    }[avail.state];
    return `
    <tr>
      <td><strong>${f.title}</strong>${f.ownerUid && faUser && f.ownerUid !== faUser.uid ? `<div style="font-size:.7rem;color:var(--muted);">👥 Shared with you${f.ownerEmail ? ' by ' + f.ownerEmail : ''}</div>` : (f.editorCodes && f.editorCodes.length ? `<div style="font-size:.7rem;color:var(--muted);">👥 Shared: ${f.editorCodes.join(', ')}</div>` : '')}</td>
      <td>${(f.fields || []).filter(fl => fl.type !== 'section').length}</td>
      <td>${(f.fields || []).filter(fl => fl.type === 'section').length || '—'}</td>
      <td><span class="bs ${f.status === 'published' ? 'bs-active' : 'bs-past'}" style="cursor:pointer;" onclick="toggleFormStatus('${f.id}')" title="Click to toggle">${f.status === 'published' ? 'Published' : 'Draft'}</span></td>
      <td>${availBadge}</td>
      <td>${(getFormResponses(f.id) || []).length || '—'}</td>
      <td class="tbl-acts">
        <button class="e-btn" onclick="editCustomForm('${f.id}')">Edit</button>
        <button class="r-btn" onclick="viewFormResponses('${f.id}')">Responses</button>
        ${canManageForm(f) ? `<button class="e-btn" onclick="openShareForm('${f.id}')">👥 Share</button>` : ''}
        ${canManageForm(f) ? `<button class="d-btn" onclick="deleteFormAction('${f.id}')">Delete</button>` : ''}
      </td>
    </tr>`;
  }).join('');
}

/*===== COPY LINK =====*/
function copyFormLink() {
  const inp = document.getElementById('ff-share-url');
  inp.select();
  navigator.clipboard.writeText(inp.value).then(() => toast("Link copied!")).catch(() => toast("Couldn't copy — copy it manually.", true));
}

/*===== RESPONSES VIEW =====*/
let fadmCurrentFormId = null;
let fadmAllResponses = [];      // full, unfiltered list for the form currently being viewed
let fadmFilteredResponses = []; // whatever's currently shown (after search)
let fadmRespSearchQ = '';

async function viewFormResponses(id) {
  fadmCurrentFormId = id;
  const f = getCustomForms().find(x => x.id === id);
  if(!f) return toast("Form not found!", true);

  document.getElementById('fadm-list-view').style.display = 'none';
  document.getElementById('fadm-resp-view').style.display = 'block';
  document.getElementById('fadm-resp-title').textContent = `Responses — ${f.title}`;
  document.getElementById('fadm-resp-thead').innerHTML = `<tr><th colspan="99">Loading…</th></tr>`;
  document.getElementById('fadm-resp-tbody').innerHTML = '';
  document.getElementById('fadm-resp-search').value = '';
  fadmRespSearchQ = '';

  fadmAllResponses = await loadFormResponses(id);
  fadmFilteredResponses = fadmAllResponses;
  renderResponsesTable(f, fadmFilteredResponses);
  updateRespCount();
  renderSheetBar(f);
}

function closeResponsesView() {
  document.getElementById('fadm-resp-view').style.display = 'none';
  document.getElementById('fadm-list-view').style.display = 'block';
  renderFormsTable();
}

function updateRespCount() {
  const el = document.getElementById('fadm-resp-count');
  if(!el) return;
  el.textContent = fadmRespSearchQ
    ? `Showing ${fadmFilteredResponses.length} of ${fadmAllResponses.length}`
    : `${fadmAllResponses.length} response${fadmAllResponses.length === 1 ? '' : 's'}`;
}

// Matches the search text against every answer value and the submitted date
// (whatever's visible in the table), case-insensitive substring match.
function filterResponsesTable(q) {
  fadmRespSearchQ = (q || '').trim().toLowerCase();
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f) return;

  if(!fadmRespSearchQ) {
    fadmFilteredResponses = fadmAllResponses;
  } else {
    fadmFilteredResponses = fadmAllResponses.filter(r => {
      const dateStr = new Date(r.submittedAt).toLocaleString('en-GB', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }).toLowerCase();
      if(dateStr.includes(fadmRespSearchQ)) return true;
      const answers = r.answers || {};
      return Object.values(answers).some(v => {
        const s = Array.isArray(v) ? v.join(', ') : String(v ?? '');
        return s.toLowerCase().includes(fadmRespSearchQ);
      });
    });
  }
  renderResponsesTable(f, fadmFilteredResponses);
  updateRespCount();
}

function fmtRespValue(val, fieldType) {
  if(val === undefined || val === null || val === '') return '<span style="color:var(--muted);">—</span>';
  if(fieldType === 'file' && typeof val === 'string' && val.startsWith('http')) {
    return `<a href="${val}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;color:var(--blue-br);text-decoration:none;">
      <img src="${val}" style="width:32px;height:32px;object-fit:cover;border-radius:6px;border:1px solid var(--bdr);" loading="lazy">📎 View
    </a>`;
  }
  if(Array.isArray(val)) return val.join(', ') || '<span style="color:var(--muted);">—</span>';
  return String(val);
}

function fmtTaken(sec, limitMin) {
  if(sec == null) return '—';
  const m = Math.floor(sec / 60), s = sec % 60;
  const t = m ? `${m}m ${s}s` : `${s}s`;
  return limitMin ? `${t} / ${limitMin}m` : t;
}
function fmtStarted(ts) {
  return ts ? new Date(ts).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', second:'2-digit' }) : '—';
}

function renderResponsesTable(form, responses) {
  const thead = document.getElementById('fadm-resp-thead');
  const tbody = document.getElementById('fadm-resp-tbody');
  const fields = (form.fields || []).filter(f => f.type !== 'section');
  const scoreCol = form.isQuiz ? '<th>Score</th><th>Started</th><th>Time taken</th>' : '';

  thead.innerHTML = `<tr><th>Submitted</th>${scoreCol}${fields.map(f => `<th>${f.label}</th>`).join('')}<th>Actions</th></tr>`;

  if(!responses.length) {
    const msg = fadmRespSearchQ ? 'No responses match your search.' : 'No responses yet.';
    tbody.innerHTML = `<tr class="empty-row"><td colspan="${fields.length + (form.isQuiz ? 5 : 2)}">${msg}</td></tr>`;
    return;
  }

  tbody.innerHTML = responses.map(r => `
    <tr>
      <td>${new Date(r.submittedAt).toLocaleString('en-GB', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</td>
      ${form.isQuiz ? `<td><strong>${r.score ?? 0} / ${r.totalPossible ?? 0}</strong></td><td style="white-space:nowrap;font-size:.78rem;color:var(--muted);">${fmtStarted(r.startedAt)}</td><td style="white-space:nowrap;font-size:.8rem;"><strong>${fmtTaken(r.timeTakenSeconds, form.duration)}</strong></td>` : ''}
      ${fields.map(f => `<td>${fmtRespValue(r.answers ? r.answers[f.id] : undefined, f.type)}</td>`).join('')}
      <td class="tbl-acts"><button class="d-btn" onclick="deleteResponseAction('${r.id}')">Delete</button></td>
    </tr>`).join('');
}

async function deleteResponseAction(id) {
  if(!confirm("Delete this response?")) return;
  const ok = await deleteFormResponse(fadmCurrentFormId, id);
  if(ok) {
    toast("Response deleted.");
    fadmAllResponses = getFormResponses(fadmCurrentFormId);
    filterResponsesTable(fadmRespSearchQ); // re-apply whatever search was active
  } else {
    toast("Failed to delete response.", true);
  }
}

/*===== CSV EXPORT (exports whatever's currently visible — respects an active search) =====*/
function downloadFormResponsesCSV() {
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f) return;
  const responses = fadmFilteredResponses;
  if(!responses.length) return toast("No responses to export.", true);

  const fields = (f.fields || []).filter(fl => fl.type !== 'section');
  const escCsv = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = ['Submitted', ...(f.isQuiz ? ['Score', 'Started', 'Time taken (sec)'] : []), ...fields.map(fl => fl.label)];
  const rows = responses.map(r => [
    new Date(r.submittedAt).toLocaleString(),
    ...(f.isQuiz ? [`${r.score ?? 0} / ${r.totalPossible ?? 0}`, r.startedAt ? new Date(r.startedAt).toLocaleString() : '', r.timeTakenSeconds ?? ''] : []),
    ...fields.map(fl => {
      const v = r.answers ? r.answers[fl.id] : '';
      return Array.isArray(v) ? v.join('; ') : (v ?? '');
    })
  ]);

  const csv = [header, ...rows].map(row => row.map(escCsv).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${f.title.replace(/[^a-z0-9]+/gi, '_')}_responses.csv`;
  a.click();
  URL.revokeObjectURL(url);
}



/*===== GOOGLE SHEETS SYNC (shared helpers: keep identical in form.html) =====*/
function shHeaders(f) {
  const seen = {};
  return ['Submitted', ...(f.isQuiz ? ['Score', 'Started', 'Time taken (sec)'] : []), ...(f.fields || []).filter(x => x.type !== 'section').map(x => x.label)]
    .map(h => { h = String(h || '').trim() || 'Question'; seen[h] = (seen[h] || 0) + 1; return seen[h] > 1 ? `${h} (${seen[h]})` : h; });
}
function shRow(f, r) {
  return [
    new Date(r.submittedAt || Date.now()).toLocaleString(),
    ...(f.isQuiz ? [`${r.score ?? 0} / ${r.totalPossible ?? 0}`, r.startedAt ? new Date(r.startedAt).toLocaleString() : '', r.timeTakenSeconds ?? ''] : []),
    ...(f.fields || []).filter(x => x.type !== 'section').map(x => {
      const v = r.answers ? r.answers[x.id] : '';
      return Array.isArray(v) ? v.join('; ') : (v ?? '');
    })
  ];
}

const SH_HOOK_RE = /^https:\/\/script\.google\.com\/macros\/s\/[^\s]+\/exec$/;
const SHEET_SCRIPT_CODE = "/* TVBD Form -> Google Sheets sync. */\nfunction doGet(e) {\n  return ContentService.createTextOutput('TVBD Sheets sync is running!');\n}\n\nfunction doPost(e) {\n  var out;\n  try {\n    var d = JSON.parse(e.postData.contents);\n    var rows = (d.rows || []).slice(0, 500);\n    var props = PropertiesService.getScriptProperties();\n    var known = JSON.parse(props.getProperty('ids') || '[]');\n    if (d.action === 'create') {\n      var ss = SpreadsheetApp.create(String(d.title || 'Responses').slice(0, 90));\n      var sh = ss.getSheets()[0];\n      sh.setName('Responses');\n      known.push(ss.getId());\n      props.setProperty('ids', JSON.stringify(known));\n      write_(sh, d.headers, rows, false);\n      share_(ss, d.share);\n      out = { ok: true, sheetId: ss.getId(), sheetUrl: ss.getUrl() };\n    } else if (d.action === 'append' || d.action === 'replace' || d.action === 'share') {\n      if (known.indexOf(d.sheetId) < 0) throw new Error('unknown sheet');\n      var ss2 = SpreadsheetApp.openById(d.sheetId);\n      if (d.action === 'share') share_(ss2, d.share);\n      else write_(ss2.getSheets()[0], d.headers, rows, d.action === 'replace');\n      out = { ok: true };\n    } else {\n      out = { ok: false, error: 'bad action' };\n    }\n  } catch (err) {\n    out = { ok: false, error: String(err) };\n  }\n  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);\n}\n\nfunction share_(ss, emails) {\n  (emails || []).slice(0, 10).forEach(function (m) {\n    m = String(m).trim();\n    if (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(m)) ss.addEditor(m);\n  });\n}\n\nfunction write_(sh, headers, rows, clear) {\n  var lock = LockService.getScriptLock();\n  lock.waitLock(25000);\n  try {\n    if (clear) sh.clear();\n    var lastCol = sh.getLastColumn();\n    var cur = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0] : [];\n    var map = headers.map(function (h) {\n      var i = cur.indexOf(h);\n      if (i < 0) { cur.push(h); i = cur.length - 1; }\n      return i;\n    });\n    sh.getRange(1, 1, 1, cur.length).setValues([cur]).setFontWeight('bold');\n    sh.setFrozenRows(1);\n    var data = rows.map(function (r) {\n      var a = [];\n      for (var k = 0; k < cur.length; k++) a.push('');\n      r.forEach(function (v, k) {\n        if (typeof v === 'string' && /^[=+\\-@]/.test(v)) v = \"'\" + v;\n        a[map[k]] = v;\n      });\n      return a;\n    });\n    if (data.length) sh.getRange(sh.getLastRow() + 1, 1, data.length, cur.length).setValues(data);\n  } finally {\n    lock.release();\n  }\n}\n";

async function shPost(url, payload) {
  url = String(url || '').trim();
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
  } catch(e) {
    // find out WHY it failed: can the link be opened at all?
    let reach = false;
    try { const g = await fetch(url, { method: 'GET' }); reach = g.ok; } catch(e2) {}
    if(!/^https:\/\/script\.google\.com\/macros\/s\/[^\/]+\/exec$/.test(url))
      throw new Error('Wrong link. It must look like https://script.google.com/macros/s/…/exec (yours ends: …' + url.slice(-18) + ')');
    if(!reach) throw new Error('The Apps Script link cannot be opened from this page. Re-deploy with "Who has access: Anyone" and save the /exec link again.');
    throw new Error('The link opens, but saving was blocked. In Apps Script run authorize() once (Allow permissions), then Deploy → New version. Link ends: …' + url.slice(-18));
  }
  const txt = await r.text();
  let j;
  try { j = JSON.parse(txt); } catch(e) { throw new Error('Script answered with a non-JSON page (' + txt.replace(/<[^>]+>/g, ' ').trim().slice(0, 120) + ')'); }
  if(!j.ok) throw new Error(j.error || 'Sheet error');
  return j;
}
async function shSendRows(url, sheetId, f, rows, replace) {
  for(let i = 0; i < rows.length || i === 0; i += 200) {
    await shPost(url, { action: (replace && i === 0) ? 'replace' : 'append', sheetId, headers: shHeaders(f), rows: rows.slice(i, i + 200) });
    if(!rows.length) break;
  }
}
function shAllRows(f) {
  return [...fadmAllResponses].sort((a, b) => (a.submittedAt || 0) - (b.submittedAt || 0)).map(r => shRow(f, r));
}
function faIsMain() { return !!(faUser && (faUser.email || '').toLowerCase() === 'talentversebangladesh@gmail.com'); }

/* Saved Apps Script links (collection sheet_links). Main admin manages them and assigns Member IDs;
   everyone else only sees the links assigned to them. */
let slLinks = [];
async function loadSheetLinks() {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const col = collection(window.firebaseDB, 'sheet_links');
  try {
    const snap = await getDocs(faIsMain() ? col : query(col, where('uids', 'array-contains', faUser.uid)));
    slLinks = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0));
  } catch(e) { console.error('sheet links', e); slLinks = []; }
  return slLinks;
}
function renderSheetBar(f) {
  const el = document.getElementById('fadm-sheet-bar');
  if(!el) return;
  if(!canManageForm(f)) {
    // Collaborators (not the owner / main admin): only an "Open Sheet" link, no link / share / re-sync / unlink.
    // Google still decides who can really open it (the owner has to share the sheet with their email).
    const okView = f.sheetId && /^https:\/\/docs\.google\.com\//.test(f.sheetUrl || '');
    el.innerHTML = okView ? `<a class="add-btn" href="${f.sheetUrl}" target="_blank" rel="noopener" style="text-decoration:none;">📊 Open Sheet</a>` : '';
    return;
  }
  if(f.sheetId) {
    const ok = /^https:\/\/docs\.google\.com\//.test(f.sheetUrl || '');
    el.innerHTML = `<span style="font-size:.78rem;color:#34d399;font-weight:700;">📊 Linked to Google Sheets</span>
      ${ok ? `<a class="add-btn" href="${f.sheetUrl}" target="_blank" rel="noopener" style="text-decoration:none;">Open Sheet</a>` : ''}
      <button class="fc-btn" onclick="shareSheet()">Share</button>
      <button class="fc-btn" onclick="resyncSheet()">Re-sync all</button>
      <button class="fc-btn" onclick="unlinkSheet()">Unlink</button>`;
  } else {
    el.innerHTML = `<button class="add-btn" onclick="linkSheet()">📊 Link to Google Sheets</button>`;
  }
}
function copySheetScript() {
  const done = () => toast('Script copied. Paste it in script.google.com → Deploy as Web app.');
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SHEET_SCRIPT_CODE).then(done, () => prompt('Copy this script:', SHEET_SCRIPT_CODE));
  else prompt('Copy this script:', SHEET_SCRIPT_CODE);
}
const shEmails = s => String(s || '').split(/[,\s;]+/).map(x => x.trim()).filter(x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)).slice(0, 10);

/* --- Link button: pick a saved link (auto if only one) + optional "share with" --- */
async function linkSheet() {
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f) return;
  await loadSheetLinks();
  const usable = slLinks.filter(l => SH_HOOK_RE.test(l.url || ''));
  if(!usable.length) return toast(faIsMain() ? 'Add a link first (📊 Sheet links at the top).' : 'No sheet link is assigned to you. Ask the main admin.', true);
  document.getElementById('slp-share').value = '';
  document.getElementById('slp-list').innerHTML = usable.length === 1
    ? `<input type="hidden" name="slp" value="${usable[0].id}" checked><div style="font-size:.85rem;">Account: <b>${(usable[0].name || 'Link').replace(/</g, '&lt;')}</b></div>`
    : usable.map((l, i) => `<label class="bs-opt" style="margin-bottom:8px;"><input type="radio" name="slp" value="${l.id}" ${i === 0 ? 'checked' : ''}><div><b>${(l.name || 'Link').replace(/</g, '&lt;')}</b></div></label>`).join('');
  openFM('slp');
}
async function confirmLinkSheet() {
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f) return;
  const pick = document.querySelector('#slp-list [name="slp"][type="radio"]:checked') || document.querySelector('#slp-list [name="slp"]');
  const link = slLinks.find(l => pick && l.id === pick.value);
  if(!link) return toast('Pick a link', true);
  const hook = link.url, share = shEmails(document.getElementById('slp-share').value);
  closeFM('slp');
  toast('Creating sheet…');
  try {
    const rows = shAllRows(f);
    const res = await shPost(hook, { action: 'create', title: `${f.title} (Responses)`, headers: shHeaders(f), rows: rows.slice(0, 200), share });
    if(rows.length > 200) await shSendRows(hook, res.sheetId, f, rows.slice(200), false);
    const r = await updateCustomForm(f.id, { sheetHook: hook, sheetId: res.sheetId, sheetUrl: res.sheetUrl, sheetShared: share });
    if(!r.success) throw new Error('Could not save the link');
    toast('Sheet linked! New responses will appear automatically.');
    renderSheetBar(getCustomForms().find(x => x.id === f.id));
  } catch(e) {
    toast('Failed: ' + e.message, true);
  }
}
async function shareSheet() {
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f || !f.sheetId) return;
  const list = shEmails(prompt('Share the sheet with (email, comma separated)') || '');
  if(!list.length) return;
  try {
    await shPost(f.sheetHook, { action: 'share', sheetId: f.sheetId, share: list });
    await updateCustomForm(f.id, { sheetShared: [...new Set([...(f.sheetShared || []), ...list])] });
    toast('Shared with ' + list.join(', '));
  } catch(e) { toast('Failed: ' + e.message, true); }
}

/* --- Main admin: manage saved links --- */
async function openSheetLinks() {
  if(!faIsMain()) return;
  resetSheetLinkForm();
  await loadSheetLinks();
  renderSheetLinkList();
  openFM('slm');
}
function renderSheetLinkList() {
  const box = document.getElementById('sl-list');
  box.innerHTML = slLinks.length ? slLinks.map(l => `
    <div style="border:1px solid var(--bdr);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
        <b>${(l.name || 'Link').replace(/</g, '&lt;')}</b>
        <span style="display:flex;gap:6px;"><button class="fc-btn" onclick="editSheetLink('${l.id}')">Edit</button><button class="d-btn" onclick="deleteSheetLink('${l.id}')">Delete</button></span>
      </div>
      <div style="font-size:.7rem;color:var(--muted);word-break:break-all;margin-top:4px;">…${(l.url || '').slice(-28)}</div>
      <div style="font-size:.74rem;margin-top:4px;">${(l.codes || []).length ? 'Access: ' + l.codes.join(', ') : 'Only you (main admin)'}</div>
    </div>`).join('') : '<p style="color:var(--muted);font-size:.85rem;">No links yet.</p>';
}
function resetSheetLinkForm() {
  ['sl-eid', 'sl-name', 'sl-url', 'sl-codes'].forEach(i => document.getElementById(i).value = '');
  document.getElementById('sl-form-title').textContent = 'Add link';
}
function editSheetLink(id) {
  const l = slLinks.find(x => x.id === id);
  if(!l) return;
  document.getElementById('sl-eid').value = l.id;
  document.getElementById('sl-name').value = l.name || '';
  document.getElementById('sl-url').value = l.url || '';
  document.getElementById('sl-codes').value = (l.codes || []).join(', ');
  document.getElementById('sl-form-title').textContent = 'Edit link';
}
async function saveSheetLink() {
  if(!faIsMain()) return;
  const eid = document.getElementById('sl-eid').value;
  const name = document.getElementById('sl-name').value.trim();
  const url = document.getElementById('sl-url').value.trim();
  if(!name) return toast('Name is required', true);
  if(!SH_HOOK_RE.test(url)) return toast('Invalid Web app URL. It must end with /exec', true);
  const wanted = [...new Set(document.getElementById('sl-codes').value.split(/[,\s;]+/).map(c => c.trim().toUpperCase()).filter(Boolean))];
  const codes = [], uids = [];
  for(const c of wanted) {
    const m = await lookupMemberByCode(c);
    if(!m) return toast('No member found: ' + c, true);
    codes.push(m.code); uids.push(m.uid);
  }
  const { collection, addDoc, doc, updateDoc } = window.firebaseFunctions;
  try {
    const data = { name, url, codes, uids };
    if(eid) await updateDoc(doc(window.firebaseDB, 'sheet_links', eid), data);
    else await addDoc(collection(window.firebaseDB, 'sheet_links'), { ...data, createdAt: Date.now() });
    toast('Saved.');
    resetSheetLinkForm();
    await loadSheetLinks();
    renderSheetLinkList();
  } catch(e) { toast('Could not save. Check Firestore Rules for sheet_links.', true); }
}
async function deleteSheetLink(id) {
  if(!confirm('Delete this link? Forms already linked keep working.')) return;
  const { doc, deleteDoc } = window.firebaseFunctions;
  try { await deleteDoc(doc(window.firebaseDB, 'sheet_links', id)); await loadSheetLinks(); renderSheetLinkList(); toast('Deleted.'); }
  catch(e) { toast('Could not delete.', true); }
}
async function resyncSheet() {
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f || !f.sheetId) return;
  if(!confirm('Re-write the whole sheet with all current responses? Manual edits in the sheet will be lost.')) return;
  toast('Syncing…');
  try {
    await shSendRows(f.sheetHook, f.sheetId, f, shAllRows(f), true);
    toast('Sheet updated.');
  } catch(e) { toast('Failed: ' + e.message, true); }
}
async function unlinkSheet() {
  const f = getCustomForms().find(x => x.id === fadmCurrentFormId);
  if(!f) return;
  if(!confirm('Unlink this form from its sheet? The sheet stays in your Google Drive; new responses will stop going to it.')) return;
  const r = await updateCustomForm(f.id, { sheetHook: '', sheetId: '', sheetUrl: '' });
  if(r.success) { toast('Unlinked.'); renderSheetBar(getCustomForms().find(x => x.id === f.id)); }
  else toast('Failed to unlink.', true);
}

/*===== SHARE ONE FORM WITH A MEMBER ID (Google-Docs style) =====
   Owner (or a full admin) adds a Member ID -> that member can edit THIS form
   and see ITS responses only. Nothing else. */
function canManageForm(f) { return faFull || (faUser && f.ownerUid === faUser.uid); }
let shareFormId = null;

function openShareForm(id) {
  shareFormId = id;
  document.getElementById('sh-code').value = '';
  renderShareList();
  openFM('shm');
}
function renderShareList() {
  const f = getCustomForms().find(x => x.id === shareFormId);
  const box = document.getElementById('sh-list');
  if(!f) { box.innerHTML = ''; return; }
  document.getElementById('sh-title').textContent = f.title || '';
  const codes = f.editorCodes || [];
  box.innerHTML = codes.length ? codes.map((c, i) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid var(--border,#e5e7eb);border-radius:8px;margin-bottom:6px;">
      <span style="font-family:monospace;font-weight:700;">${c}</span>
      <button class="d-btn" onclick="removeShareEditor(${i})">Remove</button>
    </div>`).join('') : '<p style="color:var(--muted);font-size:.85rem;">Not shared with anyone yet.</p>';
}
async function addShareEditor() {
  const f = getCustomForms().find(x => x.id === shareFormId);
  if(!f) return;
  const code = document.getElementById('sh-code').value.trim().toUpperCase();
  if(!code) return toast("Enter a Member ID!", true);
  const m = await lookupMemberByCode(code);
  if(!m) return toast("No member found with this Member ID.", true);
  if(m.uid === f.ownerUid) return toast("This member already owns the form.", true);
  const editors = f.editors || [], codes = f.editorCodes || [];
  if(editors.includes(m.uid)) return toast("Already shared with this member.", true);
  const r = await updateCustomForm(f.id, { editors: [...editors, m.uid], editorCodes: [...codes, m.code] });
  if(r.success) { toast("Shared with " + m.code); document.getElementById('sh-code').value = ''; renderShareList(); renderFormsTable(); }
  else toast("Couldn't share. Try again.", true);
}
async function removeShareEditor(i) {
  const f = getCustomForms().find(x => x.id === shareFormId);
  if(!f) return;
  const editors = [...(f.editors || [])], codes = [...(f.editorCodes || [])];
  editors.splice(i, 1); codes.splice(i, 1);
  const r = await updateCustomForm(f.id, { editors, editorCodes: codes });
  if(r.success) { toast("Access removed."); renderShareList(); renderFormsTable(); }
  else toast("Couldn't remove. Try again.", true);
}

async function faReloadForms() {
  const tbody = document.getElementById('fadm-tbl');
  if(tbody) tbody.innerHTML = '<tr class="empty-row"><td colspan="7">⏳ লোড হচ্ছে…</td></tr>';
  try { await (faFull ? loadCustomForms() : loadMyCustomForms(faUser.uid)); } catch(e) {}
  renderFormsTable();
}
