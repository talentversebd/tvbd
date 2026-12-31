/*===== DEFAULT HOME DATA =====*/
const DEFAULT_HOME = {
  badge: "Bangladesh's Premier Olympiad Hub",
  title: "Where [Talent] Meets Opportunity",
  sub: "Connecting ambitious students with national & international olympiads, competitions, and academic excellence programs across Bangladesh.",
  b1: "Explore Olympiads",
  b2: "Learn More",
  odesc: "Discover upcoming olympiads and competitions designed to elevate your potential.",
  s1n: "10+", s1l: "Olympiads Listed",
  s2n: "10K+", s2l: "Students Reached",
  s3n: "64", s3l: "Districts Covered",
  quote: '"Every child in Bangladesh deserves to know about the opportunity that awaits their talent."',
  fdesc: "TalentVerse Bangladesh is the country's most dedicated platform for olympiad information, resources, and community.",
  femail: "talentversebangladesh@gmail.com",
  fphone: "+880 1634-428536",
  faddr: "Dhaka, Bangladesh"
};

/*===== IN-MEMORY CACHE =====*/
let cache = {
  home: DEFAULT_HOME,
  olympiads: [],
  gallery: [],
  news: [],
  messages: [],
  registrations: [],
  quizzes: [],
  quizSubmissions: [],
  customForms: [],
  formResponses: {},
  loaded: false
};

/*===== WAIT FOR FIREBASE =====*/
function waitForFirebase() {
  return new Promise((resolve) => {
    const check = setInterval(() => {
      if(window.firebaseDB && window.firebaseFunctions) {
        clearInterval(check);
        resolve();
      }
    }, 100);
  });
}

/*===== LOAD ALL DATA FROM FIRESTORE =====*/
async function loadAllData() {
  await waitForFirebase();
  const { collection, getDocs, doc, getDoc, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;

  try {
    // Load Home
    const homeDoc = await getDoc(doc(db, "home", "main"));
    if(homeDoc.exists()) {
      cache.home = { ...DEFAULT_HOME, ...homeDoc.data() };
    }

    // Load Olympiads
    const olympSnap = await getDocs(query(collection(db, "olympiads"), orderBy("createdAt", "desc")));
    cache.olympiads = olympSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Load Gallery
    const galSnap = await getDocs(query(collection(db, "gallery"), orderBy("createdAt", "desc")));
    cache.gallery = galSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Load News
    const newsSnap = await getDocs(query(collection(db, "news"), orderBy("createdAt", "desc")));
    cache.news = newsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Load Quizzes (needed on public pages too, so the "Take Quiz" button
    // can be shown on events linked to a published quiz)
    if(typeof loadQuizzes === 'function') {
      await loadQuizzes();
    }

    cache.loaded = true;
    console.log("✅ Data loaded from Firestore");

    if(typeof renderAll === 'function') renderAll();
    if(typeof renderAdminAll === 'function') renderAdminAll();
  } catch(err) {
    console.error("❌ Load error:", err);
    if(typeof toast === 'function') toast("Failed to load data", true);
  }
}

/*===== GET DATA =====*/
function getHome() { return cache.home; }
function getOlympiads() { return cache.olympiads; }
function getGallery() { return cache.gallery; }
function getNews() { return cache.news; }
function getMessages() { return cache.messages; }
function getRegistrations() { return cache.registrations; }

/*===== HOME UPDATE =====*/
async function updateHome(data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    cache.home = { ...cache.home, ...data };
    await setDoc(doc(db, "home", "main"), cache.home);
    return true;
  } catch(err) {
    console.error("Update home error:", err);
    return false;
  }
}

/*===== OLYMPIAD CRUD =====*/
async function addOlympiad(o) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    o.createdAt = Date.now();
    const ref = await addDoc(collection(db, "olympiads"), o);
    cache.olympiads.unshift({ id: ref.id, ...o });
    return true;
  } catch(err) {
    console.error("Add olympiad error:", err);
    return false;
  }
}

async function updateOlympiad(id, o) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "olympiads", id), o);
    const idx = cache.olympiads.findIndex(x => x.id === id);
    if(idx > -1) cache.olympiads[idx] = { id, ...o };
    return true;
  } catch(err) {
    console.error("Update olympiad error:", err);
    return false;
  }
}

async function deleteOlympiadData(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "olympiads", id));
    await deleteDoc(doc(db, "event_links", id)).catch(() => {});
    cache.olympiads = cache.olympiads.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete olympiad error:", err);
    return false;
  }
}

/*===== GALLERY CRUD =====*/
async function addGallery(g) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    g.createdAt = Date.now();
    const ref = await addDoc(collection(db, "gallery"), g);
    cache.gallery.unshift({ id: ref.id, ...g });
    return true;
  } catch(err) {
    console.error("Add gallery error:", err);
    return false;
  }
}

async function updateGallery(id, g) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "gallery", id), g);
    const idx = cache.gallery.findIndex(x => x.id === id);
    if(idx > -1) cache.gallery[idx] = { id, ...g };
    return true;
  } catch(err) {
    console.error("Update gallery error:", err);
    return false;
  }
}

async function deleteGalleryData(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "gallery", id));
    cache.gallery = cache.gallery.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete gallery error:", err);
    return false;
  }
}

/*===== NEWS CRUD =====*/
async function addNews(n) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    n.createdAt = Date.now();
    const ref = await addDoc(collection(db, "news"), n);
    cache.news.unshift({ id: ref.id, ...n });
    return true;
  } catch(err) {
    console.error("Add news error:", err);
    return false;
  }
}

async function updateNews(id, n) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "news", id), n);
    const idx = cache.news.findIndex(x => x.id === id);
    if(idx > -1) cache.news[idx] = { id, ...n };
    return true;
  } catch(err) {
    console.error("Update news error:", err);
    return false;
  }
}

async function deleteNewsData(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "news", id));
    cache.news = cache.news.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete news error:", err);
    return false;
  }
}

/*===== MESSAGES (Contact Form) =====*/
async function addMessage(m) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    m.createdAt = Date.now();
    m.read = false;
    await addDoc(collection(db, "messages"), m);
    return true;
  } catch(err) {
    console.error("Add message error:", err);
    return false;
  }
}

async function loadMessages() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "messages"), orderBy("createdAt", "desc")));
    cache.messages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.messages;
  } catch(err) {
    console.error("Load messages error:", err);
    return [];
  }
}

async function deleteMessage(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "messages", id));
    cache.messages = cache.messages.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete message error:", err);
    return false;
  }
}

/*===== REGISTRATIONS (event sign-ups — requires a logged-in, verified account) =====*/

/*===== REGISTRATION GUARDS =====*/
// Registration deadline is a plain date (yyyy-mm-dd): the event stays open through the end of that day.
function isRegDeadlinePassed(o) {
  if(!o || !o.deadline) return false;
  const m = String(o.deadline).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return false;
  return Date.now() > new Date(+m[1], +m[2]-1, +m[3], 23, 59, 59, 999).getTime();
}
function isRegOpen(o) {
  return !!(o && o.regEnabled && o.status !== 'past' && !isRegDeadlinePassed(o));
}
// Has this account already registered for this event? (matches by event title + account email)
// With a segment: only the SAME segment counts as a duplicate (one person may join several segments of one event).
async function alreadyRegistered(olympiadTitle, email, segment) {
  if(!olympiadTitle || !email) return false;
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  try {
    const snap = await getDocs(query(collection(window.firebaseDB, "registrations"), where("email", "==", email)));
    const t = String(olympiadTitle).trim().toLowerCase();
    const sg = String(segment || '').trim().toLowerCase();
    return snap.docs.some(x => String(x.data().olympiad || '').trim().toLowerCase() === t
      && (!sg || String(x.data().segment || '').trim().toLowerCase() === sg));
  } catch(err) { console.error("Duplicate check error:", err); return false; }
}

/* Automatic registration ID: TVR-XXXXXX (no confusing 0/O/1/I) */
function genRegCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  try {
    const b = new Uint8Array(6); (window.crypto || window.msCrypto).getRandomValues(b);
    for(let i = 0; i < 6; i++) out += A[b[i] % A.length];
  } catch(e) { for(let i = 0; i < 6; i++) out += A[Math.floor(Math.random() * A.length)]; }
  return 'TVR-' + out;
}
// Give every old registration (made before this feature) an ID. Admin-only, safe to run many times.
async function backfillRegCodes() {
  await waitForFirebase();
  const { doc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  const regs = (await loadRegistrations()) || [];
  const used = new Set(regs.map(r => r.regCode).filter(Boolean));
  const todo = regs.filter(r => !r.regCode);
  for(let i = 0; i < todo.length; i += 400) {
    const batch = writeBatch(db);
    todo.slice(i, i + 400).forEach(r => {
      let c; do { c = genRegCode(); } while(used.has(c));
      used.add(c); r.regCode = c;
      batch.update(doc(db, "registrations", r.id), { regCode: c });
    });
    await batch.commit();
  }
  return todo.length;
}

async function addRegistration(r) {
  await waitForFirebase();
  const { collection, doc, writeBatch, increment } = window.firebaseFunctions;
  const db = window.firebaseDB;
  r.createdAt = Date.now();
  r.approval = 'pending';           // every registration starts as pending; only an admin can approve / reject
  r.regCode = genRegCode();         // automatic registration ID shown to the user and in admin
  window.lastRegCode = r.regCode; window.lastRegList = []; window._sqRegs = null;
  const code = String(r.refCode || '').trim().toUpperCase();
  if(code) r.refCode = code; else delete r.refCode;
  const regRef = doc(collection(db, "registrations"));
  try {
    const batch = writeBatch(db);
    batch.set(regRef, r);
    // Campus Ambassador credit is NOT given here any more: the CA counter goes +1 only when an admin APPROVES the registration
    await batch.commit();
    return true;
  } catch(err) {
    console.error("Add registration error:", err);
    if(code) {
      // never lose a registration just because the CA credit failed: save it without the CA code
      try {
        delete r.refCode;
        await window.firebaseFunctions.setDoc(doc(db, "registrations", regRef.id), r);
        return true;
      } catch(e2) { console.error("Add registration retry error:", e2); }
    }
    return false;
  }
}

/*===== CAMPUS AMBASSADOR (CA) =====*/
// Is this a real, active Campus Ambassador code? -> { ok, name, institution }
async function caLookup(code) {
  code = String(code || '').trim().toUpperCase();
  if(!/^TV-[A-Z0-9]{6}$/.test(code)) return { ok: false };
  try {
    await waitForFirebase();
    const { doc, getDoc } = window.firebaseFunctions;
    const s = await getDoc(doc(window.firebaseDB, 'ca_codes', code));
    if(!s.exists() || s.data().active === false) return { ok: false };
    return { ok: true, code, name: s.data().name || '', institution: s.data().institution || '' };
  } catch(e) { return { ok: false, error: true }; }
}
// Reads the optional CA-code box of a registration form. '' = left empty, false = wrong code (a message was shown).
async function caReadInput(inputId) {
  const el = document.getElementById(inputId);
  const v = el ? el.value.trim().toUpperCase() : '';
  if(!v) return '';
  const r = await caLookup(v);
  if(r.ok) return r.code;
  toast("Campus Ambassador কোডটি সঠিক নয় — ঠিক করো অথবা ঘরটা খালি রাখো।", true);
  if(el) el.focus();
  return false;
}
function caFieldHtml(id) {
  return `<div class="cf-group"><label>Campus Ambassador code (optional)</label>
    <input class="cf-input ca-input" type="text" id="${id}" placeholder="TV-XXXXXX" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;">
    <div class="ca-status" style="font-size:.78rem;margin-top:5px;min-height:1em;"></div></div>`;
}
async function caCheckBox(el) {
  const st = el.parentNode.querySelector('.ca-status');
  const v = el.value.trim().toUpperCase();
  if(!st) return;
  if(!v) { st.textContent = ''; return; }
  const r = await caLookup(v);
  st.style.color = r.ok ? '#4ade80' : '#f87171';
  st.textContent = r.ok ? '✅ Campus Ambassador: ' + (r.name || v) + (r.institution ? ' · ' + r.institution : '') : '❌ এই কোডটি সঠিক নয়';
}
document.addEventListener('focusout', e => { if(e.target && e.target.classList && e.target.classList.contains('ca-input')) caCheckBox(e.target); });
// a CA's own invite link (…?ref=CODE) fills the box automatically, but only if that code really is a CA
(function() {
  let busy = false;
  const fill = async () => {
    if(busy) return;
    const boxes = Array.from(document.querySelectorAll('.ca-input')).filter(b => !b.dataset.caFilled && !b.value);
    if(!boxes.length) return;
    busy = true;
    try {
      const ref = localStorage.getItem('tvbd_ref') || '';
      const r = ref ? await caLookup(ref) : { ok: false };
      boxes.forEach(b => { b.dataset.caFilled = '1'; if(r.ok) { b.value = r.code; caCheckBox(b); } });
    } catch(e) {}
    busy = false;
  };
  const start = () => { fill(); new MutationObserver(fill).observe(document.body, { childList: true, subtree: true }); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
async function loadCaCodes() {
  try {
    await waitForFirebase();
    const { collection, getDocs } = window.firebaseFunctions;
    const snap = await getDocs(collection(window.firebaseDB, 'ca_codes'));
    return snap.docs.map(d => ({ code: d.id, ...d.data() }));
  } catch(e) { console.error('Load CA codes error:', e); return []; }
}
async function loadCaCounts() {
  try {
    await waitForFirebase();
    const { collection, getDocs } = window.firebaseFunctions;
    const snap = await getDocs(collection(window.firebaseDB, 'ca_counts'));
    const m = {}; snap.docs.forEach(d => { m[d.id] = d.data(); });
    return m;
  } catch(e) { console.error('Load CA counts error:', e); return {}; }
}
async function setCaStatus(code, data) {   // admin only
  try {
    await waitForFirebase();
    const { doc, setDoc, deleteDoc } = window.firebaseFunctions;
    if(data === null) await deleteDoc(doc(window.firebaseDB, 'ca_codes', code));
    else await setDoc(doc(window.firebaseDB, 'ca_codes', code), data, { merge: true });
    return true;
  } catch(e) { console.error('Set CA error:', e); return false; }
}

async function loadRegistrations() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "registrations"), orderBy("createdAt", "desc")));
    cache.registrations = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.registrations;
  } catch(err) {
    console.error("Load registrations error:", err);
    return [];
  }
}

/*===== REGISTRATION APPROVAL (admin) =====
   approval = 'pending' (default) | 'approved' | 'rejected'.
   For an event that has "admin approval required" switched on, only approved people can take its exam. */
// Campus Ambassador counter: counts only APPROVED registrations (+1 on approve, -1 when an approved one is un-approved / deleted)
function caEvKey(r) { return String(r.olympiad || 'event').replace(/[^A-Za-z0-9 _-]/g, '_').slice(0, 60) || 'event'; }
function caDeltaFor(r, status) {
  const code = String(r.refCode || '').trim().toUpperCase();
  if(!code) return null;
  const was = r.approval === 'approved', now = status === 'approved';
  if(was === now) return null;
  return { code, d: now ? 1 : -1, ev: caEvKey(r) };
}
function caApplyDeltas(batch, deltas) {
  const { doc, increment } = window.firebaseFunctions;
  const db = window.firebaseDB, byCode = {};
  deltas.filter(Boolean).forEach(x => {
    const o = byCode[x.code] = byCode[x.code] || { d: 0, ev: {} };
    o.d += x.d; o.ev[x.ev] = (o.ev[x.ev] || 0) + x.d;
  });
  Object.keys(byCode).forEach(code => {
    const o = byCode[code]; if(!o.d) return;
    const byEvent = {}; Object.keys(o.ev).forEach(k => { if(o.ev[k]) byEvent[k] = increment(o.ev[k]); });
    batch.set(doc(db, "ca_counts", code), { count: increment(o.d), lastAt: Date.now(), byEvent }, { merge: true });
  });
}
async function setRegistrationApproval(id, status) {
  await waitForFirebase();
  const { doc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const r = (cache.registrations || []).find(x => x.id === id);
    const batch = writeBatch(db);
    batch.update(doc(db, "registrations", id), { approval: status, approvalAt: Date.now() });
    if(r) caApplyDeltas(batch, [caDeltaFor(r, status)]);
    await batch.commit();
    if(r) { r.approval = status; r.approvalAt = Date.now(); }
    return true;
  } catch(err) { console.error("Set approval error:", err); return false; }
}

async function setRegistrationsApproval(ids, status) {
  await waitForFirebase();
  const { doc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const regs = cache.registrations || [];
    for(let i = 0; i < ids.length; i += 200) {
      const part = ids.slice(i, i + 200), batch = writeBatch(db), deltas = [];
      part.forEach(id => {
        batch.update(doc(db, "registrations", id), { approval: status, approvalAt: Date.now() });
        const r = regs.find(x => x.id === id); if(r) deltas.push(caDeltaFor(r, status));
      });
      caApplyDeltas(batch, deltas);
      await batch.commit();
      regs.forEach(r => { if(part.includes(r.id)) { r.approval = status; r.approvalAt = Date.now(); } });
    }
    return true;
  } catch(err) { console.error("Bulk approval error:", err); return false; }
}

// Admin: rebuild every CA counter from the real data (approved registrations only)
async function recountCaFromApproved() {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const regs = await loadRegistrations();
    const cas = await loadCaCodes();
    const m = {};
    cas.forEach(c => { m[c.code] = { count: 0, byEvent: {} }; });
    regs.forEach(r => {
      const c = String(r.refCode || '').trim().toUpperCase();
      if(!c || r.approval !== 'approved') return;
      m[c] = m[c] || { count: 0, byEvent: {} };
      m[c].count++; const k = caEvKey(r); m[c].byEvent[k] = (m[c].byEvent[k] || 0) + 1;
    });
    for(const code of Object.keys(m)) await setDoc(doc(db, "ca_counts", code), { count: m[code].count, byEvent: m[code].byEvent, lastAt: Date.now() });
    return Object.keys(m).length;
  } catch(err) { console.error("CA recount error:", err); return -1; }
}

async function deleteRegistration(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const rr = (cache.registrations || []).find(x => x.id === id);
    if(rr && rr.approval === 'approved' && rr.refCode) {
      const bt = window.firebaseFunctions.writeBatch(db);
      bt.delete(doc(db, "registrations", id));
      caApplyDeltas(bt, [caDeltaFor(rr, 'rejected')]);
      await bt.commit();
    } else await deleteDoc(doc(db, "registrations", id));
    cache.registrations = cache.registrations.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete registration error:", err);
    return false;
  }
}

// Participant Dashboard: fetch a participant's own event registrations by email
// ("My Events"). Sorted client-side (newest first) to avoid needing a composite index.
async function getRegistrationsByEmail(email) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "registrations"), where("email", "==", email)));
    const regs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    regs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return regs;
  } catch(err) {
    console.error("Get registrations by email error:", err);
    return [];
  }
}

/*===== IMGBB IMAGE UPLOAD =====*/
async function uploadToImgBB(file) {
  const key = window.IMGBB_KEY;
  const formData = new FormData();
  formData.append('image', file);

  try {
    const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if(data.success) {
      return { success: true, url: data.data.url };
    } else {
      return { success: false, error: "Upload failed" };
    }
  } catch(err) {
    console.error("ImgBB upload error:", err);
    return { success: false, error: err.message };
  }
}

/*===== REGISTRATION SETTINGS (Google Form Link) =====*/
async function getRegistrationSettings() {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDoc(doc(db, "settings", "registration"));
    if(snap.exists()) {
      return snap.data();
    }
    return {
      title: "",
      description: "",
      formLink: "",
      deadline: "",
      active: false
    };
  } catch(err) {
    console.error("Get reg settings error:", err);
    return { title: "", description: "", formLink: "", deadline: "", active: false };
  }
}

async function updateRegistrationSettings(data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await setDoc(doc(db, "settings", "registration"), data);
    return true;
  } catch(err) {
    console.error("Update reg settings error:", err);
    return false;
  }
}

/*===== INIT ON LOAD =====*/
document.addEventListener('DOMContentLoaded', () => {
  loadAllData();
});
/*===== POPUP NOTICE SETTINGS =====*/
async function getPopupSettings() {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDoc(doc(db, "settings", "popup"));
    if(snap.exists()) {
      return snap.data();
    }
    return {
      active: false,
      title: "Important Notice",
      message: "Campus Ambassador Registration - Only 1 Day Left!",
      buttonText: "Apply Now",
      buttonLink: "",
      deadline: "",
      showNoticeBar: true,
      noticeBarText: "Registration is Open Now!"
    };
  } catch(err) {
    console.error("Get popup settings error:", err);
    return { active: false, title: "", message: "", buttonText: "", buttonLink: "", deadline: "", showNoticeBar: false, noticeBarText: "" };
  }
}

async function updatePopupSettings(data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await setDoc(doc(db, "settings", "popup"), data);
    return true;
  } catch(err) {
    console.error("Update popup settings error:", err);
    return false;
  }
}
/*===== CERTIFICATE FUNCTIONS =====*/

// Get all certificates
async function loadCertificates() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "certificates"), orderBy("createdAt", "desc")));
    cache.certificates = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.certificates;
  } catch(err) {
    console.error("Load certificates error:", err);
    return [];
  }
}

function getCertificates() {
  return cache.certificates || [];
}

// Participant Dashboard: fetch a participant's own certificates by email ("My Certificates").
// Only certificates that were issued with an email attached will show up this way —
// older ones (or ones added without an email) still work via verify.html + Certificate ID.
async function getCertificatesByEmail(email) {
  await waitForFirebase();
  const { collection, getDocs, getDoc, doc, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  const em = String(email || '').trim().toLowerCase();
  try {
    // owners are kept in a PRIVATE collection (certificate_owners); the certificates themselves are public
    const ownSnap = await getDocs(query(collection(db, "certificate_owners"), where("email", "==", em)));
    const found = await Promise.all(ownSnap.docs.map(async o => {
      const c = await getDoc(doc(db, "certificates", o.id));
      return c.exists() ? { id: c.id, ...c.data() } : null;
    }));
    let certs = found.filter(Boolean);

    // older certificates that still carry the email inside the public document (until migrated)
    try {
      const legacy = await getDocs(query(collection(db, "certificates"), where("email", "==", em)));
      legacy.docs.forEach(d => { if(!certs.some(c => c.id === d.id)) certs.push({ id: d.id, ...d.data() }); });
    } catch(e) { /* ignore */ }

    certs = certs.map(c => { const x = { ...c }; delete x.email; return x; });
    certs.sort((a, b) => String(b.issueDate || '').localeCompare(String(a.issueDate || '')));
    return certs;
  } catch(err) {
    console.error("Get certificates by email error:", err);
    return [];
  }
}

/*===== PUBLIC VERIFY RECORDS (cert_public) =====
   The verify page must not be able to LIST all certificates. Each certificate is therefore also stored as
   cert_public/{CERTID}__{hash of the normalised name}. Rules allow single-document reads but no listing, so
   a visitor has to know BOTH the Certificate ID and the exact name to fetch anything. */
function certNorm(v) { return String(v || '').normalize('NFC').toLowerCase().replace(/[.,\-_'"]/g, ' ').replace(/\s+/g, ' ').trim(); }
async function certKey(certId, name) {
  const data = new TextEncoder().encode(certNorm(name));
  const buf = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
  return String(certId || '').trim().toUpperCase() + '__' + hex;
}
async function certPublicRef(certId, name) {
  const { doc } = window.firebaseFunctions;
  return doc(window.firebaseDB, "cert_public", await certKey(certId, name));
}
function certPublicData(c) { const x = { ...c }; delete x.email; delete x.id; return x; }
async function publishCertPublic(c) {
  const { setDoc } = window.firebaseFunctions;
  await setDoc(await certPublicRef(c.certId, c.name), certPublicData(c));
}
async function removeCertPublic(c) {
  if(!c || !c.certId) return;
  const { deleteDoc } = window.firebaseFunctions;
  try { await deleteDoc(await certPublicRef(c.certId, c.name)); } catch(e) {}
}
// Verify page: needs the exact ID + name. Returns the certificate or null.
async function getCertificateVerified(certId, name) {
  await waitForFirebase();
  const { getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(await certPublicRef(certId, name));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch(err) { console.error("Verify certificate error:", err); return null; }
}
// Admin, one-time: build cert_public for every existing certificate
async function syncAllCertificatesPublic() {
  await waitForFirebase();
  const { collection, getDocs, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "certificates"));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.certId && c.name);
    for(let i = 0; i < list.length; i += 400) {
      const batch = writeBatch(db);
      for(const c of list.slice(i, i + 400)) batch.set(await certPublicRef(c.certId, c.name), certPublicData(c));
      await batch.commit();
    }
    return list.length;
  } catch(err) { console.error("Sync cert_public error:", err); return -1; }
}

// Get single certificate by Certificate ID (not Firestore ID)
async function getCertificateById(certId) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    // First try from cache
    if(cache.certificates) {
      const found = cache.certificates.find(c => c.certId === certId);
      if(found) return found;
    }
    
    // Fetch from Firestore
    const snap = await getDocs(collection(db, "certificates"));
    let result = null;
    snap.forEach(doc => {
      const data = doc.data();
      if(data.certId === certId) {
        result = { id: doc.id, ...data };
      }
    });
    return result;
  } catch(err) {
    console.error("Get certificate error:", err);
    return null;
  }
}

// Add certificate
async function addCertificate(cert) {
  await waitForFirebase();
  const { collection, addDoc, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    // Check if Certificate ID already exists
    const snap = await getDocs(collection(db, "certificates"));
    let exists = false;
    snap.forEach(doc => {
      if(doc.data().certId === cert.certId) exists = true;
    });
    
    if(exists) {
      return { success: false, error: "Certificate ID already exists!" };
    }
    
    // the participant's email must never sit in the public certificate document
    const email = String(cert.email || '').trim().toLowerCase();
    const pub = { ...cert }; delete pub.email;
    pub.createdAt = Date.now();
    pub.status = "Verified";
    const ref = await addDoc(collection(db, "certificates"), pub);
    if(email) {
      const { doc, setDoc } = window.firebaseFunctions;
      await setDoc(doc(db, "certificate_owners", ref.id), { email, certId: pub.certId, createdAt: Date.now() });
      cache.certOwners = cache.certOwners || {};
      cache.certOwners[ref.id] = email;
    }

    if(!cache.certificates) cache.certificates = [];
    cache.certificates.unshift({ id: ref.id, ...pub });
    try { await publishCertPublic(pub); } catch(e) { console.warn('cert_public sync failed', e); }
    
    return { success: true, id: ref.id };
  } catch(err) {
    console.error("Add certificate error:", err);
    return { success: false, error: err.message };
  }
}

/*===== PARTICIPANTS' GROUP LINK (private to registered participants) =====
   The link is NOT stored in the public olympiads document. It lives in event_links/{eventId}
   and is readable only by admins and by people who have a registration_index/{eventId}_{uid}
   record (created automatically when they register / when they open their dashboard). */
async function ensureRegistered(eventId, uid) {
  if(!eventId || !uid) return false;
  await waitForFirebase();
  const { doc, getDoc, setDoc } = window.firebaseFunctions;
  const ref = doc(window.firebaseDB, "registration_index", eventId + '_' + uid);
  try {
    const snap = await getDoc(ref);
    if(snap.exists()) return true;
    await setDoc(ref, { eventId, uid, at: Date.now() });
    return true;
  } catch(err) { return false; }
}

async function getEventLink(eventId) {
  if(!eventId) return '';
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "event_links", eventId));
    return snap.exists() ? (snap.data().url || '') : '';
  } catch(err) { return ''; }
}

async function getEventLinks(eventId) {   // { url, segUrls:{segment:url} }
  const none = { url: '', segUrls: {} };
  if(!eventId) return none;
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "event_links", eventId));
    if(!snap.exists()) return none;
    const d = snap.data();
    return { url: d.url || '', segUrls: (d.segUrls && typeof d.segUrls === 'object') ? d.segUrls : {} };
  } catch(err) { return none; }
}

async function saveEventLink(eventId, url, segUrls) {
  await waitForFirebase();
  const { doc, setDoc, deleteDoc } = window.firebaseFunctions;
  const ref = doc(window.firebaseDB, "event_links", eventId);
  const clean = {}; Object.keys(segUrls || {}).forEach(k => { const v = String(segUrls[k] || '').trim(); if(v) clean[k] = v; });
  try {
    if(url || Object.keys(clean).length) await setDoc(ref, { url: url || '', segUrls: clean, updatedAt: Date.now() });
    else await deleteDoc(ref).catch(() => {});
    return true;
  } catch(err) { console.error("Save event link error:", err); return false; }
}

// Per-segment confirmation message + group link block for one event.
// segs = segments the person registered for ([''] when the event has none). showLinks=false hides links (waiting for approval).
async function segInfoHtml(o, segs, showLinks, dark) {
  const list = (segs && segs.length ? segs : ['']).map(x => String(x || '').trim());
  const L = showLinks ? await getEventLinks(o.id) : { url: '', segUrls: {} };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const msgs = o.segMsg || {}, seen = {}; let html = '';
  list.forEach(sg => {
    const msg = sg ? String(msgs[sg] || '').trim() : '';
    const link = String(L.segUrls[sg] || L.url || '').trim();
    const showLink = showLinks && link && !seen[link];
    if(showLink) seen[link] = 1;
    if(!msg && !showLink) return;
    html += '<div style="margin-top:12px;">'
      + (list.length > 1 && sg ? '<div style="font-size:.78rem;font-weight:700;margin-bottom:4px;">' + esc(sg) + '</div>' : '')
      + (msg ? '<div style="font-size:.85rem;white-space:pre-line;line-height:1.6;text-align:left;border:1px solid rgba(148,163,184,.35);border-radius:12px;padding:10px 12px;' + (dark ? 'color:#fff;background:rgba(255,255,255,.1);' : '') + '">' + esc(msg) + '</div>' : '')
      + (showLink ? groupLinkHtml(link, dark) : '') + '</div>';
  });
  return html;
}

// A green, clickable "Join Group" block (dark = for use on the dark My Events cards)
function groupLinkHtml(url, dark) {
  const u = String(url || '').trim();
  if(!/^https?:\/\//i.test(u)) return '';
  const safe = u.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  return `<div style="margin-top:14px;text-align:center;">
    <div style="font-size:.82rem;color:${dark ? 'rgba(255,255,255,.85)' : 'var(--muted)'};margin-bottom:8px;">👥 অংশগ্রহণকারীদের গ্রুপে যোগ দিন</div>
    <a href="${safe}" target="_blank" rel="noopener noreferrer" style="display:block;background:#16a34a;color:#fff;font-weight:800;font-size:.95rem;padding:13px 26px;border-radius:999px;text-decoration:none;">Join Group</a>
    <div style="margin-top:8px;word-break:break-all;"><a href="${safe}" target="_blank" rel="noopener noreferrer" style="color:${dark ? '#86efac' : '#16a34a'};font-size:.8rem;text-decoration:underline;">${safe}</a></div>
  </div>`;
}

/*===== RESULTS, RANKING & LEADERBOARD =====
   publishQuizResults() ranks every GRADED submission of a quiz (highest score first, faster time
   breaks a tie; equal score + equal time share a rank) and
   - writes rank / position / resultPublished onto each person's own submission
     (so a participant sees their score + rank on their dashboard), and
   - writes a public quiz_results/{quizId} document with only the top N names (the leaderboard). */
function rkPosition(rank) {
  return rank === 1 ? 'Champion' : rank === 2 ? '1st Runner Up' : rank === 3 ? '2nd Runner Up' : '';
}

async function publishQuizResults(quizId, opts) {
  opts = opts || {};
  const topN = Math.max(1, Math.min(100, parseInt(opts.topN, 10) || 10));
  await waitForFirebase();
  const { collection, getDocs, query, where, writeBatch, doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const quiz = (await loadQuizzes()).find(q => q.id === quizId);
    if(!quiz) return { success: false, error: 'Quiz not found' };

    const snap = await getDocs(query(collection(db, "quiz_submissions"), where("quizId", "==", quizId)));
    const all = snap.docs.map(d => ({ ref: d.ref, ...d.data() }));
    const graded = all.filter(s => s.totalScore != null);
    const ungraded = all.length - graded.length;
    if(!graded.length) return { success: false, error: 'গ্রেড করা কোনো সাবমিশন নেই — আগে ⚡ MCQ অটো-গ্রেড ও লিখিত উত্তরের নম্বর দিন।' };

    // segment of each person (from their registration for the event(s) linked to this quiz)
    const segOf = {};
    if(opts.bySegment) {
      try {
        if(typeof loadAllData === 'function') await loadAllData();
        const titles = (typeof getOlympiads === 'function' ? getOlympiads() : [])
          .filter(o => o.quizId === quizId || Object.values(o.segQuiz || {}).includes(quizId)).map(o => String(o.title || '').trim().toLowerCase());
        (await loadRegistrations()).forEach(r => {
          if(titles.includes(String(r.olympiad || '').trim().toLowerCase())) segOf[String(r.email || '').trim().toLowerCase()] = r.segment || '';
        });
      } catch(e) { console.warn('Segments unavailable, ranking everyone together', e); }
    }

    const groups = {};
    graded.forEach(s => {
      const seg = opts.bySegment ? (segOf[String(s.email || '').trim().toLowerCase()] || '') : '';
      s._seg = seg; (groups[seg] = groups[seg] || []).push(s);
    });
    const publicGroups = [];
    Object.keys(groups).sort().forEach(seg => {
      const g = groups[seg];
      g.sort((a, b) => (b.totalScore - a.totalScore) || ((a.timeTakenSeconds ?? 1e12) - (b.timeTakenSeconds ?? 1e12)));
      let rank = 0, prev = null;
      g.forEach((s, i) => {
        const key = s.totalScore + '|' + (s.timeTakenSeconds ?? '');
        if(key !== prev) { rank = i + 1; prev = key; }
        s._rank = rank; s._of = g.length;
      });
      publicGroups.push({
        segment: seg, participants: g.length,
        entries: g.filter(s => s._rank <= topN).map(s => ({
          rank: s._rank, name: s.name || '', score: s.totalScore, possible: s.totalPossible || 0,
          percent: s.totalPossible ? Math.round(s.totalScore / s.totalPossible * 100) : 0
        }))
      });
    });

    const now = Date.now();
    for(let i = 0; i < graded.length; i += 400) {
      const batch = writeBatch(db);
      graded.slice(i, i + 400).forEach(s => {
        batch.update(s.ref, {
          resultPublished: true, rank: s._rank, rankOf: s._of, segment: s._seg || '',
          position: rkPosition(s._rank), publishedAt: now,
          percent: s.totalPossible ? Math.round(s.totalScore / s.totalPossible * 100) : 0
        });
      });
      await batch.commit();
    }

    await setDoc(doc(db, "quiz_results", quizId), {
      quizId, title: quiz.title || '', publishedAt: now, topN,
      participants: graded.length, ungraded, groups: publicGroups
    });
    if(typeof loadQuizSubmissions === 'function') await loadQuizSubmissions();
    return { success: true, ranked: graded.length, ungraded };
  } catch(err) {
    console.error("Publish results error:", err);
    return { success: false, error: err.message };
  }
}

async function unpublishQuizResults(quizId) {
  await waitForFirebase();
  const { collection, getDocs, query, where, writeBatch, doc, deleteDoc, deleteField } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "quiz_submissions"), where("quizId", "==", quizId)));
    const docs = snap.docs.filter(d => d.data().resultPublished);
    for(let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach(d => batch.update(d.ref, {
        resultPublished: false, rank: deleteField(), rankOf: deleteField(), segment: deleteField(),
        position: deleteField(), publishedAt: deleteField(), percent: deleteField()
      }));
      await batch.commit();
    }
    await deleteDoc(doc(db, "quiz_results", quizId)).catch(() => {});
    if(typeof loadQuizSubmissions === 'function') await loadQuizSubmissions();
    return { success: true, cleared: docs.length };
  } catch(err) {
    console.error("Unpublish results error:", err);
    return { success: false, error: err.message };
  }
}

async function getQuizResultsDoc(quizId) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "quiz_results", quizId));
    return snap.exists() ? snap.data() : null;
  } catch(err) { return null; }
}

async function loadPublishedResults() {
  await waitForFirebase();
  const { collection, getDocs } = window.firebaseFunctions;
  try {
    const snap = await getDocs(collection(window.firebaseDB, "quiz_results"));
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
  } catch(err) {
    console.error("Load published results error:", err);
    return null;
  }
}

// The leaderboard table (used by the Results page and by the dashboard). hl = { rank, name } to highlight "me".
function resultsBoardHtml(res, hl) {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if(!res || !(res.groups || []).length) return '<p style="color:var(--muted);font-size:.88rem;">—</p>';
  const medal = r => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : '';
  const th = 'padding:8px 6px;font-size:.72rem;text-transform:uppercase;letter-spacing:.5px;color:var(--muted);border-bottom:1px solid var(--bdr);';
  return res.groups.map(g => `
    <div style="margin-bottom:18px;">
      ${g.segment ? `<div style="font-weight:800;font-size:.95rem;margin:6px 0;color:var(--txt);">${esc(g.segment)}</div>` : ''}
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr>
          <th style="${th}text-align:left;width:70px;">Rank</th>
          <th style="${th}text-align:left;">Name</th>
          <th style="${th}text-align:right;">Score</th>
        </tr></thead>
        <tbody>${(g.entries || []).map(e => {
          const me = hl && hl.rank === e.rank && String(hl.name || '').trim() === String(e.name || '').trim();
          return `<tr style="${me ? 'background:rgba(37,99,235,.18);' : ''}">
            <td style="padding:10px 6px;border-bottom:1px solid var(--bdr);font-weight:800;">${medal(e.rank)} ${e.rank}</td>
            <td style="padding:10px 6px;border-bottom:1px solid var(--bdr);color:var(--txt);">${esc(e.name)}</td>
            <td style="padding:10px 6px;border-bottom:1px solid var(--bdr);text-align:right;font-weight:700;color:var(--blue-br);">${esc(e.score)}/${esc(e.possible)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`).join('');
}

/*===== CERTIFICATE OWNERS (private emails) =====*/
async function loadCertificateOwners() {
  await waitForFirebase();
  const { collection, getDocs } = window.firebaseFunctions;
  try {
    const snap = await getDocs(collection(window.firebaseDB, "certificate_owners"));
    const map = {};
    snap.docs.forEach(d => { map[d.id] = d.data().email || ''; });
    cache.certOwners = map;
  } catch(err) {
    console.error("Load certificate owners error:", err);
    cache.certOwners = cache.certOwners || {};
  }
  return cache.certOwners;
}
function getCertificateOwnerEmail(id) { return (cache.certOwners || {})[id] || ''; }

// One-time clean-up: move emails out of public certificate documents into certificate_owners
async function migrateCertificateEmails() {
  await waitForFirebase();
  const { collection, getDocs, doc, writeBatch, deleteField } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "certificates"));
    const todo = snap.docs.filter(d => Object.prototype.hasOwnProperty.call(d.data(), 'email'));
    for(let i = 0; i < todo.length; i += 200) {
      const batch = writeBatch(db);
      todo.slice(i, i + 200).forEach(d => {
        const data = d.data();
        const email = String(data.email || '').trim().toLowerCase();
        if(email) batch.set(doc(db, "certificate_owners", d.id), { email, certId: data.certId || '', createdAt: Date.now() });
        batch.update(d.ref, { email: deleteField() });
      });
      await batch.commit();
    }
    await loadCertificates();
    return todo.length;
  } catch(err) {
    console.error("Migrate certificate emails error:", err);
    return -1;
  }
}

/*===== CERTIFICATE TEMPLATES =====
   settings/certTemplate           = default design (used by every event without its own)
   settings/certTpl_<eventId>      = design made for one specific event */
function certTplDocId(eventId) { return eventId ? 'certTpl_' + eventId : 'certTemplate'; }

async function loadCertTemplate(force, eventId) {
  const key = certTplDocId(eventId);
  cache.certTemplates = cache.certTemplates || {};
  if(!force && key in cache.certTemplates) return cache.certTemplates[key];
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "settings", key));
    cache.certTemplates[key] = snap.exists() ? snap.data() : null;
  } catch(err) {
    console.error("Load cert template error:", err);
    if(!(key in cache.certTemplates)) cache.certTemplates[key] = null;
  }
  return cache.certTemplates[key];
}
async function saveCertTemplate(cfg, eventId) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  try {
    const data = { ...cfg, updatedAt: Date.now() };
    await setDoc(doc(window.firebaseDB, "settings", certTplDocId(eventId)), data);
    cache.certTemplates = cache.certTemplates || {};
    cache.certTemplates[certTplDocId(eventId)] = data;
    return true;
  } catch(err) { console.error("Save cert template error:", err); return false; }
}
async function removeCertTemplate(eventId) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  try {
    await deleteDoc(doc(window.firebaseDB, "settings", certTplDocId(eventId)));
    cache.certTemplates = cache.certTemplates || {};
    cache.certTemplates[certTplDocId(eventId)] = null;
    return true;
  } catch(err) { console.error("Remove cert template error:", err); return false; }
}

/*===== ADMIN ACTIVITY LOG (read by the main admin only) =====*/
async function loadAdminLogs(max) {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy, limit } = window.firebaseFunctions;
  try {
    const snap = await getDocs(query(collection(window.firebaseDB, "admin_logs"), orderBy("at", "desc"), limit(max || 300)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(err) {
    console.error("Load admin logs error:", err);
    return [];
  }
}
async function deleteOldAdminLogs(beforeTs) {
  await waitForFirebase();
  const { collection, getDocs, query, where, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "admin_logs"), where("at", "<", beforeTs)));
    const docs = snap.docs;
    for(let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
      await batch.commit();
    }
    return docs.length;
  } catch(err) {
    console.error("Delete old admin logs error:", err);
    return -1;
  }
}

// Add many certificates at once (one read of existing IDs, then batched writes)
async function addCertificatesBulk(list) {
  await waitForFirebase();
  const { collection, getDocs, doc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "certificates"));
    const taken = new Set();
    snap.forEach(d => taken.add(String(d.data().certId || '').toUpperCase()));
    const clash = list.find(c => taken.has(String(c.certId).toUpperCase()));
    if(clash) return { success: false, error: `Certificate ID ${clash.certId} already exists!` };

    const added = [];
    cache.certOwners = cache.certOwners || {};
    const pubJobs = [];
    for(let i = 0; i < list.length; i += 150) {          // 3 writes per certificate -> 450 per batch
      const batch = writeBatch(db);
      pubJobs.length = 0;
      list.slice(i, i + 150).forEach(c => {
        const email = String(c.email || '').trim().toLowerCase();
        const pub = { ...c }; delete pub.email;            // email is stored privately, never in the public document
        const ref = doc(collection(db, "certificates"));
        const data = { ...pub, createdAt: Date.now(), status: "Verified" };
        batch.set(ref, data);
        pubJobs.push([data]);
        if(email) {
          batch.set(doc(db, "certificate_owners", ref.id), { email, certId: pub.certId, createdAt: Date.now() });
          cache.certOwners[ref.id] = email;
        }
        added.push({ id: ref.id, ...data });
      });
      for(const [data] of pubJobs) batch.set(await certPublicRef(data.certId, data.name), certPublicData(data));
      await batch.commit();
    }
    cache.certificates = [...added.reverse(), ...(cache.certificates || [])];
    return { success: true, count: added.length };
  } catch(err) {
    console.error("Bulk add certificates error:", err);
    return { success: false, error: err.message };
  }
}

// Update certificate
async function updateCertificate(id, cert) {
  await waitForFirebase();
  const { doc, updateDoc, setDoc, deleteDoc, deleteField } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const email = String(cert.email || '').trim().toLowerCase();
    const pub = { ...cert }; delete pub.email;
    pub.updatedAt = Date.now();
    // email: deleteField() also scrubs any old public copy of the email
    await updateDoc(doc(db, "certificates", id), { ...pub, email: deleteField() });
    try {
      const old = (cache.certificates || []).find(x => x.id === id);
      if(old) await removeCertPublic(old);
      const merged = { ...(old || {}), ...pub }; delete merged.id;
      await publishCertPublic(merged);
    } catch(e) { console.warn('cert_public sync failed', e); }

    cache.certOwners = cache.certOwners || {};
    if(email) {
      await setDoc(doc(db, "certificate_owners", id), { email, certId: pub.certId || '', createdAt: Date.now() });
      cache.certOwners[id] = email;
    } else {
      await deleteDoc(doc(db, "certificate_owners", id)).catch(() => {});
      delete cache.certOwners[id];
    }
    
    if(cache.certificates) {
      const idx = cache.certificates.findIndex(x => x.id === id);
      if(idx > -1) cache.certificates[idx] = { id, ...pub };
    }
    
    return { success: true };
  } catch(err) {
    console.error("Update certificate error:", err);
    return { success: false, error: err.message };
  }
}

// Delete certificate
async function deleteCertificate(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const old = (cache.certificates || []).find(x => x.id === id);
    if(old) await removeCertPublic(old);
    await deleteDoc(doc(db, "certificates", id));
    await deleteDoc(doc(db, "certificate_owners", id)).catch(() => {});
    if(cache.certOwners) delete cache.certOwners[id];
    if(cache.certificates) {
      cache.certificates = cache.certificates.filter(x => x.id !== id);
    }
    return true;
  } catch(err) {
    console.error("Delete certificate error:", err);
    return false;
  }
}
/*===== TEAM FUNCTIONS =====*/

// Load all team members
async function loadTeam() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "team"), orderBy("order", "asc")));
    cache.team = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.team;
  } catch(err) {
    console.error("Load team error:", err);
    // Fallback: load without orderBy if error
    try {
      const snap = await getDocs(collection(db, "team"));
      cache.team = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort manually by order
      cache.team.sort((a, b) => (a.order || 999) - (b.order || 999));
      return cache.team;
    } catch(e) {
      console.error("Fallback load error:", e);
      return [];
    }
  }
}

function getTeam() {
  return cache.team || [];
}

// Add team member
async function addTeamMember(member) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    member.createdAt = Date.now();
    const ref = await addDoc(collection(db, "team"), member);
    if(!cache.team) cache.team = [];
    cache.team.push({ id: ref.id, ...member });
    // Sort by order
    cache.team.sort((a, b) => (a.order || 999) - (b.order || 999));
    return true;
  } catch(err) {
    console.error("Add team error:", err);
    return false;
  }
}

// Update team member
async function updateTeamMember(id, member) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    member.updatedAt = Date.now();
    await updateDoc(doc(db, "team", id), member);
    if(cache.team) {
      const idx = cache.team.findIndex(x => x.id === id);
      if(idx > -1) cache.team[idx] = { id, ...member };
      cache.team.sort((a, b) => (a.order || 999) - (b.order || 999));
    }
    return true;
  } catch(err) {
    console.error("Update team error:", err);
    return false;
  }
}

// Delete team member
async function deleteTeamMember(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "team", id));
    if(cache.team) {
      cache.team = cache.team.filter(x => x.id !== id);
    }
    return true;
  } catch(err) {
    console.error("Delete team error:", err);
    return false;
  }
}

/*===== NETWORK PAGES (Our Network section on homepage) =====*/

// Load all network pages
async function loadNetworkPages() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "networkPages"), orderBy("order", "asc")));
    cache.networkPages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.networkPages;
  } catch(err) {
    console.error("Load network pages error:", err);
    try {
      const snap = await getDocs(collection(db, "networkPages"));
      cache.networkPages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      cache.networkPages.sort((a, b) => (a.order || 999) - (b.order || 999));
      return cache.networkPages;
    } catch(e) {
      console.error("Fallback load error:", e);
      return [];
    }
  }
}

function getNetworkPages() {
  return cache.networkPages || [];
}

// Add network page
async function addNetworkPage(page) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    page.createdAt = Date.now();
    const ref = await addDoc(collection(db, "networkPages"), page);
    if(!cache.networkPages) cache.networkPages = [];
    cache.networkPages.push({ id: ref.id, ...page });
    cache.networkPages.sort((a, b) => (a.order || 999) - (b.order || 999));
    return true;
  } catch(err) {
    console.error("Add network page error:", err);
    return false;
  }
}

// Update network page
async function updateNetworkPage(id, page) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    page.updatedAt = Date.now();
    await updateDoc(doc(db, "networkPages", id), page);
    if(cache.networkPages) {
      const idx = cache.networkPages.findIndex(x => x.id === id);
      if(idx > -1) cache.networkPages[idx] = { id, ...page };
      cache.networkPages.sort((a, b) => (a.order || 999) - (b.order || 999));
    }
    return true;
  } catch(err) {
    console.error("Update network page error:", err);
    return false;
  }
}

// Delete network page
async function deleteNetworkPage(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "networkPages", id));
    if(cache.networkPages) {
      cache.networkPages = cache.networkPages.filter(x => x.id !== id);
    }
    return true;
  } catch(err) {
    console.error("Delete network page error:", err);
    return false;
  }
}

// Load all quizzes
async function loadQuizzes() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "quizzes"), orderBy("createdAt", "desc")));
    cache.quizzes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.quizzes;
  } catch(err) {
    console.error("Load quizzes error:", err);
    cache.quizzes = cache.quizzes || [];
    return cache.quizzes;
  }
}
function getQuizzes() { return cache.quizzes || []; }

// Participant Dashboard: fetch a participant's own quiz results by email.
// Sorted client-side (newest first) to avoid needing a composite index.
async function getQuizSubmissionsByEmail(email) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "quiz_submissions"), where("email", "==", email)));
    const results = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    results.sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
    return results;
  } catch (err) {
    console.error("Get quiz submissions by email error:", err);
    return [];
  }
}
function getPublishedQuizzes() { return (cache.quizzes || []).filter(q => q.status === 'published'); }

// Deterministic submission ID: one document per (quiz, email) pair.
function qzMakeSubId(quizId, email) {
  const clean = (email || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'noemail';
  return `${quizId}__${clean}`;
}

// Is a quiz currently open based on its optional start/end schedule?
function getQuizAvailability(quiz) {
  const now = Date.now();
  if (quiz.startAt && now < quiz.startAt) {
    return { open: false, reason: 'not_started', at: quiz.startAt };
  }
  if (quiz.endAt && now > quiz.endAt) {
    return { open: false, reason: 'ended', at: quiz.endAt };
  }
  return { open: true, reason: 'ok' };
}

// Local (device-level) guard — instant, no network needed.
function hasLocalQuizAttempt(quizId) {
  try { return !!localStorage.getItem('tvbd_quiz_done_' + quizId); } catch (e) { return false; }
}
function markLocalQuizAttempt(quizId) {
  try { localStorage.setItem('tvbd_quiz_done_' + quizId, String(Date.now())); } catch (e) {}
}

// Best-effort server-side guard (email-level, works across devices).
async function hasAlreadyAttemptedQuiz(quizId, email) {
  if (hasLocalQuizAttempt(quizId)) return true;
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const id = qzMakeSubId(quizId, email);
    const d = await getDoc(doc(db, "quiz_submissions", id));
    return d.exists();
  } catch (err) {
    return false;
  }
}

async function getQuizById(id) {
  if(cache.quizzes) {
    const found = cache.quizzes.find(q => q.id === id);
    if(found) return found;
  }
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const d = await getDoc(doc(db, "quizzes", id));
    if(d.exists()) return { id: d.id, ...d.data() };
    return null;
  } catch(err) {
    console.error("Get quiz error:", err);
    return null;
  }
}

/*===== SECURE QUIZZES =====
   A "secure" quiz keeps its questions in the public quizzes document WITHOUT the correct
   answers. The answers live in quiz_keys/{quizId} which only admins can read. Students'
   answers are graded afterwards by an admin (autoGradeQuizzes). */
function qzSplitKeys(quiz) {
  const keys = {};
  const questions = (quiz.questions || []).map(q => {
    if(q.type === 'mcq') {
      keys[q.id] = Number(q.correctIndex);
      const { correctIndex, ...rest } = q;
      return rest;
    }
    return q;
  });
  return { pub: { ...quiz, questions, secure: true }, keys };
}

async function loadQuizKey(id) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "quiz_keys", id));
    return snap.exists() ? (snap.data().answers || {}) : null;
  } catch(err) {
    console.error("Load quiz key error:", err);
    return null;
  }
}

async function addQuiz(quiz) {
  await waitForFirebase();
  const { collection, addDoc, doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    quiz.createdAt = Date.now();
    let pub = quiz, keys = null;
    if(quiz.secure) { const sp = qzSplitKeys(quiz); pub = sp.pub; keys = sp.keys; }
    const ref = await addDoc(collection(db, "quizzes"), pub);
    if(keys) await setDoc(doc(db, "quiz_keys", ref.id), { answers: keys, updatedAt: Date.now() });
    if(!cache.quizzes) cache.quizzes = [];
    cache.quizzes.unshift({ id: ref.id, ...pub });
    return { success: true, id: ref.id };
  } catch(err) {
    console.error("Add quiz error:", err);
    return { success: false, error: err.message };
  }
}

async function updateQuiz(id, quiz) {
  await waitForFirebase();
  const { doc, updateDoc, setDoc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    quiz.updatedAt = Date.now();
    let pub = quiz;
    if(quiz.questions && quiz.secure) {
      const sp = qzSplitKeys(quiz); pub = sp.pub;
      await updateDoc(doc(db, "quizzes", id), pub);
      await setDoc(doc(db, "quiz_keys", id), { answers: sp.keys, updatedAt: Date.now() });
    } else {
      await updateDoc(doc(db, "quizzes", id), quiz);
      if(quiz.questions && quiz.secure === false) await deleteDoc(doc(db, "quiz_keys", id)).catch(() => {});
    }
    if(cache.quizzes) {
      const idx = cache.quizzes.findIndex(x => x.id === id);
      if(idx > -1) cache.quizzes[idx] = { id, ...cache.quizzes[idx], ...pub };
    }
    return { success: true };
  } catch(err) {
    console.error("Update quiz error:", err);
    return { success: false, error: err.message };
  }
}

// One-time: move the answers of every existing quiz out of the public document
async function secureAllQuizzes() {
  await waitForFirebase();
  const { collection, getDocs, doc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "quizzes"));
    const todo = snap.docs.filter(d => {
      const q = d.data();
      return !q.secure && (q.questions || []).some(x => x.type === 'mcq' && x.correctIndex !== undefined);
    });
    for(let i = 0; i < todo.length; i += 200) {
      const batch = writeBatch(db);
      todo.slice(i, i + 200).forEach(d => {
        const sp = qzSplitKeys(d.data());
        batch.update(d.ref, { questions: sp.pub.questions, secure: true });
        batch.set(doc(db, "quiz_keys", d.id), { answers: sp.keys, updatedAt: Date.now() });
      });
      await batch.commit();
    }
    await loadQuizzes();
    return todo.length;
  } catch(err) {
    console.error("Secure all quizzes error:", err);
    return -1;
  }
}

// Admin: grade the MCQ part of every secure quiz's ungraded submissions
async function autoGradeQuizzes() {
  await waitForFirebase();
  const { collection, getDocs, query, where, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  let graded = 0, missingKeys = 0;
  try {
    const quizzes = (await loadQuizzes()).filter(q => q.secure);
    for(const quiz of quizzes) {
      const snap = await getDocs(query(collection(db, "quiz_submissions"), where("quizId", "==", quiz.id)));
      const pending = snap.docs.filter(d => d.data().mcqScore == null);
      if(!pending.length) continue;
      const keys = await loadQuizKey(quiz.id);
      if(!keys) { missingKeys++; continue; }
      const qs = quiz.questions || [];
      const mcqTotal = qs.filter(q => q.type === 'mcq').reduce((a, q) => a + (Number(q.points) || 1), 0);
      const shortTotal = qs.filter(q => q.type === 'short').reduce((a, q) => a + (Number(q.points) || 1), 0);
      const hasShort = shortTotal > 0;
      for(let i = 0; i < pending.length; i += 400) {
        const batch = writeBatch(db);
        pending.slice(i, i + 400).forEach(d => {
          const sub = d.data();
          let mcqScore = 0;
          qs.forEach(q => {
            if(q.type !== 'mcq') return;
            const given = (sub.answers || {})[q.id];
            if(given !== undefined && Number(given) === Number(keys[q.id])) mcqScore += Number(q.points) || 1;
          });
          const shortScore = sub.shortScore != null ? Number(sub.shortScore) : null;
          const totalScore = hasShort ? (shortScore != null ? mcqScore + shortScore : null) : mcqScore;
          batch.update(d.ref, {
            mcqScore, mcqTotal, shortTotal, totalPossible: mcqTotal + shortTotal,
            totalScore, status: totalScore != null ? 'reviewed' : 'pending_review', gradedAt: Date.now()
          });
          graded++;
        });
        await batch.commit();
      }
    }
    if(typeof loadQuizSubmissions === 'function') await loadQuizSubmissions();
    return { graded, missingKeys };
  } catch(err) {
    console.error("Auto grade error:", err);
    return { graded, missingKeys, error: err.message };
  }
}

async function deleteQuiz(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "quizzes", id));
    if(cache.quizzes) cache.quizzes = cache.quizzes.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete quiz error:", err);
    return false;
  }
}

/*----- QUIZ SUBMISSIONS -----*/
async function loadQuizSubmissions() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "quiz_submissions"), orderBy("submittedAt", "desc")));
    cache.quizSubmissions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.quizSubmissions;
  } catch(err) {
    console.error("Load quiz submissions error:", err);
    cache.quizSubmissions = cache.quizSubmissions || [];
    return cache.quizSubmissions;
  }
}
function getQuizSubmissions() { return cache.quizSubmissions || []; }

// Auto-scores MCQ questions, saves submission. status = 'reviewed' if the quiz
// has no short-answer questions (fully auto-graded), else 'pending_review'.
async function addQuizSubmission(sub, quiz) {
  await waitForFirebase();
  const { doc, getDoc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const id = qzMakeSubId(quiz.id, sub.email);

    const existing = await getDoc(doc(db, "quiz_submissions", id)).catch(() => null);
    if (existing && existing.exists()) {
      markLocalQuizAttempt(quiz.id);
      return { success: false, error: "You have already submitted this exam.", alreadySubmitted: true };
    }

    if(quiz.secure) {
      // the answer key is private: only record what was answered, an admin grades it later
      const qs = quiz.questions || [];
      sub.mcqScore = null;
      sub.mcqTotal = qs.filter(q => q.type === 'mcq').reduce((x, q) => x + (Number(q.points) || 1), 0);
      sub.shortScore = null;
      sub.shortTotal = qs.filter(q => q.type === 'short').reduce((x, q) => x + (Number(q.points) || 1), 0);
      sub.totalScore = null;
      sub.totalPossible = sub.mcqTotal + sub.shortTotal;
      sub.status = 'pending_grading';
      sub.secure = true;
    } else {
      let mcqScore = 0, mcqTotal = 0, hasShort = false;
      (quiz.questions || []).forEach(q => {
        if(q.type === 'mcq') {
          mcqTotal += Number(q.points) || 1;
          const given = sub.answers[q.id];
          if(given !== undefined && Number(given) === Number(q.correctIndex)) {
            mcqScore += Number(q.points) || 1;
          }
        } else {
          hasShort = true;
        }
      });

      sub.mcqScore = mcqScore;
      sub.mcqTotal = mcqTotal;
      sub.shortScore = null;
      sub.shortTotal = (quiz.questions || []).filter(q => q.type === 'short').reduce((a,q) => a + (Number(q.points)||1), 0);
      sub.totalScore = hasShort ? null : mcqScore;
      sub.totalPossible = mcqTotal + sub.shortTotal;
      sub.status = hasShort ? 'pending_review' : 'reviewed';
    }
    sub.submittedAt = Date.now();
    sub.startedAt = sub.startedAt || null;
    sub.timeTakenSeconds = sub.startedAt ? Math.max(0, Math.round((sub.submittedAt - sub.startedAt) / 1000)) : null;

    await setDoc(doc(db, "quiz_submissions", id), sub);
    if(!cache.quizSubmissions) cache.quizSubmissions = [];
    cache.quizSubmissions.unshift({ id, ...sub });
    markLocalQuizAttempt(quiz.id);
    return { success: true, id, result: sub };
  } catch(err) {
    if(err && err.code === 'permission-denied') {
      // A second submit for the same quiz+email is refused by the security rules.
      markLocalQuizAttempt(quiz.id);
      return { success: false, error: "You have already submitted this exam.", alreadySubmitted: true };
    }
    console.error("Add quiz submission error:", err);
    return { success: false, error: err.message };
  }
}

// Admin scores the short-answer part; combines with the auto MCQ score.
async function gradeQuizSubmission(id, shortScore) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const sub = (cache.quizSubmissions || []).find(x => x.id === id);
    if(!sub) return { success: false, error: "Submission not found" };
    const totalScore = (sub.mcqScore || 0) + Number(shortScore);
    const update = { shortScore: Number(shortScore), totalScore, status: 'reviewed', reviewedAt: Date.now() };
    await updateDoc(doc(db, "quiz_submissions", id), update);
    Object.assign(sub, update);
    return { success: true };
  } catch(err) {
    console.error("Grade quiz submission error:", err);
    return { success: false, error: err.message };
  }
}

async function deleteQuizSubmission(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "quiz_submissions", id));
    if(cache.quizSubmissions) cache.quizSubmissions = cache.quizSubmissions.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete quiz submission error:", err);
    return false;
  }
}

/*===== ELECTION / VOTING SYSTEM =====*/
// NOTE ON PRIVACY: "who voted" (election_voters) and "who a vote was cast
// for" (election_votes) are ALWAYS written as two separate, unlinked
// records. election_votes documents never contain any voter name/email/
// phone, and election_voters documents never contain any candidate
// choice. This is what makes the ballot secret even from EC admins.

/*----- Candidates -----*/
async function loadElectionCandidates() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "election_candidates"), orderBy("createdAt", "desc")));
    cache.electionCandidates = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.electionCandidates;
  } catch(err) {
    console.error("Load candidates error:", err);
    cache.electionCandidates = cache.electionCandidates || [];
    return cache.electionCandidates;
  }
}
function getElectionCandidates() { return cache.electionCandidates || []; }

async function addElectionCandidate(c) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    c.createdAt = Date.now();
    const ref = await addDoc(collection(db, "election_candidates"), c);
    if(!cache.electionCandidates) cache.electionCandidates = [];
    cache.electionCandidates.unshift({ id: ref.id, ...c });
    return true;
  } catch(err) {
    console.error("Add candidate error:", err);
    return false;
  }
}

async function updateElectionCandidate(id, c) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "election_candidates", id), c);
    if(cache.electionCandidates) {
      const idx = cache.electionCandidates.findIndex(x => x.id === id);
      if(idx > -1) cache.electionCandidates[idx] = { id, ...c };
    }
    return true;
  } catch(err) {
    console.error("Update candidate error:", err);
    return false;
  }
}

async function deleteElectionCandidate(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "election_candidates", id));
    if(cache.electionCandidates) cache.electionCandidates = cache.electionCandidates.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete candidate error:", err);
    return false;
  }
}

/*----- Settings -----*/
async function getElectionSettings() {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDoc(doc(db, "settings", "election"));
    if(snap.exists()) return snap.data();
    return { active:false, title:"Committee Election", description:"", startAt:null, endAt:null, electionId:null, nominationsActive:false, nominationsStart:null, nominationsEnd:null };
  } catch(err) {
    console.error("Get election settings error:", err);
    return { active:false, title:"Committee Election", description:"", startAt:null, endAt:null, electionId:null, nominationsActive:false, nominationsStart:null, nominationsEnd:null };
  }
}

async function updateElectionSettings(data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await setDoc(doc(db, "settings", "election"), data);
    return true;
  } catch(err) {
    console.error("Update election settings error:", err);
    return false;
  }
}

// Is voting currently open, based on the active flag + optional schedule?
function getElectionAvailability(settings) {
  const now = Date.now();
  if(!settings || !settings.active) return { open:false, reason:'inactive' };
  if(settings.startAt && now < settings.startAt) return { open:false, reason:'not_started', at:settings.startAt };
  if(settings.endAt && now > settings.endAt) return { open:false, reason:'ended', at:settings.endAt };
  return { open:true, reason:'ok' };
}

/*----- Voter de-duplication (attendance only, never tied to a choice) -----*/
function evMakeVoterId(electionId, email) {
  const clean = (email || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'noemail';
  return `${electionId || 'default'}__${clean}`;
}
function hasLocalVoteAttempt(electionId) {
  try { return !!localStorage.getItem('tvbd_election_voted_' + (electionId || 'default')); } catch(e) { return false; }
}
function markLocalVoteAttempt(electionId) {
  try { localStorage.setItem('tvbd_election_voted_' + (electionId || 'default'), String(Date.now())); } catch(e) {}
}
async function hasAlreadyVoted(electionId, email) {
  if(hasLocalVoteAttempt(electionId)) return true;
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const id = evMakeVoterId(electionId, email);
    const d = await getDoc(doc(db, "election_voters", id));
    return d.exists();
  } catch(err) {
    return false;
  }
}

// Casts a secret ballot.
// selections: [{ position, candidateId }] — candidateId is null/empty for
// a deliberate abstain on that position.
// Writes the anonymous vote documents FIRST (carrying no voter info at
// all), then a separate attendance record (carrying no candidate choice)
// so the two can never be joined back together.
async function submitVote(electionId, voter, selections) {
  await waitForFirebase();
  const { doc, getDoc, collection, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const voterId = evMakeVoterId(electionId, voter.email);
    const existing = await getDoc(doc(db, "election_voters", voterId)).catch(() => null);
    if(existing && existing.exists()) {
      markLocalVoteAttempt(electionId);
      return { success:false, alreadyVoted:true, error:"You have already voted." };
    }

    // One atomic batch: the attendance record and every anonymous ballot are
    // saved together, or not at all. If this person already voted, the rules
    // reject the attendance record and the whole batch fails, so no extra
    // votes are ever counted.
    const batch = writeBatch(db);
    batch.set(doc(db, "election_voters", voterId), {
      electionId: electionId || 'default',
      name: voter.name, email: voter.email, phone: voter.phone, votedAt: Date.now()
    });
    // A position can take several votes: one anonymous vote document per
    // chosen candidate (sel.candidateIds). Old-style { candidateId } still works.
    // No choice at all = one abstain document for that position.
    for(const sel of selections) {
      let ids = Array.isArray(sel.candidateIds) ? sel.candidateIds : (sel.candidateId ? [sel.candidateId] : []);
      ids = [...new Set(ids.filter(Boolean))];
      if(!ids.length) ids = [null];
      for(const cid of ids) {
        batch.set(doc(collection(db, "election_votes")), {
          electionId: electionId || 'default',
          position: sel.position,
          candidateId: cid || null,
          abstain: !cid,
          castAt: Date.now()
        });
      }
    }
    try {
      await batch.commit();
    } catch(err) {
      if(err && err.code === 'permission-denied') {
        markLocalVoteAttempt(electionId);
        return { success:false, alreadyVoted:true, error:"You have already voted." };
      }
      throw err;
    }

    markLocalVoteAttempt(electionId);
    // Confidential vote log (who chose whom). Readable ONLY by the main admin
    // (see Rules: election_vote_log). Written separately and non-fatally so a
    // missing Rule can never block someone from voting. Election Committee
    // members only ever see the anonymous totals above.
    try {
      await window.firebaseFunctions.setDoc(doc(db, "election_vote_log", voterId), {
        electionId: electionId || 'default',
        name: voter.name, email: voter.email, phone: voter.phone,
        choices: selections.map(sel => ({
          position: String(sel.position || ''),
          candidateIds: Array.isArray(sel.candidateIds) ? sel.candidateIds : (sel.candidateId ? [sel.candidateId] : []),
          candidateNames: Array.isArray(sel.candidateNames) ? sel.candidateNames : []
        })),
        castAt: Date.now()
      });
    } catch(e) { console.warn("Vote log not saved:", e && e.code); }
    return { success:true };
  } catch(err) {
    console.error("Submit vote error:", err);
    return { success:false, error: err.message };
  }
}

/*----- EC-only: results & turnout -----*/
async function loadElectionVotes() {
  await waitForFirebase();
  const { collection, getDocs } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "election_votes"));
    cache.electionVotes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.electionVotes;
  } catch(err) {
    console.error("Load election votes error:", err);
    cache.electionVotes = cache.electionVotes || [];
    return cache.electionVotes;
  }
}
function getElectionVotes() { return cache.electionVotes || []; }

async function loadElectionVoters() {
  await waitForFirebase();
  const { collection, getDocs } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "election_voters"));
    cache.electionVoters = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.electionVoters;
  } catch(err) {
    console.error("Load election voters error:", err);
    cache.electionVoters = cache.electionVoters || [];
    return cache.electionVoters;
  }
}
function getElectionVoters() { return cache.electionVoters || []; }

// MAIN ADMIN ONLY (Rules block everyone else): who voted for whom.
async function loadElectionVoteLog() {
  await waitForFirebase();
  const { collection, getDocs } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(collection(db, "election_vote_log"));
    cache.electionVoteLog = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return { ok:true, rows:cache.electionVoteLog };
  } catch(err) {
    console.error("Load vote log error:", err);
    return { ok:false, denied: !!(err && err.code === 'permission-denied'), rows:[] };
  }
}
function getElectionVoteLog() { return cache.electionVoteLog || []; }

/*----- Nominations (public self-nomination, reviewed by EC before becoming a candidate) -----*/
// One nomination per person per round: the doc ID is deterministic from
// electionId+email, same trick as election_voters. A repeat submission lands
// on the same ID, which Firestore treats as an "update" — and only the EC can
// update, so the rules themselves block a second nomination.
function enMakeNominationId(electionId, email, position) {
  const clean = (email || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '') || 'noemail';
  const base = `${electionId || 'default'}__${clean}`;
  if(!position) return base; // old-style: one nomination per person
  // One nomination per person PER POSITION: the position is hashed into the ID
  // (works for Bangla/any text, only letters+digits so the Rules accept it).
  const p = String(position).toLowerCase().replace(/\s+/g, ' ').trim();
  let h = 5381;
  for(let i = 0; i < p.length; i++) h = ((h * 33) ^ p.charCodeAt(i)) >>> 0;
  return `${base}__p${h.toString(36)}${p.length.toString(36)}`;
}
function hasLocalNominationAttempt(electionId) {
  try { return !!localStorage.getItem('tvbd_election_nominated_' + (electionId || 'default')); } catch(e) { return false; }
}
function markLocalNominationAttempt(electionId) {
  try { localStorage.setItem('tvbd_election_nominated_' + (electionId || 'default'), String(Date.now())); } catch(e) {}
}

// Public: submit a self-nomination for the current election round.
// n.positions = [ 'President', 'Treasurer', ... ] (several positions at once).
// Old-style n.position (single string) still works.
// Returns { success, created:[...], duplicates:[...], failed:[...] }.
async function submitElectionNomination(electionId, n) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  let positions = Array.isArray(n.positions) ? n.positions : [n.position];
  positions = [...new Set(positions.map(p => String(p || '').trim()).filter(Boolean))];
  const created = [], duplicates = [], failed = [];
  for(const pos of positions) {
    try {
      await setDoc(doc(db, "election_nominations", enMakeNominationId(electionId, n.email, pos)), {
        electionId: electionId || 'default',
        name: n.name, email: n.email, phone: n.phone,
        position: pos, statement: n.statement || '', photo: n.photo || '',
        extra: n.extra || {},
        status: 'pending', createdAt: Date.now()
      });
      created.push(pos);
    } catch(err) {
      if(err && err.code === 'permission-denied') duplicates.push(pos);
      else { console.error("Submit nomination error:", pos, err); failed.push(pos); }
    }
  }
  if(created.length) markLocalNominationAttempt(electionId);
  const success = created.length > 0;
  return {
    success, created, duplicates, failed,
    alreadyNominated: !success && !failed.length && duplicates.length > 0,
    error: success ? '' : (failed.length ? 'Submission failed' : 'You have already submitted a nomination for this position.')
  };
}

// Is the nomination window currently open? Mirrors getElectionAvailability,
// using its own flag/schedule fields on the same settings/election document.
function getNominationAvailability(settings) {
  const now = Date.now();
  if(!settings || !settings.nominationsActive) return { open:false, reason:'inactive' };
  if(settings.nominationsStart && now < settings.nominationsStart) return { open:false, reason:'not_started', at:settings.nominationsStart };
  if(settings.nominationsEnd && now > settings.nominationsEnd) return { open:false, reason:'ended', at:settings.nominationsEnd };
  return { open:true, reason:'ok' };
}

/*----- EC-only: review nominations -----*/
async function loadElectionNominations() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "election_nominations"), orderBy("createdAt", "desc")));
    cache.electionNominations = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.electionNominations;
  } catch(err) {
    console.error("Load nominations error:", err);
    cache.electionNominations = cache.electionNominations || [];
    return cache.electionNominations;
  }
}
function getElectionNominations() { return cache.electionNominations || []; }

async function updateElectionNominationStatus(id, status) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "election_nominations", id), { status });
    if(cache.electionNominations) {
      const idx = cache.electionNominations.findIndex(x => x.id === id);
      if(idx > -1) cache.electionNominations[idx].status = status;
    }
    return true;
  } catch(err) {
    console.error("Update nomination status error:", err);
    return false;
  }
}

async function deleteElectionNomination(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "election_nominations", id));
    if(cache.electionNominations) cache.electionNominations = cache.electionNominations.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete nomination error:", err);
    return false;
  }
}

/*===== VOLUNTEER / INTERNSHIP APPLICATIONS =====*/
// Public: apply to volunteer or intern. Multiple applications are fine (no
// dedup) — unlike election nominations this isn't a one-shot-per-round thing.
async function submitVolunteerApplication(a) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const ref = await addDoc(collection(db, "volunteer_applications"), {
      name: a.name, email: a.email, phone: a.phone,
      type: a.type, role: a.role, skills: a.skills || '',
      message: a.message || '', availability: a.availability || '', resumeLink: a.resumeLink || '',
      extra: a.extra || {},
      status: 'pending', createdAt: Date.now()
    });
    return { success:true, id: ref.id };
  } catch(err) {
    console.error("Submit volunteer application error:", err);
    return { success:false, error: err.message };
  }
}

// Extra form questions the admin adds on top of the standard fields.
// Stored in settings/volunteer as { fields:[{id,label,type,required,for,options}] }.
async function getVolunteerSettings() {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "settings", "volunteer"));
    if(snap.exists()) { const d = snap.data(); return { fields: Array.isArray(d.fields) ? d.fields : [], confirmMsg: d.confirmMsg || '', confirmLinkLabel: d.confirmLinkLabel || '', confirmLinkUrl: d.confirmLinkUrl || '', hidden: Array.isArray(d.hidden) ? d.hidden : [] }; }
  } catch(err) { console.error("Get volunteer settings error:", err); }
  return { fields: [], confirmMsg:'', confirmLinkLabel:'', confirmLinkUrl:'', hidden: [] };
}
async function updateVolunteerSettings(data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  try {
    await setDoc(doc(window.firebaseDB, "settings", "volunteer"), data, { merge: true });
    return true;
  } catch(err) {
    console.error("Update volunteer settings error:", err);
    return false;
  }
}

async function loadVolunteerApplications() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "volunteer_applications"), orderBy("createdAt", "desc")));
    cache.volunteerApplications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.volunteerApplications;
  } catch(err) {
    console.error("Load volunteer applications error:", err);
    cache.volunteerApplications = cache.volunteerApplications || [];
    return cache.volunteerApplications;
  }
}
function getVolunteerApplications() { return cache.volunteerApplications || []; }

async function updateVolunteerApplicationStatus(id, status) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "volunteer_applications", id), { status });
    if(cache.volunteerApplications) {
      const idx = cache.volunteerApplications.findIndex(x => x.id === id);
      if(idx > -1) cache.volunteerApplications[idx].status = status;
    }
    return true;
  } catch(err) {
    console.error("Update volunteer application error:", err);
    return false;
  }
}

async function deleteVolunteerApplication(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "volunteer_applications", id));
    if(cache.volunteerApplications) cache.volunteerApplications = cache.volunteerApplications.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete volunteer application error:", err);
    return false;
  }
}

/*===== DISCUSSION FORUM =====*/
const FORUM_CATEGORIES = ['General', 'Events', 'Quiz Help', 'Announcements'];

// Public read, sign-in required to post (enforced server-side too — see firestore.rules)
async function loadForumPosts(category) {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "forum_posts"), orderBy("lastActivityAt", "desc")));
    cache.forumPosts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return category ? cache.forumPosts.filter(p => p.category === category) : cache.forumPosts;
  } catch(err) {
    console.error("Load forum posts error:", err);
    cache.forumPosts = cache.forumPosts || [];
    return cache.forumPosts;
  }
}
function getForumPosts() { return cache.forumPosts || []; }

async function getForumPost(id) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "forum_posts", id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch(err) {
    console.error("Get forum post error:", err);
    return null;
  }
}

async function addForumPost(p) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const now = Date.now();
    const ref = await addDoc(collection(db, "forum_posts"), {
      authorUid: p.authorUid, authorName: p.authorName, authorPhoto: p.authorPhoto || '',
      category: p.category, title: p.title, body: p.body,
      status: 'pending', replyCount: 0, likeCount: 0, heartCount: 0, createdAt: now, lastActivityAt: now
    });
    return { success:true, id: ref.id };
  } catch(err) {
    console.error("Add forum post error:", err);
    return { success:false, error: err.message };
  }
}

async function updateForumPost(id, data) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  try {
    await updateDoc(doc(window.firebaseDB, "forum_posts", id), data);
    if(cache.forumPosts) {
      const idx = cache.forumPosts.findIndex(x => x.id === id);
      if(idx > -1) Object.assign(cache.forumPosts[idx], data);
    }
    return true;
  } catch(err) {
    console.error("Update forum post error:", err);
    return false;
  }
}

// EC/admin: approve or reject a pending post
async function updateForumPostStatus(id, status) {
  return updateForumPost(id, { status });
}

async function deleteForumPost(id) {
  await waitForFirebase();
  const { doc, deleteDoc, collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    // cascade: remove this post's comments first
    const snap = await getDocs(query(collection(db, "forum_comments"), where("postId", "==", id)));
    for(const c of snap.docs) { await deleteDoc(doc(db, "forum_comments", c.id)); }
    await deleteDoc(doc(db, "forum_posts", id));
    if(cache.forumPosts) cache.forumPosts = cache.forumPosts.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete forum post error:", err);
    return false;
  }
}

async function loadForumComments(postId) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    // Sorted client-side on purpose: where("postId") + orderBy("createdAt") on
    // two different fields needs a Firestore composite index, which doesn't
    // exist for this collection — that silently failed every load.
    const snap = await getDocs(query(collection(db, "forum_comments"), where("postId", "==", postId)));
    cache.forumComments = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => (a.createdAt||0)-(b.createdAt||0));
    return cache.forumComments;
  } catch(err) {
    console.error("Load forum comments error:", err);
    cache.forumComments = [];
    return cache.forumComments;
  }
}
function getForumComments() { return cache.forumComments || []; }

async function addForumComment(c) {
  await waitForFirebase();
  const { collection, addDoc, doc, updateDoc, increment } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const now = Date.now();
    const payload = {
      postId: c.postId, authorUid: c.authorUid, authorName: c.authorName, authorPhoto: c.authorPhoto || '',
      body: c.body, createdAt: now
    };
    // only attach these when actually replying to another comment — the rules'
    // keys().hasOnly() allows them, but omitting them for a top-level comment keeps docs smaller
    if(c.replyTo) { payload.replyTo = c.replyTo; payload.replyToAuthor = c.replyToAuthor || ''; }
    await addDoc(collection(db, "forum_comments"), payload);
    // best-effort: bump the post's reply count / activity time so the list sorts correctly
    try { await updateDoc(doc(db, "forum_posts", c.postId), { lastActivityAt: now, replyCount: increment(1) }); } catch(e) {}
    return { success:true };
  } catch(err) {
    console.error("Add forum comment error:", err);
    return { success:false, error: err.message };
  }
}

async function deleteForumComment(id, postId) {
  await waitForFirebase();
  const { doc, deleteDoc, updateDoc, increment } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "forum_comments", id));
    if(postId) { try { await updateDoc(doc(db, "forum_posts", postId), { replyCount: increment(-1) }); } catch(e) {} }
    if(cache.forumComments) cache.forumComments = cache.forumComments.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete forum comment error:", err);
    return false;
  }
}

/*----- Forum post reactions (👍/❤️) — one reaction per person per post -----*/
// What the signed-in user has already reacted with, or null.
async function getMyForumReaction(postId, uid) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "forum_reactions", postId + '_' + uid));
    return snap.exists() ? snap.data().type : null;
  } catch(err) {
    return null; // e.g. offline — just render as "not reacted" rather than failing the page
  }
}

// Clicking the same reaction again removes it; clicking a different one
// switches (old count -1, new count +1, in the same post update).
async function toggleForumReaction(postId, uid, type) {
  await waitForFirebase();
  const { doc, getDoc, setDoc, deleteDoc, updateDoc, increment } = window.firebaseFunctions;
  const db = window.firebaseDB;
  const reactionRef = doc(db, "forum_reactions", postId + '_' + uid);
  const postRef = doc(db, "forum_posts", postId);
  let oldType = null;
  try {
    const existing = await getDoc(reactionRef);
    oldType = existing.exists() ? existing.data().type : null;

    if(oldType === type) {
      await deleteDoc(reactionRef);
      await updateDoc(postRef, { [type + 'Count']: increment(-1) });
      return { success:true, type:null };
    }

    const bump = { [type + 'Count']: increment(1) };
    if(oldType) bump[oldType + 'Count'] = increment(-1);
    await setDoc(reactionRef, { postId, uid, type, createdAt: Date.now() });
    await updateDoc(postRef, bump);
    return { success:true, type };
  } catch(err) {
    console.error("Toggle forum reaction error:", err);
    return { success:false, type: oldType, error: err.message };
  }
}

/*===== CUSTOM FORMS (Google-Forms-style builder) =====*/
// Separate from the quiz system — no scoring, no correct answers, just
// arbitrary fields that collect free-form responses. Used by the standalone
// form-admin.html panel and filled in by the public via form.html.

async function loadCustomForms() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "custom_forms"), orderBy("createdAt", "desc")));
    cache.customForms = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    window.__cfErr = '';
    return cache.customForms;
  } catch(err) {
    console.error("Load custom forms error:", err);
    window.__cfErr = (err && (err.code || err.message)) || 'unknown';
    cache.customForms = cache.customForms || [];
    return cache.customForms;
  }
}
// Form Builder for members: only forms they own or that were shared with them
async function loadMyCustomForms(uid) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB, col = collection(db, "custom_forms"), map = {};
  try {
    const [a, b] = await Promise.all([
      getDocs(query(col, where("ownerUid", "==", uid))),
      getDocs(query(col, where("editors", "array-contains", uid)))
    ]);
    [...a.docs, ...b.docs].forEach(x => { map[x.id] = { id: x.id, ...x.data() }; });
  } catch(err) { console.error("Load my forms error:", err); }
  cache.customForms = Object.values(map).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
  return cache.customForms;
}
// Member ID -> { uid } (member_codes/{CODE}); null if no such Member ID
async function lookupMemberByCode(code) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  code = String(code || '').trim().toUpperCase();
  if(!code) return null;
  try {
    const s = await getDoc(doc(window.firebaseDB, "member_codes", code));
    if(s.exists() && s.data().uid) return { uid: s.data().uid, code };
  } catch(e) { console.error("Member lookup error:", e); }
  return null;
}
function getCustomForms() { return cache.customForms || []; }
function getPublishedCustomForms() { return (cache.customForms || []).filter(f => f.status === 'published'); }

async function getCustomFormById(id) {
  if(cache.customForms) {
    const found = cache.customForms.find(f => f.id === id);
    if(found) return found;
  }
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const d = await getDoc(doc(db, "custom_forms", id));
    if(d.exists()) return { id: d.id, ...d.data() };
    return null;
  } catch(err) {
    console.error("Get custom form error:", err);
    return null;
  }
}

async function addCustomForm(form) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    form.createdAt = Date.now();
    const ref = await addDoc(collection(db, "custom_forms"), form);
    if(!cache.customForms) cache.customForms = [];
    cache.customForms.unshift({ id: ref.id, ...form });
    return { success: true, id: ref.id };
  } catch(err) {
    console.error("Add custom form error:", err);
    return { success: false, error: err.message };
  }
}

async function updateCustomForm(id, form) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    form.updatedAt = Date.now();
    await updateDoc(doc(db, "custom_forms", id), form);
    if(cache.customForms) {
      const idx = cache.customForms.findIndex(x => x.id === id);
      if(idx > -1) cache.customForms[idx] = { id, ...cache.customForms[idx], ...form };
    }
    return { success: true };
  } catch(err) {
    console.error("Update custom form error:", err);
    return { success: false, error: err.message };
  }
}

async function deleteCustomForm(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "custom_forms", id));
    if(cache.customForms) cache.customForms = cache.customForms.filter(x => x.id !== id);
    return true;
  } catch(err) {
    console.error("Delete custom form error:", err);
    return false;
  }
}

/*----- FORM RESPONSES -----*/
async function loadFormResponses(formId) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "form_responses"), where("formId", "==", formId)));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
    if(!cache.formResponses) cache.formResponses = {};
    cache.formResponses[formId] = list;
    return list;
  } catch(err) {
    console.error("Load form responses error:", err);
    return (cache.formResponses && cache.formResponses[formId]) || [];
  }
}
function getFormResponses(formId) { return (cache.formResponses && cache.formResponses[formId]) || []; }

async function addFormResponse(resp) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    resp.submittedAt = Date.now();
    const ref = await addDoc(collection(db, "form_responses"), resp);
    return { success: true, id: ref.id };
  } catch(err) {
    console.error("Add form response error:", err);
    return { success: false, error: err.message };
  }
}

async function deleteFormResponse(formId, id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await deleteDoc(doc(db, "form_responses", id));
    if(cache.formResponses && cache.formResponses[formId]) {
      cache.formResponses[formId] = cache.formResponses[formId].filter(x => x.id !== id);
    }
    return true;
  } catch(err) {
    console.error("Delete form response error:", err);
    return false;
  }
}

// Works out whether a custom form is currently open to the public, based on
// its status plus the optional startAt / endAt schedule (epoch ms).
// Returns one of: 'draft' | 'scheduled' | 'open' | 'closed'
function getFormAvailability(form, now) {
  now = now || Date.now();
  if(!form || form.status !== 'published') return { state: 'draft' };
  if(form.startAt && now < form.startAt) return { state: 'scheduled', startAt: form.startAt, endAt: form.endAt || null };
  if(form.endAt && now > form.endAt) return { state: 'closed', startAt: form.startAt || null, endAt: form.endAt };
  return { state: 'open', startAt: form.startAt || null, endAt: form.endAt || null };
}

/*===== FOUNDER'S MESSAGE SETTINGS =====*/
async function getFounderSettings() {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  const defaults = { enabled: false, name: '', title: '', bio: '', photo: '', facebook: '', linkedin: '', website: '' };
  try {
    const snap = await getDoc(doc(db, "settings", "founder"));
    if(snap.exists()) return { ...defaults, ...snap.data() };
    return defaults;
  } catch(err) {
    console.error("Get founder settings error:", err);
    return defaults;
  }
}

async function updateFounderSettings(data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await setDoc(doc(db, "settings", "founder"), data);
    return true;
  } catch(err) {
    console.error("Update founder settings error:", err);
    return false;
  }
}

/*===== REGISTERED USERS (mirror of account.html sign-ups, for the admin panel) =====*/
// The real source of truth is Firebase Authentication → Users (client-side code
// can't list all Auth users — that needs the Admin SDK). This Firestore mirror
// just lets the admin panel show a simple sign-up list without extra tooling.
async function saveRegisteredUser(uid, data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await setDoc(doc(db, "registered_users", uid), data, { merge: true });
    return true;
  } catch(err) {
    console.error("Save registered user error:", err);
    return false;
  }
}

async function loadRegisteredUsers() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    // no orderBy here: Firestore silently skips documents that have no createdAt field, which hid some people from the admin list
    const snap = await getDocs(collection(db, "registered_users"));
    cache.registeredUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((x, y) => (Number(y.createdAt) || Number(y.lastLoginAt) || 0) - (Number(x.createdAt) || Number(x.lastLoginAt) || 0));
    return cache.registeredUsers;
  } catch(err) {
    console.error("Load registered users error:", err);
    cache.registeredUsers = cache.registeredUsers || [];
    return cache.registeredUsers;
  }
}
function getRegisteredUsers() { return cache.registeredUsers || []; }

// A signed-in participant's own event registrations (used to gate quizzes).
async function getMyRegistrations(email) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  try {
    const snap = await getDocs(query(collection(window.firebaseDB, "registrations"), where("email", "==", email)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(err) {
    console.error("Get my registrations error:", err);
    return [];
  }
}

/*===== MEMBER ID (unique code per account) + MEMBER ACCESS =====
   Every account gets a short unique Member ID like TV-7K3M9Q. The code is
   "claimed" in member_codes/{code} (create-only, so it can never be reused or
   changed). Admin can look a person up by that code and grant access to chosen
   pages. Permissions live in member_access/{uid}, which only the main admin
   can write (a user can never edit their own access). */
async function claimMemberCode(uid) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for(let attempt = 0; attempt < 10; attempt++) {
    const arr = new Uint32Array(6);
    crypto.getRandomValues(arr);
    let part = '';
    arr.forEach(n => { part += alphabet[n % alphabet.length]; });
    const code = 'TV-' + part;
    try {
      await setDoc(doc(db, "member_codes", code), { uid, createdAt: Date.now() });
      return code;
    } catch(err) {
      if(err && err.code === 'permission-denied') continue;   // code already taken, try another
      console.error("Claim member code error:", err);
      return null;
    }
  }
  return null;
}

async function ensureMemberCode(uid, profile) {
  if(profile && profile.memberCode) return profile.memberCode;
  const code = await claimMemberCode(uid);
  if(code) await saveRegisteredUser(uid, { memberCode: code });
  return code;
}

// A signed-in person reads their own access (used by the dashboard + admin login)
async function getMyAccess(uid) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "member_access", uid));
    return snap.exists() ? snap.data() : null;
  } catch(err) { return null; }
}

// Admin only
async function loadAllMemberAccess() {
  await waitForFirebase();
  const { collection, getDocs } = window.firebaseFunctions;
  try {
    const snap = await getDocs(collection(window.firebaseDB, "member_access"));
    const map = {};
    snap.docs.forEach(d => { map[d.id] = d.data(); });
    cache.memberAccess = map;
  } catch(err) {
    console.error("Load member access error:", err);
    cache.memberAccess = cache.memberAccess || {};
  }
  return cache.memberAccess;
}
function getMemberAccessMap() { return cache.memberAccess || {}; }

async function saveMemberAccess(uid, data) {
  await waitForFirebase();
  const { doc, setDoc } = window.firebaseFunctions;
  try {
    await setDoc(doc(window.firebaseDB, "member_access", uid), data);
    cache.memberAccess = cache.memberAccess || {};
    cache.memberAccess[uid] = data;
    return true;
  } catch(err) { console.error("Save member access error:", err); window.__maErr = (err && (err.code || err.message)) || "unknown"; return false; }
}

async function removeMemberAccess(uid) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  try {
    await deleteDoc(doc(window.firebaseDB, "member_access", uid));
    if(cache.memberAccess) delete cache.memberAccess[uid];
    return true;
  } catch(err) { console.error("Remove member access error:", err); return false; }
}

async function getUidByMemberCode(code) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const snap = await getDoc(doc(window.firebaseDB, "member_codes", code));
    return snap.exists() ? snap.data().uid : null;
  } catch(err) { console.error("Lookup member code error:", err); return null; }
}

// Single-user fetch for the participant's own Profile page (dashboard.html) —
// doesn't rely on the admin list being loaded/cached.
async function getRegisteredUserById(uid) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDoc(doc(db, "registered_users", uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.error("Get registered user error:", err);
    return null;
  }
}

/*===== DASHBOARD ANNOUNCEMENTS (bell icon) =====*/

async function addAnnouncement(title, message) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  try {
    await addDoc(collection(window.firebaseDB, "announcements"), { title, message, createdAt: Date.now() });
    return true;
  } catch(err) {
    console.error("Add announcement error:", err);
    return false;
  }
}

async function loadAnnouncements() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy, limit } = window.firebaseFunctions;
  try {
    const snap = await getDocs(query(collection(window.firebaseDB, "announcements"), orderBy("createdAt", "desc"), limit(20)));
    cache.announcements = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(err) {
    console.error("Load announcements error:", err);
    cache.announcements = cache.announcements || [];
  }
  return cache.announcements;
}

async function deleteAnnouncement(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  try { await deleteDoc(doc(window.firebaseDB, "announcements", id)); return true; }
  catch(err) { console.error("Delete announcement error:", err); return false; }
}

function getAnnouncements() { return cache.announcements || []; }

/*===== EMAIL NOTIFICATION CAMPAIGNS =====*/

async function addNotificationRecord(rec) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    rec.sentAt = Date.now();
    await addDoc(collection(db, "notification_campaigns"), rec);
    return true;
  } catch(err) {
    console.error("Add notification record error:", err);
    return false;
  }
}

async function loadNotificationHistory() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "notification_campaigns"), orderBy("sentAt", "desc")));
    cache.notificationHistory = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.notificationHistory;
  } catch(err) {
    console.error("Load notification history error:", err);
    cache.notificationHistory = cache.notificationHistory || [];
    return cache.notificationHistory;
  }
}
function getNotificationHistory() { return cache.notificationHistory || []; }
/*===== RESOURCE HUB =====*/
// সবাই পড়তে পারে, শুধু main admin বা 'resources' permission থাকা মেম্বার লিখতে পারে

async function loadResources() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const snap = await getDocs(query(collection(db, "resources"), orderBy("uploadDate", "desc")));
    cache.resources = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return cache.resources;
  } catch(err) {
    console.error("Load resources error:", err);
    cache.resources = cache.resources || [];
    return cache.resources;
  }
}

async function addResource(obj) {
  await waitForFirebase();
  const { collection, addDoc } = window.firebaseFunctions;
  const ref = await addDoc(collection(window.firebaseDB, "resources"), obj);
  return ref.id;
}
async function updateResource(id, data) {
  await waitForFirebase();
  const { doc, updateDoc } = window.firebaseFunctions;
  await updateDoc(doc(window.firebaseDB, "resources", id), data);
  return true;
}
async function deleteResource(id) {
  await waitForFirebase();
  const { doc, deleteDoc } = window.firebaseFunctions;
  await deleteDoc(doc(window.firebaseDB, "resources", id));
  return true;
}

function getResources() {
  return cache.resources || [];
}

async function incrementResourceDownload(id) {
  await waitForFirebase();
  const { doc, updateDoc, increment } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    await updateDoc(doc(db, "resources", id), { downloads: increment(1) });
    const r = (cache.resources || []).find(x => x.id === id);
    if(r) r.downloads = (Number(r.downloads) || 0) + 1;
    return true;
  } catch(err) {
    console.error("Increment download error:", err);
    return false;
  }
}

/*===== INVITE / REFERRAL SYSTEM =====*/
// A friend who signs up through someone's invite link keeps `referredBy` (the inviter's Member ID) on their profile.
// Once their e-mail is verified, one "join" record is written under the inviter so the inviter can see the count.
async function registerReferralIfAny(user, profile) {
  try {
    if(!user || !user.emailVerified || !profile) return false;
    const code = String(profile.referredBy || '').toUpperCase();
    if(!/^TV-[A-Z0-9]{6}$/.test(code) || profile.refCounted) return false;
    if(code === profile.memberCode) return false;
    await waitForFirebase();
    try { await user.getIdToken(true); } catch(e) {}
    const { doc, setDoc } = window.firebaseFunctions;
    const name = ((profile.firstName || '') + ' ' + (profile.lastName || '')).trim().slice(0, 60) || 'Member';
    await setDoc(doc(window.firebaseDB, 'referrals', code, 'joins', user.uid), { uid: user.uid, name, at: Date.now() });
    await saveRegisteredUser(user.uid, { refCounted: true });
    profile.refCounted = true;
    return true;
  } catch(err) { console.error('Referral register error:', err); return false; }
}
async function getMyReferrals(code) {
  try {
    await waitForFirebase();
    const { collection, getDocs } = window.firebaseFunctions;
    const snap = await getDocs(collection(window.firebaseDB, 'referrals', code, 'joins'));
    return snap.docs.map(d => d.data()).sort((a, b) => (b.at || 0) - (a.at || 0));
  } catch(err) { console.error('Get referrals error:', err); return []; }
}


/*===== SHARE STATS (admin) =====*/
async function loadShareStats() {
  try {
    await waitForFirebase();
    const { collection, getDocs } = window.firebaseFunctions;
    const snap = await getDocs(collection(window.firebaseDB, 'share_stats'));
    const map = {};
    snap.docs.forEach(d => { map[d.id] = d.data(); });
    return map;
  } catch(err) { console.error('Load share stats error:', err); return {}; }
}


/*===== DAILY CHALLENGE (Islamic + General Knowledge) + STREAKS =====
   daily_challenges/{day}_{sector}  public question (options only)
   daily_keys/{day}_{sector}        correct answer + explanation (readable only after you answered)
   daily_attempts/{day}_{sector}_{uid}  one answer per person per sector per day (create-only)
   streaks/{uid}                    streak / best / points (changed only together with an attempt)  */
const CHAL_SECTORS = { islamic: { icon: '🕌', bn: 'ইসলামিক', en: 'Islamic' }, gk: { icon: '🌍', bn: 'সাধারণ জ্ঞান', en: 'General Knowledge' } };
const CHAL_POINTS = 10;
// text in the visitor's language (falls back to Bangla if no English version was entered)
function chalLang() { try { return (typeof getLang === 'function' ? getLang() : (localStorage.getItem('tvbd_lang') || 'en')) === 'bn' ? 'bn' : 'en'; } catch(e) { return 'bn'; } }
function chalQ(c) { return (chalLang() === 'en' && c.q_en) ? c.q_en : c.q; }
function chalOpts(c) { return (chalLang() === 'en' && c.options_en && c.options_en.length === 4) ? c.options_en : (c.options || []); }
function chalExplain(k) { return k ? ((chalLang() === 'en' && k.explain_en) ? k.explain_en : (k.explain || '')) : ''; }
function chalBdDay(offsetDays) { return new Date(Date.now() + 6 * 3600e3 + (offsetDays || 0) * 86400e3).toISOString().slice(0, 10); }

async function loadChallengesForDay(day) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  try {
    const s = await getDocs(query(collection(window.firebaseDB, "daily_challenges"), where("day", "==", day)));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) { console.error("Load challenges error:", e); return null; }
}
async function loadMyChallengeAttempts(uid, day) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  try {
    const s = await getDocs(query(collection(window.firebaseDB, "daily_attempts"), where("uid", "==", uid), where("day", "==", day)));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) { console.error("Load attempts error:", e); return []; }
}
async function getChallengeKey(key) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try { const s = await getDoc(doc(window.firebaseDB, "daily_keys", key)); return s.exists() ? s.data() : null; }
  catch(e) { console.error("Get key error:", e); return null; }
}
async function loadMyStreak(uid) {
  await waitForFirebase();
  const { doc, getDoc } = window.firebaseFunctions;
  try {
    const s = await getDoc(doc(window.firebaseDB, "streaks", uid));
    if(!s.exists()) return null;
    const d = s.data();
    // a streak only counts if you played today or yesterday
    const alive = d.lastDay === chalBdDay(0) || d.lastDay === chalBdDay(-1);
    return Object.assign({}, d, { current: alive ? (d.streak || 0) : 0 });
  } catch(e) { console.error("Load streak error:", e); return null; }
}
async function loadStreakBoard(orderField) {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy, limit } = window.firebaseFunctions;
  try {
    const s = await getDocs(query(collection(window.firebaseDB, "streaks"), orderBy(orderField === 'points' ? 'points' : 'best', "desc"), limit(20)));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) { console.error("Load board error:", e); return []; }
}
// Answer a challenge: one batch = the attempt + the streak update (rules check both together)
async function submitChallengeAnswer(uid, name, ch, choice) {
  await waitForFirebase();
  const { doc, getDoc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    const attId = ch.day + '_' + ch.sector + '_' + uid;
    // the answer key isn't readable before answering: the rules decide if 'correct' is true, so try true first, then false
    const tryWrite = async (correct) => {
      const sRef = doc(db, "streaks", uid);
      const sSnap = await getDoc(sRef);
      const old = sSnap.exists() ? sSnap.data() : null;
      let streak = 1;
      if(old) {
        if(old.lastDay === ch.day) streak = old.streak || 1;
        else if(old.lastDay === chalBdDay(-1)) streak = (old.streak || 0) + 1;
      }
      const best = Math.max(old ? (old.best || 0) : 0, streak);
      const data = {
        uid, name: String(name || 'Member').slice(0, 100), streak, best,
        points: (old ? (old.points || 0) : 0) + (correct ? CHAL_POINTS : 0),
        lastDay: ch.day, lastAttempt: attId,
        done: (old ? (old.done || 0) : 0) + 1, right: (old ? (old.right || 0) : 0) + (correct ? 1 : 0)
      };
      const b = writeBatch(db);
      b.set(doc(db, "daily_attempts", attId), { uid, day: ch.day, sector: ch.sector, choice, correct, at: Date.now() });
      b.set(sRef, data);
      await b.commit();
      return data;
    };
    let data;
    try { data = await tryWrite(true); }
    catch(e1) { data = await tryWrite(false); }
    const k = await getChallengeKey(ch.day + '_' + ch.sector);
    return { success: true, key: k, correct: !!(k && k.answer === choice), streak: data };
  } catch(e) {
    console.error("Submit challenge error:", e);
    return { success: false, error: e.message };
  }
}

/*--- admin side ---*/
async function loadAllChallenges() {
  await waitForFirebase();
  const { collection, getDocs, query, orderBy } = window.firebaseFunctions;
  try {
    const s = await getDocs(query(collection(window.firebaseDB, "daily_challenges"), orderBy("day", "desc")));
    return s.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) { console.error("Load all challenges error:", e); return []; }
}
async function saveChallenges(list) {   // [{day, sector, q, options[4], answer, explain}]
  await waitForFirebase();
  const { doc, writeBatch } = window.firebaseFunctions;
  const db = window.firebaseDB;
  try {
    for(let i = 0; i < list.length; i += 200) {
      const b = writeBatch(db);
      list.slice(i, i + 200).forEach(c => {
        const id = c.day + '_' + c.sector;
        const pub = { day: c.day, sector: c.sector, q: c.q, options: c.options, createdAt: Date.now() };
        const key = { answer: c.answer, explain: c.explain || '' };
        if(c.q_en && c.options_en && c.options_en.length === 4) { pub.q_en = c.q_en; pub.options_en = c.options_en; }
        if(c.explain_en) key.explain_en = c.explain_en;
        b.set(doc(db, "daily_challenges", id), pub);
        b.set(doc(db, "daily_keys", id), key);
      });
      await b.commit();
    }
    return true;
  } catch(e) { console.error("Save challenges error:", e); return false; }
}
async function deleteChallenge(id) {
  await waitForFirebase();
  const { doc, writeBatch } = window.firebaseFunctions;
  try {
    const b = writeBatch(window.firebaseDB);
    b.delete(doc(window.firebaseDB, "daily_challenges", id));
    b.delete(doc(window.firebaseDB, "daily_keys", id));
    await b.commit();
    return true;
  } catch(e) { console.error("Delete challenge error:", e); return false; }
}
async function getChallengeStats(day, sector) {
  await waitForFirebase();
  const { collection, getDocs, query, where } = window.firebaseFunctions;
  try {
    const s = await getDocs(query(collection(window.firebaseDB, "daily_attempts"), where("day", "==", day), where("sector", "==", sector)));
    const rows = s.docs.map(d => d.data());
    return { total: rows.length, right: rows.filter(r => r.correct).length };
  } catch(e) { console.error("Challenge stats error:", e); return null; }
}


/*===== MONTHLY TOP MEMBERS (published by admin into pub_monthly/{YYYY-MM}) =====*/
async function loadMonthlyTops() {
  try {
    await waitForFirebase();
    const { collection, getDocs } = window.firebaseFunctions;
    const s = await getDocs(collection(window.firebaseDB, 'pub_monthly'));
    const list = s.docs.map(x => ({ id: x.id, ...x.data() }));
    list.sort((a, b) => String(b.month || b.id).localeCompare(String(a.month || a.id)));
    return list;
  } catch(e) { console.error('Load monthly tops error:', e); return []; }
}
