/*===== QUIZ LINK HELPER =====*/
// Returns the linked, published quiz object for an olympiad/event (or null).
// Used to decide whether to show a "Take Quiz" button on that event's
// card and modal. Scheduling (not-open-yet / closed) is handled by
// quiz.html itself, so we only check status here.
function getLinkedQuizFor(o) {
  if(!o || !o.quizId) return null;
  if(typeof getQuizzes !== 'function') return null;
  const q = getQuizzes().find(x => x.id === o.quizId);
  return (q && q.status === 'published') ? q : null;
}

/*===== SEGMENT-WISE QUIZ (each segment of an event has its own quiz) =====*/
function hasSegQuiz(o) { return !!(o && o.segQuiz && Object.keys(o.segQuiz).length); }
function segQuizSlotHtml(o, style, seg) { return hasSegQuiz(o) ? `<div class="seg-quiz-slot" data-eid="${o.id}" data-style="${style || 'card'}"${seg ? ` data-seg="${String(seg).replace(/"/g, '&quot;')}"` : ''}></div>` : ''; }

function segQuizUser() {
  return new Promise(res => {
    let n = 0;
    const t = setInterval(() => {
      const u = window.firebaseAuth && window.firebaseAuth.currentUser;
      if(u && u.email) { clearInterval(t); res(u); }
      else if(++n > 40) { clearInterval(t); res(null); }
    }, 100);
  });
}
async function fillSegQuizSlots() {
  const slots = Array.from(document.querySelectorAll('.seg-quiz-slot:not([data-done])'));
  if(!slots.length) return;
  slots.forEach(s => s.dataset.done = '1');
  const user = await segQuizUser();
  if(user && !window._sqRegs && typeof getMyRegistrations === 'function') window._sqRegs = getMyRegistrations(user.email);
  const regs = user && window._sqRegs ? await window._sqRegs : [];
  const evs = typeof getOlympiads === 'function' ? getOlympiads() : [];
  slots.forEach(el => {
    const o = evs.find(x => x.id === el.dataset.eid);
    if(!o) return;
    const modal = el.dataset.style === 'modal';
    const note = t => { el.innerHTML = modal ? `<p style="font-size:.8rem;opacity:.8;margin:6px 0 10px;line-height:1.6;">${t}</p>` : ''; };
    if(!user) return note('🔐 নিজের সেগমেন্টের কুইজ দেখতে Log In করো।');
    const t = String(o.title || '').trim().toLowerCase();
    let mine = regs.filter(r => String(r.olympiad || '').trim().toLowerCase() === t);
    if(el.dataset.seg) mine = mine.filter(r => String(r.segment || '').trim() === el.dataset.seg);
    if(!mine.length) return note('📝 রেজিস্ট্রেশন করলে তোমার সেগমেন্টের কুইজ এখানে আসবে।');
    const ok = mine.filter(r => !o.approvalRequired || r.approval === 'approved');
    if(!ok.length) return note('⏳ অ্যাডমিনের অনুমোদনের পর তোমার কুইজ এখানে আসবে।');
    const seen = new Set(); let html = '';
    ok.forEach(reg => {
      const sg = String(reg.segment || '').trim();
      const qid = (o.segQuiz || {})[sg];
      const q = qid && typeof getQuizzes === 'function' ? getQuizzes().find(x => x.id === qid && x.status === 'published') : null;
      if(!q || seen.has(q.id)) return;
      seen.add(q.id);
      html += modal
        ? `<a href="quiz.html?id=${q.id}" class="modal-reg-btn" style="background:linear-gradient(135deg,#16a34a,#15803d);margin-bottom:10px;">📝 ${sg}: কুইজ দাও</a>`
        : `<a href="quiz.html?id=${q.id}" onclick="event.stopPropagation()" style="display:block;text-align:center;margin-top:8px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;text-decoration:none;padding:10px;border-radius:8px;font-weight:700;font-size:.85rem;">📝 ${sg}: কুইজ দাও</a>`;
    });
    if(!html) return note('তোমার সেগমেন্টের কুইজ এখনো দেওয়া হয়নি।');
    el.innerHTML = html;
  });
}
try {
  let _sqT = null;
  new MutationObserver(() => { clearTimeout(_sqT); _sqT = setTimeout(fillSegQuizSlots, 120); }).observe(document.documentElement, { childList: true, subtree: true });
} catch(e) {}

function quizTakeButtonHtml(o) {
  const q = getLinkedQuizFor(o);
  if(!q) return segQuizSlotHtml(o, 'card');
  return `<a href="quiz.html?id=${q.id}" onclick="event.stopPropagation()"
    style="display:block;text-align:center;margin-top:8px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;text-decoration:none;padding:10px;border-radius:8px;font-weight:700;font-size:.85rem;">
    📝 Take Quiz Now
  </a>`;
}

/*===== RENDER ALL =====*/
function renderAll() {
  renderHome();
  renderOlympiads();
  renderGallery();
  renderNews();
}

/*===== RENDER HOME =====*/
function renderHome() {
  const h = getHome();

  // Hero Section
  const badge = document.getElementById('hb-text');
  const title = document.getElementById('ht-title');
  const sub = document.getElementById('ht-sub');
  const b1 = document.getElementById('hb1');
  const b2 = document.getElementById('hb2');
  const odesc = document.getElementById('olymp-sec-desc');
  const s1n = document.getElementById('hs1n');
  const s1l = document.getElementById('hs1l');
  const s2n = document.getElementById('hs2n');
  const s2l = document.getElementById('hs2l');
  const s3n = document.getElementById('hs3n');
  const s3l = document.getElementById('hs3l');
  const quote = document.getElementById('av-quote');
  const femail = document.getElementById('f-email');
  const fphone = document.getElementById('f-phone');
  const faddr = document.getElementById('f-addr');

  // Texts the admin never customised keep their data-i18n translation (English/Bangla toggle).
  // Only customised texts are written over them.
  const dflt = (typeof DEFAULT_HOME !== 'undefined') ? DEFAULT_HOME : {};
  const custom = k => h[k] !== undefined && h[k] !== dflt[k];
  if(badge && custom('badge')) badge.textContent = h.badge;
  if(title && custom('title')) title.innerHTML = h.title.replace('[','<span>').replace(']','</span>');
  if(sub && custom('sub')) sub.textContent = h.sub;
  if(b1 && custom('b1')) b1.textContent = h.b1;
  if(b2 && custom('b2')) b2.textContent = h.b2;
  if(odesc && custom('odesc')) odesc.textContent = h.odesc;
  if(s1n) s1n.textContent = h.s1n;
  if(s1l && custom('s1l')) s1l.textContent = h.s1l;
  if(s2n) s2n.textContent = h.s2n;
  if(s2l && custom('s2l')) s2l.textContent = h.s2l;
  if(s3n) s3n.textContent = h.s3n;
  if(s3l && custom('s3l')) s3l.textContent = h.s3l;
  if(quote && custom('quote')) quote.textContent = h.quote;
  if(femail) { femail.textContent = h.femail; femail.href = 'mailto:' + h.femail; }
  if(fphone) { fphone.textContent = h.fphone; fphone.href = 'tel:' + h.fphone; }
  if(faddr && custom('faddr')) faddr.textContent = h.faddr;
  if(typeof applyLanguage === 'function') applyLanguage();
}

/*===== RENDER OLYMPIADS =====*/
/*===== SEMINAR HELPERS (a seminar is an olympiads document with type:'seminar') =====*/
window.__evType = window.__evType || 'all';
function isSeminar(o) { return !!o && o.type === 'seminar'; }
function evTypeOk(o) { const t = window.__evType || 'all'; return t === 'all' || (t === 'seminar' ? isSeminar(o) : !isSeminar(o)); }
function evIcon(o) { return isSeminar(o) ? '🎤' : '🏆'; }
function evEsc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function evChips(o) {
  if(isSeminar(o)) return `<span class="chip">📅 ${o.date || 'TBA'}</span>${o.time ? `<span class="chip">🕒 ${evEsc(o.time)}</span>` : ''}<span class="chip">🎤 Seminar</span>${o.speaker ? `<span class="chip">👤 ${evEsc(o.speaker)}</span>` : ''}${o.venue ? `<span class="chip">📍 ${evEsc(o.venue)}</span>` : ''}`;
  return `<span class="chip">📅 ${o.date || 'TBA'}</span><span class="chip">🏷️ ${o.cat}</span>${o.venue ? `<span class="chip">📍 ${o.venue}</span>` : ''}`;
}

/*===== EVENT CARD: big Register button, deadline countdown, own share link per event =====*/
function evDaysLeft(o) {
  const m = String(o && o.deadline || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return null;
  const end = new Date(+m[1], +m[2]-1, +m[3], 23, 59, 59, 999).getTime();
  return Math.ceil((end - Date.now()) / 86400000);
}
function evLink(id) {
  const base = location.origin + location.pathname.replace(/[^\/]*$/, '');
  return base + 'events.html?event=' + encodeURIComponent(id);
}
function shareEventLink(id, title) {
  const url = evLink(id);
  if(navigator.share) { navigator.share({ title: title || 'TalentVerse Bangladesh', url }).catch(() => {}); return; }
  try { navigator.clipboard.writeText(url).then(() => { if(typeof toast === 'function') toast('লিংক কপি হয়েছে ✅'); }); }
  catch(e) { prompt('এই লিংকটা কপি করো:', url); }
}
function evRegBlock(o, i) {
  if(!document.getElementById('ev-cta-css')) {
    const st = document.createElement('style'); st.id = 'ev-cta-css';
    st.textContent = '.o-cta{margin-top:14px}'
      + '.o-reg-big{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:13px 16px;border:none;border-radius:14px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;font-size:1rem;font-weight:800;letter-spacing:.3px;cursor:pointer;box-shadow:0 6px 20px rgba(37,99,235,.45);animation:oRegPulse 2.2s ease-in-out infinite}'
      + '@keyframes oRegPulse{0%,100%{box-shadow:0 6px 20px rgba(37,99,235,.45)}50%{box-shadow:0 6px 28px rgba(96,165,250,.8)}}'
      + '.o-reg-closed{width:100%;padding:11px;border-radius:14px;text-align:center;font-weight:700;font-size:.85rem;color:#fca5a5;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35)}'
      + '.o-cta-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;flex-wrap:wrap}'
      + '.o-left{font-size:.76rem;font-weight:700;color:#fbbf24}.o-left.hot{color:#f87171}'
      + '.o-mini{background:none;border:1px solid rgba(148,163,184,.35);color:var(--muted);border-radius:999px;padding:5px 12px;font-size:.74rem;font-weight:600;cursor:pointer}';
    document.head.appendChild(st);
  }
  const ttl = String(o.title || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  const open = isRegOpen(o);
  let top = '', left = '';
  if(open) {
    top = `<button class="o-reg-big" onclick="event.stopPropagation();openModal(${i});">📝 Register Now</button>`;
    const d = evDaysLeft(o);
    if(d !== null) left = d <= 0 ? '<span class="o-left hot">🔥 আজই শেষ দিন!</span>' : `<span class="o-left${d <= 3 ? ' hot' : ''}">⏳ ${d} দিন বাকি</span>`;
  } else if(o.regEnabled && o.status !== 'past') {
    top = '<div class="o-reg-closed">⛔ Registration closed</div>';
  }
  return `<div class="o-cta">${top}
      <div class="o-cta-row">${left || '<span></span>'}
        <span style="display:flex;gap:6px;"><button class="o-mini" onclick="event.stopPropagation();openModal(${i});">Details</button><button class="o-mini" onclick="event.stopPropagation();shareEventLink('${o.id}','${ttl}');">🔗 Share</button></span>
      </div></div>`;
}

function renderOlympiads() {
  const grid = document.getElementById('olymp-grid');
  if(!grid) return;

  // Home page shows only the 3 most recently published events (data is
  // already ordered newest-first); the Events page shows all of them.
  const page = window.location.pathname.split('/').pop() || 'index.html';
  const isHome = (page === 'index.html' || page === '');
  const all = getOlympiads();
  const olympiads = isHome ? all.slice(0, 2) : all.filter(evTypeOk);

  grid.innerHTML = '';

  if(olympiads.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="ei">🔍</div>
        <p>No olympiads found. Check back later!</p>
      </div>`;
    return;
  }

  olympiads.forEach((o) => {
    const i = all.indexOf(o);
    const card = document.createElement('div');
    card.className = 'o-card';
    card.onclick = () => openModal(i);
    card.innerHTML = `
      ${o.img
        ? `<img loading="lazy" decoding="async" src="${o.img}" class="o-card-img" alt="${o.title}">`
        : `<div class="o-card-noimg">${evIcon(o)}</div>`}
      <div class="o-card-badge">${o.status}</div>
      <div class="o-card-body">
        <h3 class="o-card-title">${o.title}</h3>
        <div class="o-chips">${evChips(o)}</div>
        <p class="o-card-desc">${o.desc}</p>
        ${evRegBlock(o, i)}
        ${quizTakeButtonHtml(o)}
      </div>`;
    grid.appendChild(card);
  });
}

/*===== RENDER GALLERY =====*/
function renderGallery() {
  const grid = document.getElementById('gal-grid');
  if(!grid) return;

  const gallery = getGallery();
  grid.innerHTML = '';

  if(gallery.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="ei">📷</div>
        <p>No media found yet.</p>
      </div>`;
    return;
  }

  gallery.forEach((g, i) => {
    const item = document.createElement('div');
    item.className = 'g-item';
    item.onclick = () => openLB(i);
    item.innerHTML = `
      ${g.type === 'video'
        ? `<video src="${g.url}"></video>
           <div class="g-vid-badge">VIDEO</div>`
        : `<img loading="lazy" decoding="async" src="${g.url}" alt="${g.cap}">`}
      <div class="g-caption">${g.cap}</div>`;
    grid.appendChild(item);
  });
}

/*===== RENDER NEWS =====*/
function renderNews() {
  const grid = document.getElementById('news-grid');
  if(!grid) return;

  const news = getNews();
  grid.innerHTML = '';

  if(news.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="ei">📰</div>
        <p>No news available yet.</p>
      </div>`;
    return;
  }

  news.slice().reverse().forEach(n => {
    const card = document.createElement('div');
    card.className = 'n-card';
    card.innerHTML = `
      <div class="n-date">${n.date}</div>
      <h3 class="n-title">${n.title}</h3>
      <p class="n-body">${n.body}</p>`;
    grid.appendChild(card);
  });
}

/*===== OPEN OLYMPIAD MODAL =====*/
function openModal(i) {
  const o = getOlympiads()[i];
  if(!o) return;

  const media = document.getElementById('m-media');
  const cat = document.getElementById('m-cat');
  const title = document.getElementById('m-title');
  const details = document.getElementById('m-details');
  const desc = document.getElementById('m-desc');
  const reg = document.getElementById('m-reg');

  if(media) media.innerHTML = o.img
    ? `<img src="${o.img}" class="modal-img" alt="${o.title}">`
    : `<div class="modal-noimg">${evIcon(o)}</div>`;

  if(cat) cat.textContent = isSeminar(o) ? '🎤 Seminar' : o.cat;
  if(title) title.textContent = o.title;
  if(desc) desc.textContent = o.fullDesc || o.desc;

  if(details) details.innerHTML = isSeminar(o) ? `
    <div class="md-box"><div class="md-lbl">Date</div><div class="md-val">${o.date || 'TBA'}</div></div>
    <div class="md-box"><div class="md-lbl">Time</div><div class="md-val">${evEsc(o.time) || 'TBA'}</div></div>
    <div class="md-box"><div class="md-lbl">Speaker</div><div class="md-val">${evEsc(o.speaker) || 'TBA'}</div></div>
    <div class="md-box"><div class="md-lbl">Venue / Link</div><div class="md-val">${evEsc(o.venue) || 'Online / TBA'}</div></div>
    <div class="md-box"><div class="md-lbl">Reg. Deadline</div><div class="md-val">${o.deadline || 'TBA'}</div></div>
    <div class="md-box"><div class="md-lbl">Who can join</div><div class="md-val">${evEsc(o.eligibility) || 'Everyone'}</div></div>
    <div class="md-box"><div class="md-lbl">Fee</div><div class="md-val">${evEsc(o.fee) || 'Free'}</div></div>` : `
    <div class="md-box">
      <div class="md-lbl">Event Date</div>
      <div class="md-val">${o.date || 'TBA'}</div>
    </div>
    <div class="md-box">
      <div class="md-lbl">Reg. Deadline</div>
      <div class="md-val">${o.deadline || 'TBA'}</div>
    </div>
    <div class="md-box">
      <div class="md-lbl">Venue</div>
      <div class="md-val">${o.venue || 'Online / TBA'}</div>
    </div>
    <div class="md-box">
      <div class="md-lbl">Eligibility</div>
      <div class="md-val">${o.eligibility || 'N/A'}</div>
    </div>
    <div class="md-box">
      <div class="md-lbl">Reg. Fee</div>
      <div class="md-val">${o.fee || 'N/A'}</div>
    </div>
    <div class="md-box">
      <div class="md-lbl">Prize</div>
      <div class="md-val">${o.prize || 'N/A'}</div>
    </div>`;

  const linkedQuiz = getLinkedQuizFor(o);
  if(reg) {
    let extraHtml = '';
    if(linkedQuiz) {
      extraHtml += `<a href="quiz.html?id=${linkedQuiz.id}" class="modal-reg-btn"
        style="background:linear-gradient(135deg,#16a34a,#15803d);margin-bottom:10px;">📝 Take Quiz Now</a>`;
    }
    extraHtml += segQuizSlotHtml(o, 'modal');
    reg.innerHTML = extraHtml;
    renderInlineRegistration(o, extraHtml);
  }

  const modal = document.getElementById('o-modal');
  if(modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

/*===== INLINE REGISTRATION (shown right inside the event modal — no page navigation) =====*/
function renderInlineRegistration(o, prefixHtml) {
  const reg = document.getElementById('m-reg');
  if(!reg) return;
  prefixHtml = prefixHtml || '';

  if(!o.regEnabled || o.status === 'past') { reg.innerHTML = prefixHtml; return; }
  if(isRegDeadlinePassed(o)) { reg.innerHTML = prefixHtml + `<div class="modal-reg-section" style="text-align:center;"><p style="color:#f87171;font-weight:600;">⛔ Registration closed — the deadline has passed.</p></div>`; return; }

  const sectionHead = `<h4 style="font-family:var(--display);font-weight:600;margin:4px 0 14px;">📝 Registration</h4>`;
  const user = window.firebaseAuth && window.firebaseAuth.currentUser;

  if(!user || !user.emailVerified) {
    reg.innerHTML = prefixHtml + `
      <div class="modal-reg-section">
        ${sectionHead}
        <div style="text-align:center;padding:10px 0 4px;">
          <div style="font-size:1.8rem;margin-bottom:8px;">🔒</div>
          <p style="color:var(--muted);font-size:.85rem;margin-bottom:14px;">রেজিস্ট্রেশন করতে আগে account দিয়ে Log In করতে হবে।</p>
          <a href="account.html?redirect=${encodeURIComponent(location.href)}" class="modal-reg-btn">Log In / Sign Up →</a>
        </div>
      </div>`;
    return;
  }

  reg.innerHTML = prefixHtml + `<div class="modal-reg-section">${sectionHead}<p style="text-align:center;color:var(--muted);font-size:.85rem;">Loading…</p></div>`;

  (async () => {
    const profile = typeof getRegisteredUserById === 'function' ? await getRegisteredUserById(user.uid) : null;
    const complete = profile && profile.firstName && profile.lastName && profile.phone;

    // Make sure we're still looking at the same event (user might've clicked
    // to another card while this was loading).
    if(document.getElementById('m-title')?.textContent !== o.title) return;

    if(!complete) {
      reg.innerHTML = prefixHtml + `
        <div class="modal-reg-section">
          ${sectionHead}
          <div style="text-align:center;padding:10px 0 4px;">
            <p style="color:var(--muted);font-size:.85rem;margin-bottom:14px;">Register করার আগে Dashboard-এ গিয়ে তোমার Profile (নাম, ফোন, স্কুল) সম্পূর্ণ করো।</p>
            <a href="dashboard.html" class="modal-reg-btn">Complete My Profile →</a>
          </div>
        </div>`;
      return;
    }

    const hasSegments = (o.segments || []).length > 0;
    const isPaid = !!o.fee;

    if(o.registrationFormId) {
      const customForm = await getCustomFormById(o.registrationFormId);
      if(customForm && customForm.fields && customForm.fields.length) {
        reg.innerHTML = prefixHtml + `
          <div class="modal-reg-section">
            ${sectionHead}
            ${hasSegments ? `<div class="cf-group"><label>Segment / Category *</label>${segPickerHtml('im', o.segments)}</div>` : ''}
            ${renderCustomRegFields(customForm.fields)}
            ${caFieldHtml('im-ca')}
            <button class="modal-reg-btn im-submit-btn" style="width:100%;border:none;cursor:pointer;" onclick="submitInlineCustomRegistration('${o.id}', '${customForm.id}')">Submit Registration ✅</button>
          </div>`;
        return;
      }
      // Fall through to the simple built-in form if the linked form has no fields (or failed to load).
    }

    reg.innerHTML = prefixHtml + `
      <div class="modal-reg-section">
        ${sectionHead}
        ${hasSegments ? `
        <div class="cf-group">
          <label>Segment / Category *</label>
          ${segPickerHtml('im', o.segments)}
        </div>` : ''}
        ${isPaid ? `
        <div class="cf-group" style="background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.3);border-radius:8px;padding:12px;">
          💰 <strong>Registration Fee: ${o.fee}</strong><br>
          <span style="font-size:.8rem;color:var(--muted);">পেমেন্ট সম্পন্ন করে নিচে Transaction ID দাও। একাধিক সেগমেন্ট বাছলে সবগুলোর জন্য এই Transaction ID-ই জমা হবে।</span>
        </div>
        <div class="cf-group">
          <label>Transaction ID *</label>
          <input class="cf-input" type="text" id="im-txnid" placeholder="e.g. bKash/Nagad Transaction ID">
        </div>` : ''}
        <div class="cf-group">
          <label>Message (optional)</label>
          <textarea class="cf-input" id="im-message" placeholder="Anything else you'd like to add"></textarea>
        </div>
        ${caFieldHtml('im-ca')}
        <button class="modal-reg-btn im-submit-btn" style="width:100%;border:none;cursor:pointer;" onclick="submitInlineRegistration('${o.id}')">Submit Registration ✅</button>
      </div>`;
  })();
}

/*===== Render a custom (Form Builder) form's fields inline inside the event modal =====*/
/* clickable green links inside custom registration form text (labels, descriptions, options) */
function regTidy(t) {
  t = String(t);
  if(t.indexOf('\n') !== -1 || t.length < 80) return t; // already has line breaks, or short
  try {
    t = t.replace(/([।!])[ \t]*(?=\S)/g, '$1\n\n')
         .replace(/\?[ \t]+(?=\S)/g, '?\n\n')
         .replace(/[ \t]+[-–][ \t]+(?=\p{Extended_Pictographic})/gu, '\n')
         .replace(/(https?:\/\/\S+)[ \t]+(?=[\u0980-\u09FF])/g, '$1\n\n')
         .replace(/(https?:\/\/\S+)[ \t]+(?=[০-৯0-9]+[.)][ \t])/g, '$1\n\n')
         .replace(/(https?:\/\/\S+)[ \t]+(?=\S)/g, '$1\n')
         .replace(/[ \t]+(?=[A-Z][a-z]+ Confirmation:)/g, '\n\n')
         .replace(/\n{3,}/g, '\n\n');
  } catch(e) {}
  return t;
}
function regLinkify(text) {
  if(!text) return '';
  const esc = regTidy(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return esc.replace(/(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi, (m) => {
    const href = m.indexOf('http') === 0 ? m : 'https://' + m;
    return '<a href="' + href + '" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="color:#22c55e;font-weight:600;text-decoration:underline;word-break:break-all;">' + m + '</a>';
  });
}
function renderCustomRegFields(fields) {
  return fields.map(f => {
    if(f.type === 'section') {
      return `<div style="padding:14px 0 6px;border-top:1px solid var(--bdr);margin-top:10px;">
        <h4 style="font-family:var(--display);font-weight:600;color:var(--blue-br);margin-bottom:4px;white-space:pre-line;">${regLinkify(f.label)}</h4>
        ${f.description ? `<p style="color:var(--muted);font-size:.85rem;white-space:pre-line;">${regLinkify(f.description)}</p>` : ''}
      </div>`;
    }
    const req = f.required ? '<span style="color:#f87171;margin-left:3px;">*</span>' : '';
    let control = '';
    if(f.type === 'short') {
      control = `<input class="cf-input" type="text" id="imf-${f.id}" placeholder="Your answer">`;
    } else if(f.type === 'paragraph') {
      control = `<textarea class="cf-input" id="imf-${f.id}" placeholder="Your answer"></textarea>`;
    } else if(f.type === 'mcq') {
      control = (f.options || []).map(opt => `
        <label style="display:flex;align-items:center;gap:9px;padding:7px 2px;cursor:pointer;font-size:.88rem;">
          <input type="radio" name="imf-${f.id}" value="${(opt || '').replace(/"/g, '&quot;')}" style="accent-color:var(--blue-br);width:16px;height:16px;flex-shrink:0;">
          <span>${regLinkify(opt)}</span>
        </label>`).join('');
    } else if(f.type === 'checkbox') {
      control = (f.options || []).map(opt => `
        <label style="display:flex;align-items:center;gap:9px;padding:7px 2px;cursor:pointer;font-size:.88rem;">
          <input type="checkbox" data-group="imf-${f.id}" value="${(opt || '').replace(/"/g, '&quot;')}" style="accent-color:var(--blue-br);width:16px;height:16px;flex-shrink:0;">
          <span>${regLinkify(opt)}</span>
        </label>`).join('');
    } else if(f.type === 'dropdown') {
      control = `<select class="cf-input" id="imf-${f.id}">
        <option value="">Select…</option>
        ${(f.options || []).map(opt => `<option value="${(opt || '').replace(/"/g, '&quot;')}">${opt}</option>`).join('')}
      </select>`;
    } else {
      return ''; // Unsupported field type (e.g. file upload) inside this compact modal view.
    }
    return `<div class="cf-group"><label style="white-space:pre-line;">${regLinkify(f.label)}${req}</label>${f.description ? `<div style="color:var(--muted);font-size:.8rem;margin:-2px 0 8px;white-space:pre-line;">${regLinkify(f.description)}</div>` : ''}${control}</div>`;
  }).join('');
}

function getCustomRegFieldValue(f) {
  if(f.type === 'short' || f.type === 'paragraph' || f.type === 'dropdown') {
    return document.getElementById(`imf-${f.id}`)?.value.trim() || '';
  }
  if(f.type === 'mcq') {
    const sel = document.querySelector(`input[name="imf-${f.id}"]:checked`);
    return sel ? sel.value : '';
  }
  if(f.type === 'checkbox') {
    const sels = document.querySelectorAll(`input[data-group="imf-${f.id}"]:checked`);
    return Array.from(sels).map(s => s.value);
  }
  return '';
}

function closeModal() {
  const modal = document.getElementById('o-modal');
  if(modal) modal.classList.remove('open');
  document.body.style.overflow = 'auto';
}

/*===== LIGHTBOX =====*/
function openLB(i) {
  const g = getGallery()[i];
  if(!g) return;

  const content = g.type === 'video'
    ? `<video src="${g.url}" controls autoplay></video>`
    : `<img loading="lazy" decoding="async" src="${g.url}" alt="${g.cap}">`;

  const lb = document.getElementById('lb');
  const lbContent = document.getElementById('lb-content');

  if(lbContent) lbContent.innerHTML = content;
  if(lb) lb.classList.add('open');
}

function closeLB() {
  const lb = document.getElementById('lb');
  const lbContent = document.getElementById('lb-content');
  if(lb) lb.classList.remove('open');
  if(lbContent) lbContent.innerHTML = '';
}

/*===== ACTIVE NAV LINK =====*/
function setActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.h-nav a').forEach(a => {
    a.classList.remove('active');
    const href = a.getAttribute('href');
    if(href === page || (page === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}
