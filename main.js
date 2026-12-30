/* safety net: if an older cached render.js is loaded, these keep the event lists working */
if(typeof evTypeOk !== 'function') {
  window.isSeminar = o => !!o && o.type === 'seminar';
  window.evTypeOk = () => true;
  window.evIcon = o => (o && o.type === 'seminar') ? '🎤' : '🏆';
  window.evChips = o => `<span class="chip">📅 ${o.date || 'TBA'}</span><span class="chip">🏷️ ${o.cat}</span>${o.venue ? `<span class="chip">📍 ${o.venue}</span>` : ''}`;
}
/*===== SCROLL HEADER =====*/
window.addEventListener('scroll', () => {
  const header = document.getElementById('site-header');
  if(!header) return;
  if(window.scrollY > 50) header.classList.add('scrolled');
  else header.classList.remove('scrolled');
});

/*===== MOBILE NAV =====*/
function toggleMobileNav() {
  const nav = document.getElementById('hnav');
  if(!nav) return;
  const hamburger = document.querySelector('.hamburger');

  let backdrop = document.querySelector('.nav-backdrop');
  if(!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    backdrop.onclick = closeMobileNav;
    document.body.appendChild(backdrop);
  }

  const isOpen = nav.classList.toggle('open');
  backdrop.classList.toggle('open', isOpen);
  if(hamburger) hamburger.classList.toggle('active', isOpen);
}

function closeMobileNav() {
  const nav = document.getElementById('hnav');
  const hamburger = document.querySelector('.hamburger');
  const backdrop = document.querySelector('.nav-backdrop');
  if(nav) nav.classList.remove('open');
  if(hamburger) hamburger.classList.remove('active');
  if(backdrop) backdrop.classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.h-nav a').forEach(a => {
    a.addEventListener('click', closeMobileNav);
  });
});

/*===== ACCOUNT NAV (logged-in users get a dropdown: My Profile / My Events / My Results) =====*/
async function navLogout() {
  try {
    if(window.firebaseAuth && window.firebaseAuthFunctions) {
      await window.firebaseAuthFunctions.signOut(window.firebaseAuth);
    }
  } catch(err) { console.error('Logout error:', err); }
  window.location.href = 'index.html';
}

function navRenderLoggedIn(user) {
  // home page: a logged-in visitor does not need the Sign Up button or the "create an account" box
  const su = document.getElementById('nav-signup-link'); if(su) su.remove();
  const ha = document.getElementById('hero-auth'); if(ha) ha.style.display = 'none';
  const link = document.getElementById('nav-account-link');
  if(!link) return; // already replaced on this page, or this page has no account link

  const initial = (user.email || '?').charAt(0).toUpperCase();
  const name = (user.email || '').split('@')[0];

  const wrap = document.createElement('div');
  wrap.className = 'nav-acc-wrap';
  wrap.innerHTML = `
    <button type="button" class="nav-acc-trigger" id="nav-acc-trigger" aria-haspopup="true" aria-expanded="false">
      <span class="nav-acc-avatar">${initial}</span>
      <span class="nav-acc-name">${name}</span>
      <span class="nav-acc-caret">▾</span>
    </button>
    <div class="nav-acc-menu" id="nav-acc-menu">
      <div class="nav-acc-email">${user.email}</div>
      <a href="dashboard.html#profile">👤 My Profile</a>
      <a href="dashboard.html#events">🎟️ My Events</a>
      <a href="dashboard.html#results">📊 My Results</a>
      <a href="admin.html" id="nav-acc-admin" style="display:none;">🛠️ Admin Panel</a>
      <button type="button" class="nav-acc-logout" onclick="navLogout()">🚪 Log Out</button>
    </div>
  `;
  link.replaceWith(wrap);

  const trigger = wrap.querySelector('.nav-acc-trigger');
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = wrap.classList.toggle('open');
    trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
  // Clicking a real link inside the dropdown should also close the mobile nav panel, same as the other nav links.
  wrap.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMobileNav));

  // Staff/admin users get an extra shortcut — fetched lazily so it never blocks the dropdown itself.
  if(typeof getMyAccess === 'function') {
    getMyAccess(user.uid).then(a => {
      if(a && (a.permissions || []).length) {
        const adminLink = document.getElementById('nav-acc-admin');
        if(adminLink) adminLink.style.display = 'flex';
      }
    }).catch(() => {});
  }
}

function navRenderLoggedOut() {
  // Only matters if a dropdown was already rendered on this page (e.g. the session expired without a reload) —
  // on a normal logged-out page load, #nav-account-link is already the plain "Account" link and nothing needs to change.
  const wrap = document.querySelector('.nav-acc-wrap');
  if(!wrap) return;
  const link = document.createElement('a');
  link.href = 'account.html';
  link.id = 'nav-account-link';
  link.textContent = '🔐 Account';
  wrap.replaceWith(link);
  link.addEventListener('click', closeMobileNav);
}

document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.nav-acc-wrap.open');
  if(wrap && !wrap.contains(e.target)) wrap.classList.remove('open');
});

document.addEventListener('DOMContentLoaded', () => {
  const check = setInterval(() => {
    if(window.firebaseAuth && window.firebaseAuthFunctions) {
      clearInterval(check);
      window.firebaseAuthFunctions.onAuthStateChanged(window.firebaseAuth, (user) => {
        if(user && user.emailVerified) navRenderLoggedIn(user);
        else navRenderLoggedOut();
      });
    }
  }, 200);
});

/*===== SCROLL TO TOP BUTTON =====*/
(function() {
  const btn = document.createElement('button');
  btn.className = 'scroll-top-btn';
  btn.id = 'scroll-top-btn';
  btn.setAttribute('aria-label', 'Scroll to top');
  btn.innerHTML = '↑';
  btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  document.addEventListener('DOMContentLoaded', () => {
    document.body.appendChild(btn);
  });

  window.addEventListener('scroll', () => {
    btn.classList.toggle('show', window.scrollY > 400);
  });
})();

/*===== TOAST =====*/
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
  const moreBtn = document.querySelector('.nav-more-btn');
  if(moreBtn) moreBtn.classList.toggle('active', !!document.querySelector('.nav-more-menu a.active'));
}

/*===== NAV "MORE" DROPDOWN =====*/
document.addEventListener('click', e => {
  const wrap = document.querySelector('.nav-more');
  if(!wrap) return;
  const btn = e.target.closest('.nav-more-btn');
  if(btn) {
    const open = wrap.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  } else if(!e.target.closest('.nav-more-menu')) {
    wrap.classList.remove('open');
  }
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') { const w = document.querySelector('.nav-more'); if(w) w.classList.remove('open'); }
});

/*===== EMAIL VALIDATION =====*/
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/*===== CONTACT FORM (EmailJS + Firestore) =====*/
async function submitContact(e) {
  if(e) e.preventDefault();

  const name = document.getElementById('cf-name')?.value.trim();
  const email = document.getElementById('cf-email')?.value.trim();
  const subject = document.getElementById('cf-subject')?.value.trim();
  const message = document.getElementById('cf-message')?.value.trim();

  if(!name) return toast("Please enter your name!", true);
  if(!email) return toast("Please enter your email!", true);
  if(!isValidEmail(email)) return toast("Please enter a valid email!", true);
  if(!message) return toast("Please enter your message!", true);

  const btn = document.querySelector('.cf-btn');
  const originalText = btn.textContent;
  btn.textContent = '⏳ Sending...';
  btn.disabled = true;

  try {
    // 1. Send Email via EmailJS
    const emailParams = {
      from_name: name,
      from_email: email,
      subject: subject || 'Contact from ' + name,
      message: message
    };

    // Wait for EmailJS to load
    if(typeof emailjs !== 'undefined') {
      await emailjs.send(
        window.EMAILJS_CONFIG.serviceId,
        window.EMAILJS_CONFIG.templateId,
        emailParams,
        window.EMAILJS_CONFIG.publicKey
      );
    }

    // 2. Save to Firestore
    await addMessage({
      name, email, subject: subject || '', message
    });

    // Success
    toast("Message sent successfully! ✅");
    
    // Reset form
    document.getElementById('cf-name').value = '';
    document.getElementById('cf-email').value = '';
    document.getElementById('cf-subject').value = '';
    document.getElementById('cf-message').value = '';

  } catch(err) {
    console.error("Contact form error:", err);
    toast("Failed to send. Please try again!", true);
  } finally {
    btn.textContent = originalText;
    btn.disabled = false;
  }
}

/*===== REGISTRATION FORM =====*/
async function submitRegistration(e) {
  if(e) e.preventDefault();

  // Defense in depth: even though the UI hides this form until logged in
  // with a complete profile, double-check here too.
  const user = window.firebaseAuth && window.firebaseAuth.currentUser;
  if(!user || !user.emailVerified) {
    return toast("রেজিস্ট্রেশন করতে আগে account দিয়ে Log In করতে হবে।", true);
  }

  const profile = window.rfCurrentProfile;
  if(!profile || !profile.firstName || !profile.lastName || !profile.phone) {
    return toast("আগে Dashboard থেকে তোমার Profile সম্পূর্ণ করো।", true);
  }
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();

  const email = user.email; // always the verified account email — never trust a form field for this
  const olympiad = document.getElementById('rf-olympiad')?.value;
  const segs = segPicked('rf');
  const segment = segs.join(', ');
  const txnId = document.getElementById('rf-txnid')?.value.trim();
  const msg = document.getElementById('rf-message')?.value.trim();

  if(!olympiad) return toast("Please select an olympiad!", true);

  const selectedOlympiad = (typeof getOlympiads === 'function' ? getOlympiads() : []).find(o => o.title === olympiad);
  const needsSegment = selectedOlympiad && (selectedOlympiad.segments || []).length > 0;
  const isPaid = selectedOlympiad && selectedOlympiad.fee;

  if(needsSegment && !segment) return toast("একটা Segment সিলেক্ট করো!", true);
  if(isPaid && !txnId) return toast("Transaction ID দিতে হবে — এটা Paid Event!", true);

  if(selectedOlympiad && isRegDeadlinePassed(selectedOlympiad)) return toast("এই ইভেন্টের রেজিস্ট্রেশনের সময় শেষ হয়ে গেছে।", true);
  const todo = await segTodo(olympiad, email, segs, needsSegment);
  if(!todo) return;
  const caCode = await caReadInput('rf-ca');
  if(caCode === false) return;

  const btn = document.querySelector('.rf-btn');
  const originalText = btn.textContent;
  btn.textContent = '⏳ Submitting...';
  btn.disabled = true;

  try {
    // Snapshot the participant's name/phone/school/class from their Profile at
    // the time of registration — so this record stays accurate even if they
    // edit their profile later, and so the admin can see everything in one place.
    const saved = await addRegistrationsFor({
      uid: user.uid, email, olympiad, transactionId: txnId, message: msg, refCode: caCode,
      name: fullName, phone: profile.phone,
      class: profile.classLevel || '', school: profile.institution || '',
      address: profile.district || ''
    }, todo);

    if(!saved) {
      toast("Failed to submit. Please try again!", true);
      return;
    }

    // remember that this person registered for this event (unlocks the participants' group link)
    let groupUrl = '';
    try {
      const evs = typeof getOlympiads === 'function' ? getOlympiads() : [];
      const oo = evs.find(x => String(x.title || '').trim().toLowerCase() === String(olympiad || '').trim().toLowerCase());
      const u0 = window.firebaseAuth && window.firebaseAuth.currentUser;
      if(oo && u0) { await ensureRegistered(oo.id, u0.uid); if(typeof segInfoHtml === 'function') groupUrl = await segInfoHtml(oo, todo.filter(Boolean), !oo.approvalRequired || oo.linkAtReg === true); else if(!oo.approvalRequired || oo.linkAtReg === true) groupUrl = groupLinkHtml(await getEventLink(oo.id)); }
    } catch(e2) { /* optional */ }

    // Send confirmation email — best-effort only. A missing/misconfigured
    // EmailJS setup or a failed send must never make a successful registration
    // look like a failure.
    if(typeof emailjs !== 'undefined' && window.EMAILJS_CONFIG && window.EMAILJS_CONFIG.serviceId) {
      try {
        const emailParams = {
          from_name: fullName,
          from_email: email,
          subject: `New Registration: ${olympiad}`,
          message: `
New Registration Received!

Name: ${fullName}
Email: ${email}
Phone: ${profile.phone}
Olympiad: ${olympiad}
Segment: ${todo.filter(Boolean).join(', ') || 'N/A'}
Transaction ID: ${txnId || 'N/A'}
Class: ${profile.classLevel || 'N/A'}
School: ${profile.institution || 'N/A'}
Registration ID: ${regCodesText()}

Message: ${msg || 'N/A'}
          `.trim()
        };

        await emailjs.send(
          window.EMAILJS_CONFIG.serviceId,
          window.EMAILJS_CONFIG.templateId,
          emailParams,
          window.EMAILJS_CONFIG.publicKey
        );
      } catch(emailErr) {
        console.error("Registration email notification failed (registration was still saved):", emailErr);
      }
    }

    toast("Registration successful! We'll contact you soon. ✅");

    // Reset form
    document.querySelectorAll('#rf-segbox input').forEach(i => i.checked = false);
    document.getElementById('rf-txnid').value = '';
    document.getElementById('rf-message').value = '';

    // Show success screen (optional)
    setTimeout(() => {
      const success = document.getElementById('reg-success');
      const formWrap = document.getElementById('reg-form-wrap') || document.getElementById('reg-form');
      if(success) {
        if(!document.getElementById('reg-code-box')) success.insertAdjacentHTML('beforeend', regCodeBoxHtml(window.lastRegCode));
        if(groupUrl && !document.getElementById('reg-group-link')) success.insertAdjacentHTML('beforeend', '<div id="reg-group-link">' + groupUrl + '</div>');
        success.style.display = 'block';
        if(formWrap) formWrap.style.display = 'none';      } else {
        // standalone register page has no success panel: show the ID right under the button
        const b = document.querySelector('.rf-btn');
        if(b && !document.getElementById('reg-code-box')) b.insertAdjacentHTML('afterend', regCodeBoxHtml(window.lastRegCode));
        toast('তোমার Registration ID: ' + (window.lastRegCode || ''));
      }
    }, 1000);

  } catch(err) {
    console.error("Registration error:", err);
    toast("Failed to submit. Please try again!", true);
  } finally {
    btn.textContent = originalText;
    btn.disabled = false;
  }
}

/*===== Registration ID box (shown to the participant after registering) =====*/
function regCodeBoxHtml(code) {
  if(!code) return '';
  // several segments registered at once -> one ID per segment
  const list = (window.lastRegList || []).length > 1 && window.lastRegList.some(x => x.code === code) ? window.lastRegList : [{ segment: '', code }];
  const rows = list.map(x =>
    '<div style="margin-top:8px;">' + (x.segment ? '<div style="font-size:.78rem;font-weight:700;">' + String(x.segment).replace(/</g, '&lt;') + '</div>' : '')
    + '<div style="font-family:monospace;font-size:1.25rem;font-weight:800;letter-spacing:2px;">' + x.code + '</div>'
    + '<button type="button" onclick="copyRegCode(\'' + x.code + '\')" style="margin-top:4px;background:#2563eb;color:#fff;border:none;border-radius:999px;padding:5px 14px;font-size:.75rem;font-weight:700;cursor:pointer;">📋 Copy</button></div>').join('');
  return '<div id="reg-code-box" style="margin:14px auto 4px;max-width:320px;background:rgba(37,99,235,.10);border:1.5px dashed #3b82f6;border-radius:14px;padding:12px 14px;text-align:center;">'
    + '<div style="font-size:.74rem;opacity:.8;">তোমার Registration ID' + (list.length > 1 ? ' (প্রতি সেগমেন্টে আলাদা)' : '') + '</div>' + rows
    + '<div style="font-size:.7rem;opacity:.7;margin-top:8px;">এই ID টা সেভ করে রাখো। Dashboard-এও দেখতে পাবে।</div></div>';
}
function regCodesText() {
  const l = window.lastRegList || [];
  return l.length ? l.map(x => (x.segment ? x.segment + ': ' : '') + x.code).join(' | ') : (window.lastRegCode || 'N/A');
}

/*===== Multi-select segment checkboxes (one registration record per ticked segment) =====*/
function segPickerHtml(prefix, segs) {
  return '<div id="' + prefix + '-segbox" style="display:flex;flex-direction:column;gap:6px;">'
    + (segs || []).map(s => '<label style="display:flex;gap:10px;align-items:center;border:1px solid rgba(148,163,184,.35);border-radius:10px;padding:9px 12px;cursor:pointer;font-weight:600;">'
      + '<input type="checkbox" value="' + String(s).replace(/"/g, '&quot;') + '" style="width:18px;height:18px;flex:none;"> <span>' + String(s).replace(/</g, '&lt;') + '</span></label>').join('')
    + '</div><div style="font-size:.74rem;opacity:.75;margin-top:6px;">এক বা একাধিক সেগমেন্ট বেছে নিতে পারো। প্রতিটার জন্য আলাদা Registration ID পাবে।</div>';
}
function segPicked(prefix) { return Array.from(document.querySelectorAll('#' + prefix + '-segbox input:checked')).map(i => i.value); }
// segments still to register (already-registered ones are skipped); null = nothing left to do
async function segTodo(title, email, segs, needsSegment) {
  const todo = needsSegment ? segs : [''];
  const dups = [];
  for(const s of todo) { if(await alreadyRegistered(title, email, s)) dups.push(s); }
  if(dups.length === todo.length) { toast(needsSegment ? "তুমি এই সেগমেন্টে আগেই রেজিস্ট্রেশন করেছো। অন্য সেগমেন্ট বেছে নাও।" : "তুমি এই ইভেন্টে আগেই রেজিস্ট্রেশন করেছো।", true); return null; }
  if(dups.length) toast('আগেই রেজিস্ট্রেশন আছে, তাই বাদ গেলো: ' + dups.join(', '));
  return todo.filter(s => !dups.includes(s));
}
async function addRegistrationsFor(base, todo) {
  const results = [];
  for(const s of todo) {
    const ok = await addRegistration(Object.assign({}, base, { segment: s }));
    if(ok) results.push({ segment: s, code: window.lastRegCode });
  }
  window.lastRegList = results;
  if(results.length) window.lastRegCode = results[0].code;
  if(results.length && results.length < todo.length) toast('কিছু সেগমেন্টে রেজিস্ট্রেশন হয়নি, আবার চেষ্টা করো।', true);
  return results.length > 0;
}
function copyRegCode(c) {
  try { navigator.clipboard.writeText(c).then(() => toast('Copied: ' + c)); }
  catch(e) { toast(c); }
}

/*===== INLINE REGISTRATION SUBMIT (from the event modal) =====*/
async function submitInlineRegistration(olympiadId) {
  const user = window.firebaseAuth && window.firebaseAuth.currentUser;
  if(!user || !user.emailVerified) {
    return toast("রেজিস্ট্রেশন করতে আগে account দিয়ে Log In করতে হবে।", true);
  }

  const o = (typeof getOlympiads === 'function' ? getOlympiads() : []).find(x => x.id === olympiadId);
  if(!o) return toast("Event not found!", true);

  const profile = await getRegisteredUserById(user.uid);
  if(!profile || !profile.firstName || !profile.lastName || !profile.phone) {
    return toast("আগে Dashboard থেকে তোমার Profile সম্পূর্ণ করো।", true);
  }
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const email = user.email;

  const segs = segPicked('im');
  const segment = segs.join(', ');
  const txnId = document.getElementById('im-txnid')?.value.trim() || '';
  const msg = document.getElementById('im-message')?.value.trim() || '';

  const needsSegment = (o.segments || []).length > 0;
  const isPaid = !!o.fee;

  if(needsSegment && !segment) return toast("একটা Segment সিলেক্ট করো!", true);
  if(isPaid && !txnId) return toast("Transaction ID দিতে হবে — এটা Paid Event!", true);

  if(isRegDeadlinePassed(o)) return toast("এই ইভেন্টের রেজিস্ট্রেশনের সময় শেষ হয়ে গেছে।", true);
  const todo = await segTodo(o.title, email, segs, needsSegment);
  if(!todo) return;
  const caCode = await caReadInput('im-ca');
  if(caCode === false) return;

  if(!confirm('"' + o.title + '" এ রেজিস্ট্রেশন নিশ্চিত করবে?\n\nOK চাপলে তোমার নাম অ্যাডমিনের তালিকায় যাবে।')) return;
  const btn = document.querySelector('.im-submit-btn');
  const originalText = btn ? btn.textContent : '';
  if(btn) { btn.textContent = '⏳ Submitting...'; btn.disabled = true; }

  try {
    const saved = await addRegistrationsFor({
      uid: user.uid, email, olympiad: o.title, transactionId: txnId, message: msg, refCode: caCode,
      name: fullName, phone: profile.phone,
      class: profile.classLevel || '', school: profile.institution || '',
      address: profile.district || ''
    }, todo);

    if(!saved) {
      toast("Failed to submit. Please try again!", true);
      if(btn) { btn.textContent = originalText; btn.disabled = false; }
      return;
    }

    if(typeof emailjs !== 'undefined' && window.EMAILJS_CONFIG && window.EMAILJS_CONFIG.serviceId) {
      try {
        await emailjs.send(
          window.EMAILJS_CONFIG.serviceId,
          window.EMAILJS_CONFIG.templateId,
          {
            from_name: fullName,
            from_email: email,
            subject: `New Registration: ${o.title}`,
            message: `New Registration Received!\n\nName: ${fullName}\nEmail: ${email}\nPhone: ${profile.phone}\nOlympiad: ${o.title}\nSegment: ${todo.filter(Boolean).join(', ') || 'N/A'}\nTransaction ID: ${txnId || 'N/A'}\nClass: ${profile.classLevel || 'N/A'}\nSchool: ${profile.institution || 'N/A'}\nRegistration ID: ${regCodesText()}\n\nMessage: ${msg || 'N/A'}`
          },
          window.EMAILJS_CONFIG.publicKey
        );
      } catch(emailErr) {
        console.error("Registration email notification failed (registration was still saved):", emailErr);
      }
    }

    await ensureRegistered(o.id, user.uid);

    toast("Registration successful! We'll contact you soon. ✅");
    const reg = document.getElementById('m-reg');
    if(reg) {
      reg.innerHTML = `
        <div class="modal-reg-section" style="text-align:center;">
          <div style="font-size:2rem;margin-bottom:8px;">🎉</div>
          <h4 style="font-family:var(--display);font-weight:600;margin-bottom:6px;">Registered!</h4>
          <p style="color:var(--muted);font-size:.85rem;">তোমার registration পেয়েছি। Dashboard-এ গিয়ে পরে এটা দেখতে পারবে।</p>
          ${regCodeBoxHtml(window.lastRegCode)}
          ${o.approvalRequired ? '<p style="color:#fbbf24;font-size:.85rem;margin-top:10px;">⏳ Your registration is waiting for admin approval. You will be able to take the exam once it is approved.</p>' : ''}
          <div id="m-group-link"></div>
        </div>`;
      if(typeof segInfoHtml === 'function') segInfoHtml(o, todo.filter(Boolean), !o.approvalRequired || o.linkAtReg === true).then(h => { const gl = document.getElementById('m-group-link'); if(gl && h) gl.innerHTML = h; });
      else if(!o.approvalRequired || o.linkAtReg === true) getEventLink(o.id).then(u => { const gl = document.getElementById('m-group-link'); if(gl && u) gl.innerHTML = groupLinkHtml(u); });
    }
  } catch(err) {
    console.error("Registration error:", err);
    toast("Failed to submit. Please try again!", true);
    if(btn) { btn.textContent = originalText; btn.disabled = false; }
  }
}

/*===== INLINE REGISTRATION SUBMIT — via a linked custom Form Builder form =====*/
async function submitInlineCustomRegistration(olympiadId, formId) {
  const user = window.firebaseAuth && window.firebaseAuth.currentUser;
  if(!user || !user.emailVerified) {
    return toast("রেজিস্ট্রেশন করতে আগে account দিয়ে Log In করতে হবে।", true);
  }

  const o = (typeof getOlympiads === 'function' ? getOlympiads() : []).find(x => x.id === olympiadId);
  if(!o) return toast("Event not found!", true);

  const profile = await getRegisteredUserById(user.uid);
  if(!profile || !profile.firstName || !profile.lastName || !profile.phone) {
    return toast("আগে Dashboard থেকে তোমার Profile সম্পূর্ণ করো।", true);
  }
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const email = user.email;

  const customForm = await getCustomFormById(formId);
  if(!customForm) return toast("Form not found!", true);

  const needsSegment = (o.segments || []).length > 0;
  const segs = segPicked('im');
  if(needsSegment && !segs.length) return toast("একটা Segment সিলেক্ট করো!", true);

  const answers = {};
  for(const f of (customForm.fields || [])) {
    if(f.type === 'section') continue;
    const val = getCustomRegFieldValue(f);
    const isEmpty = Array.isArray(val) ? val.length === 0 : !val;
    if(f.required && isEmpty) return toast(`"${f.label}" পূরণ করো!`, true);
    answers[f.id] = val;
  }

  if(isRegDeadlinePassed(o)) return toast("এই ইভেন্টের রেজিস্ট্রেশনের সময় শেষ হয়ে গেছে।", true);
  const todo = await segTodo(o.title, email, segs, needsSegment);
  if(!todo) return;
  const caCode = await caReadInput('im-ca');
  if(caCode === false) return;

  if(!confirm('"' + o.title + '" এ রেজিস্ট্রেশন নিশ্চিত করবে?\n\nOK চাপলে তোমার নাম অ্যাডমিনের তালিকায় যাবে।')) return;
  const btn = document.querySelector('.im-submit-btn');
  const originalText = btn ? btn.textContent : '';
  if(btn) { btn.textContent = '⏳ Submitting...'; btn.disabled = true; }

  try {
    // 1. Save the full answers against the linked Form Builder form, so the
    // admin can review them under Form Builder → Responses.
    const formSaved = await addFormResponse({ formId, answers, uid: user.uid, email, olympiad: o.title, segment: todo.filter(Boolean).join(', ') });
    if(!formSaved.success) {
      toast("Failed to submit. Please try again!", true);
      if(btn) { btn.textContent = originalText; btn.disabled = false; }
      return;
    }

    // 2. Also log a lightweight entry in the main Registrations list, so the
    // admin sees "who registered for what" in one place without having to
    // dig through every linked form separately.
    // one registration record per ticked segment (each gets its own Reg ID)
    const regOk = await addRegistrationsFor({
      uid: user.uid, email, olympiad: o.title,
      name: fullName, phone: profile.phone,
      class: profile.classLevel || '', school: profile.institution || '',
      address: profile.district || '',
      transactionId: '', refCode: caCode,
      message: `[Custom form responses — see Form Builder → "${customForm.title}" → Responses]`
    }, todo);
    if(!regOk) {
      toast("Failed to submit. Please try again!", true);
      if(btn) { btn.textContent = originalText; btn.disabled = false; }
      return;
    }

    await ensureRegistered(o.id, user.uid);

    toast("Registration successful! We'll contact you soon. ✅");
    const reg = document.getElementById('m-reg');
    if(reg) {
      reg.innerHTML = `
        <div class="modal-reg-section" style="text-align:center;">
          <div style="font-size:2rem;margin-bottom:8px;">🎉</div>
          <h4 style="font-family:var(--display);font-weight:600;margin-bottom:6px;">Registered!</h4>
          <p style="color:var(--muted);font-size:.85rem;">তোমার registration পেয়েছি। Dashboard-এ গিয়ে পরে এটা দেখতে পারবে।</p>
          ${regCodeBoxHtml(window.lastRegCode)}
          ${o.approvalRequired ? '<p style="color:#fbbf24;font-size:.85rem;margin-top:10px;">⏳ Your registration is waiting for admin approval. You will be able to take the exam once it is approved.</p>' : ''}
          <div id="m-group-link"></div>
        </div>`;
      if(typeof segInfoHtml === 'function') segInfoHtml(o, todo.filter(Boolean), !o.approvalRequired || o.linkAtReg === true).then(h => { const gl = document.getElementById('m-group-link'); if(gl && h) gl.innerHTML = h; });
      else if(!o.approvalRequired || o.linkAtReg === true) getEventLink(o.id).then(u => { const gl = document.getElementById('m-group-link'); if(gl && u) gl.innerHTML = groupLinkHtml(u); });
    }
  } catch(err) {
    console.error("Custom registration error:", err);
    toast("Failed to submit. Please try again!", true);
    if(btn) { btn.textContent = originalText; btn.disabled = false; }
  }
}

/*===== POPULATE OLYMPIAD DROPDOWN =====*/
function populateOlympiadDropdown() {
  const select = document.getElementById('rf-olympiad');
  if(!select) return;

  const olympiads = getOlympiads().filter(o => isRegOpen(o));

  select.innerHTML = '<option value="">-- Select an Olympiad --</option>';

  if(olympiads.length === 0) {
    select.innerHTML += '<option disabled>No open registrations available</option>';
    return;
  }

  // Check if URL has olympiad param
  const urlParams = new URLSearchParams(window.location.search);
  const preSelected = urlParams.get('olympiad');

  olympiads.forEach(o => {
    const opt = document.createElement('option');
    opt.value = o.title;
    opt.textContent = o.title;
    if(preSelected && preSelected === o.title) opt.selected = true;
    select.appendChild(opt);
  });

  onOlympiadSelectChange();
}

/*===== SHOW/HIDE SEGMENT + TRANSACTION ID BASED ON SELECTED EVENT =====*/
function onOlympiadSelectChange() {
  const select = document.getElementById('rf-olympiad');
  const segWrap = document.getElementById('rf-segment-wrap');
  const segSelect = document.getElementById('rf-segment');
  const feeNote = document.getElementById('rf-fee-note');
  const txnWrap = document.getElementById('rf-txn-wrap');
  if(!select || typeof getOlympiads !== 'function') return;

  const o = getOlympiads().find(x => x.title === select.value);

  // Segments
  if(o && (o.segments || []).length > 0 && segSelect) {
    segSelect.innerHTML = segPickerHtml('rf', o.segments);
    if(segWrap) segWrap.style.display = 'block';
  } else {
    if(segWrap) segWrap.style.display = 'none';
    if(segSelect) segSelect.innerHTML = '';
  }

  // Paid event → show fee note + require Transaction ID
  if(o && o.fee && feeNote && txnWrap) {
    feeNote.style.display = 'block';
    feeNote.innerHTML = `💰 <strong>Registration Fee: ${o.fee}</strong><br><span style="font-size:.8rem;color:var(--muted);">পেমেন্ট সম্পন্ন করে নিচে Transaction ID দাও। একাধিক সেগমেন্ট বাছলে সবগুলোর জন্য এই Transaction ID-ই জমা হবে।</span>`;
    txnWrap.style.display = 'block';
  } else {
    if(feeNote) feeNote.style.display = 'none';
    if(txnWrap) txnWrap.style.display = 'none';
    const tx = document.getElementById('rf-txnid'); if(tx) tx.value = '';
  }
}

/*===== KEYBOARD EVENTS =====*/
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') {
    const modal = document.getElementById('o-modal');
    const lb = document.getElementById('lb');
    if(modal && modal.classList.contains('open')) closeModal();
    if(lb && lb.classList.contains('open')) closeLB();
  }
});

/*===== FOOTER DYNAMIC DATA =====*/
function renderFooter() {
  const h = getHome();
  const fdesc = document.getElementById('f-desc');
  // contact.html has these ids twice (contact card + footer) – update every match
  document.querySelectorAll('[id="f-email"]').forEach(e => { e.textContent = h.femail; e.href = 'mailto:' + h.femail; });
  document.querySelectorAll('[id="f-phone"]').forEach(e => { e.textContent = h.fphone; e.href = 'tel:' + h.fphone; });
  document.querySelectorAll('[id="f-addr"]').forEach(e => { e.textContent = h.faddr; });
  if(fdesc) fdesc.textContent = h.fdesc;
}

/*===== FILTER OLYMPIADS =====*/
function filterOlympiads(query, status) {
  const grid = document.getElementById('olymp-grid');
  if(!grid) return;

  const olympiads = getOlympiads();
  grid.innerHTML = '';

  const filtered = olympiads.filter(o => {
    const matchQuery = !query ||
      o.title.toLowerCase().includes(query.toLowerCase()) ||
      (o.cat && o.cat.toLowerCase().includes(query.toLowerCase())) ||
      (o.desc && o.desc.toLowerCase().includes(query.toLowerCase()));
    const matchStatus = !status || status === 'all' || o.status === status;
    return matchQuery && matchStatus && (typeof evTypeOk === 'function' ? evTypeOk(o) : true);
  });

  if(filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="ei">🔍</div>
        <p>No olympiads found matching your search.</p>
      </div>`;
    return;
  }

  filtered.forEach((o) => {
    const idx = olympiads.indexOf(o);
    const card = document.createElement('div');
    card.className = 'o-card';
    card.onclick = () => openModal(idx);
    card.innerHTML = `
      ${o.img ? `<img src="${o.img}" class="o-card-img" alt="${o.title}">` : `<div class="o-card-noimg">${evIcon(o)}</div>`}
      <div class="o-card-badge">${o.status}</div>
      <div class="o-card-body">
        <h3 class="o-card-title">${o.title}</h3>
        <div class="o-chips">${evChips(o)}</div>
        <p class="o-card-desc">${o.desc}</p>
        <button class="rm-btn">Read More</button>
        ${(typeof quizTakeButtonHtml === 'function') ? quizTakeButtonHtml(o) : ''}
      </div>`;
    grid.appendChild(card);
  });
}

/*===== BACK TO TOP =====*/
window.addEventListener('scroll', () => {
  const btn = document.getElementById('back-to-top');
  if(!btn) return;
  if(window.scrollY > 400) btn.style.display = 'flex';
  else btn.style.display = 'none';
});

function backToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/*===== PAGE INIT =====*/
document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  renderFooter();

  const page = window.location.pathname.split('/').pop() || 'index.html';

  // Wait for data to load then render
  const check = setInterval(() => {
    if(typeof getHome === 'function' && getHome()) {
      clearInterval(check);
      
      if(page === 'index.html' || page === '') {
        if(typeof renderHome === 'function') renderHome();
        if(typeof renderOlympiads === 'function') renderOlympiads();
        if(typeof renderGallery === 'function') renderGallery();
        if(typeof renderNews === 'function') renderNews();
      } else if(page === 'olympiads.html' || page === 'events.html') {
        if(typeof renderOlympiads === 'function') renderOlympiads();
      } else if(page === 'gallery.html') {
        if(typeof renderGallery === 'function') renderGallery();
      } else if(page === 'news.html') {
        if(typeof renderNews === 'function') renderNews();
      } else if(page === 'contact.html') {
        if(typeof renderHome === 'function') renderHome();
      } else if(page === 'register.html') {
        populateOlympiadDropdown();
      } else if(page === 'admin.html') {
        if(typeof checkAdminAuth === 'function') checkAdminAuth();
      }

      renderFooter();
    }
  }, 200);
});

/*===== LOGIN ENTER KEY =====*/
document.addEventListener('keydown', e => {
  if(e.key === 'Enter') {
    const lu = document.getElementById('lu');
    const lp = document.getElementById('lp');
    if(document.activeElement === lu || document.activeElement === lp) {
      if(typeof doLogin === 'function') doLogin();
    }
  }
});

/*===== REGISTER AGAIN =====*/
function registerAgain() {
  const success = document.getElementById('reg-success');
  const form = document.getElementById('reg-form-wrap');
  if(success) success.style.display = 'none';
  if(form) form.style.display = 'block';
  populateOlympiadDropdown();
}
