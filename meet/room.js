/* TalentVerse Meet – room (own UI on top of LiveKit) */
(function () {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const ROOM_ID = (params.get('r') || '').trim();
  let USER = null, ROOM = null, hintRole = 'audience', lk = null, joined = false;
  let pre = { mic: true, cam: true, stream: null };
  let LOBBY = [], lobbyUnsub = null, lobbyUnsubSelf = null, seenWaiting = new Set();
  let handTs = new Map(), spotId = null, chatOff = false, audioOnly = false, joinAlerts = true, joinedAt = 0, lastReact = 0;
  let hands = new Set(), unreadChat = 0, sideTab = 'chat', sideOpen = false, hbTimer = null, roomUnsub = null;
  const tiles = new Map();           // identity -> tile element
  const L = () => window.LivekitClient;

  function show(id) { ['v-msg', 'v-pre', 'v-call'].forEach(x => $(x).classList.toggle('hidden', x !== id)); document.body.classList.toggle('inroom', id === 'v-call'); }
  function msg(h, p) { $('msg-h').textContent = h; $('msg-p').textContent = p || ''; show('v-msg'); }
  const initial = n => ((n || '?').trim()[0] || '?').toUpperCase();

  /* ---------- start ---------- */
  mWatchAuth(async user => {
    if (joined) return;
    if (!user) { location.replace('index.html'); return; }
    USER = user;
    if (!ROOM_ID) return msg('Room not found', 'This link is not complete.');
    const cfg = window.MEET_CONFIG || {};
    if (!cfg.livekitUrl || !cfg.tokenUrl) return msg('Meetings are not set up yet', 'The admin needs to finish the setup (meet/config.js).');
    const { doc, getDoc, onSnapshot } = window.firebaseFunctions;
    try {
      const s = await getDoc(doc(window.firebaseDB, 'meet_rooms', ROOM_ID));
      if (!s.exists()) return msg('Room not found', 'It may have been deleted.');
      ROOM = { id: s.id, ...s.data() };
    } catch (e) { return msg('Could not open the room', 'Please check your connection and sign in again.'); }
    if (ROOM.status === 'ended') return msg('This session has ended', ROOM.title || '');
    const email = (USER.email || '').toLowerCase();
    const isHost = email === window.MEET_MAIN_EMAIL || email === (ROOM.hostEmail || '').toLowerCase();
    const isSpeaker = (ROOM.speakers || []).map(x => String(x).toLowerCase()).includes(email);
    hintRole = isHost ? 'host' : isSpeaker ? 'speaker' : 'audience';
    // watch status (waiting room + ended)
    roomUnsub = onSnapshot(doc(window.firebaseDB, 'meet_rooms', ROOM_ID), snap => {
      if (!snap.exists()) return;
      ROOM = { id: snap.id, ...snap.data() };
      if (ROOM.status === 'ended' && joined) { leave('The host ended this session.'); }
      updateJoinBtn();
    });
    setupPre();
  });

  /* ---------- pre-join ---------- */
  function canPublishHint() { return ROOM.mode === 'meeting' || hintRole !== 'audience'; }
  function setupPre() {
    $('pre-title').textContent = ROOM.title || 'Room';
    $('pre-sub').textContent = (ROOM.mode === 'seminar' ? 'Seminar' : 'Meeting') + (ROOM.startAt ? ' · ' + mFmtTime(ROOM.startAt) : '');
    $('pre-name').value = USER.displayName || (USER.email || '').split('@')[0];
    $('pv-ph').textContent = initial($('pre-name').value);
    $('pre-name').addEventListener('input', () => { $('pv-ph').textContent = initial($('pre-name').value); });
    const cp = canPublishHint();
    $('pre-toggles').classList.toggle('hidden', !cp);
    $('pv').classList.toggle('hidden', !cp);
    $('pre-note').textContent = cp ? (ROOM.mode === 'seminar' ? 'You are joining as ' + hintRole + '.' : 'Check your camera and microphone before joining.') :
      'This is a seminar — you will join as audience. You can use chat and raise your hand to ask something.';
    if (cp) { refreshPreBtns(); startPreview(); }
    $('pre-mic').onclick = () => { pre.mic = !pre.mic; refreshPreBtns(); };
    $('pre-cam').onclick = () => { pre.cam = !pre.cam; refreshPreBtns(); pre.cam ? startPreview() : stopPreview(); };
    $('join-btn').onclick = onJoinClick;
    updateJoinBtn();
    show('v-pre');
  }
  function refreshPreBtns() {
    $('pre-mic').classList.toggle('off', !pre.mic); $('pre-mic').textContent = pre.mic ? '🎤' : '🔇';
    $('pre-cam').classList.toggle('off', !pre.cam); $('pre-cam').textContent = pre.cam ? '📷' : '🚫';
  }
  async function startPreview() {
    if (!pre.cam || pre.stream || !navigator.mediaDevices) return;
    try {
      pre.stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const v = $('pv-vid'); v.srcObject = pre.stream; v.classList.remove('hidden'); $('pv-ph').classList.add('hidden');
    } catch (e) { pre.cam = false; refreshPreBtns(); }
  }
  function stopPreview() {
    if (pre.stream) { pre.stream.getTracks().forEach(t => t.stop()); pre.stream = null; }
    $('pv-vid').classList.add('hidden'); $('pv-ph').classList.remove('hidden');
  }
  function updateJoinBtn() {
    const b = $('join-btn'); if (!b || joined) return;
    const waiting = ROOM.status !== 'live' && hintRole !== 'host';
    b.disabled = waiting;
    b.textContent = waiting ? 'Waiting for the host to start…' : (hintRole === 'host' && ROOM.status !== 'live' ? 'Start & join' : 'Join');
  }

  /* ---------- waiting room ---------- */
  function needLobby() { return !!ROOM.waitingRoom && hintRole === 'audience'; }
  async function onJoinClick() {
    if (!needLobby()) return join();
    const btn = $('join-btn'); $('join-err').textContent = '';
    const { doc, getDoc, setDoc, onSnapshot } = window.firebaseFunctions;
    const ref = doc(window.firebaseDB, 'meet_rooms', ROOM_ID, 'lobby', USER.uid);
    const name = ($('pre-name').value || '').trim().slice(0, 40) || 'Guest';
    btn.disabled = true; btn.textContent = 'Asking to join…';
    try {
      const cur = await getDoc(ref);
      if (!(cur.exists() && cur.data().status === 'admitted')) {
        await setDoc(ref, { uid: USER.uid, name, email: (USER.email || '').toLowerCase(), status: 'waiting', ts: Date.now() });
      }
    } catch (e) { $('join-err').textContent = 'Could not ask to join. Please publish the latest Firestore rules.'; btn.disabled = false; updateJoinBtn(); return; }
    btn.textContent = 'Waiting for the host to let you in…';
    $('pre-note').textContent = 'The host will admit you shortly. Keep this page open.';
    if (lobbyUnsubSelf) lobbyUnsubSelf();
    lobbyUnsubSelf = onSnapshot(ref, s => {
      const st = s.exists() ? s.data().status : '';
      if (st === 'admitted') { lobbyUnsubSelf && lobbyUnsubSelf(); lobbyUnsubSelf = null; join(); }
      else if (st === 'denied') {
        lobbyUnsubSelf && lobbyUnsubSelf(); lobbyUnsubSelf = null;
        $('join-err').textContent = 'The host did not admit you.'; $('pre-note').textContent = ''; btn.disabled = false; updateJoinBtn();
      }
    });
  }
  function watchLobby() {
    if (lobbyUnsub || myRole() !== 'host') return;
    const { collection, onSnapshot } = window.firebaseFunctions;
    lobbyUnsub = onSnapshot(collection(window.firebaseDB, 'meet_rooms', ROOM_ID, 'lobby'), snap => {
      LOBBY = snap.docs.map(d => d.data()).filter(x => x.status === 'waiting').sort((a, b) => (a.ts || 0) - (b.ts || 0));
      const fresh = LOBBY.filter(x => !seenWaiting.has(x.uid));
      fresh.forEach(x => seenWaiting.add(x.uid));
      if (fresh.length) mToast((fresh[0].name || 'Someone') + (fresh.length > 1 ? ' and ' + (fresh.length - 1) + ' more are' : ' is') + ' waiting to join.');
      if (lk) renderAll();
    }, () => {});
  }
  async function setLobby(uid, status) {
    const { doc, updateDoc } = window.firebaseFunctions;
    await updateDoc(doc(window.firebaseDB, 'meet_rooms', ROOM_ID, 'lobby', uid), { status });
  }

  /* ---------- join ---------- */
  async function join() {
    const btn = $('join-btn'); $('join-err').textContent = ''; btn.disabled = true; btn.textContent = 'Connecting…';
    const name = ($('pre-name').value || '').trim().slice(0, 40) || 'Guest';
    try {
      if (hintRole === 'host' && ROOM.status !== 'live') {
        const { doc, updateDoc } = window.firebaseFunctions;
        await updateDoc(doc(window.firebaseDB, 'meet_rooms', ROOM_ID), { status: 'live' }).catch(() => {});
      }
      const t = await api({ action: 'join', room: ROOM_ID, name });
      stopPreview();
      lk = new (L().Room)({ adaptiveStream: true, dynacast: true });
      bindEvents();
      await lk.connect(window.MEET_CONFIG.livekitUrl, t.token);
      joined = true; window.__lk = lk; joinedAt = Date.now();
      $('c-title').textContent = ROOM.title || 'Room';
      show('v-call');
      const wantPub = t.canPublish;
      applyControlState();
      if (wantPub) {
        if (pre.mic && micOk(lk.localParticipant)) await lk.localParticipant.setMicrophoneEnabled(true).catch(() => mToast('Microphone is blocked.', true));
        if (pre.cam && camOk(lk.localParticipant)) await lk.localParticipant.setCameraEnabled(true).catch(() => mToast('Camera is blocked.', true));
      }
      try { await lk.startAudio(); } catch (e) {}
      renderAll();
      watchLobby();
      startAttendance(name);
    } catch (e) {
      console.error(e);
      const map = { 'not-live': 'The host has not started this session yet.', 'not-admitted': 'The host has not admitted you yet.', 'ended': 'This session has ended.', unauthorized: 'Please sign in again.', 'not-configured': 'The meeting server is not set up yet.' };
      $('join-err').textContent = map[e.message] || ('Could not join. Details: ' + (e && e.message ? e.message : String(e)).slice(0, 160));
      btn.disabled = false; updateJoinBtn();
      if (lk) { try { lk.disconnect(); } catch (x) {} lk = null; }
    }
  }
  async function api(body) {
    const idToken = await window.firebaseAuth.currentUser.getIdToken();
    const res = await fetch(window.MEET_CONFIG.tokenUrl, { method: 'POST', body: JSON.stringify({ ...body, idToken }) });
    const d = await res.json();
    if (!d.success) throw new Error(d.error || 'failed');
    return d;
  }

  /* ---------- LiveKit events ---------- */
  function bindEvents() {
    const E = L().RoomEvent;
    lk.on(E.ParticipantConnected, p => {
        if (myRole() === 'host') {
          // late joiners learn the current spotlight / chat mode
          if (spotId) sendData('spot', { id: spotId });
          if (chatOff) sendData('chatmode', { off: true });
          if (joinAlerts && Date.now() - joinedAt > 3000) mToast('➕ ' + (p.name || p.identity) + ' joined');
        }
        renderAll();
      })
      .on(E.TrackPublished, (pub) => { if (audioOnly) applyAudioOnly(); })
      .on(E.ParticipantDisconnected, p => {
        hands.delete(p.identity); handTs.delete(p.identity);
        if (spotId === p.identity) spotId = null;
        if (myRole() === 'host' && joinAlerts) mToast('➖ ' + (p.name || p.identity) + ' left');
        renderAll();
      })
      .on(E.TrackSubscribed, (track) => { if (track.kind === 'audio') { const el = track.attach(); el.style.display = 'none'; document.body.appendChild(el); } renderAll(); })
      .on(E.TrackUnsubscribed, (track) => { track.detach(); renderAll(); })
      .on(E.TrackMuted, renderAll).on(E.TrackUnmuted, renderAll)
      .on(E.LocalTrackPublished, renderAll).on(E.LocalTrackUnpublished, renderAll)
      .on(E.ParticipantMetadataChanged, renderAll)
      .on(E.ActiveSpeakersChanged, sp => {
        const ids = new Set(sp.map(s => s.identity));
        tiles.forEach((el, id) => el.classList.toggle('speaking', ids.has(id)));
      })
      .on(E.ParticipantPermissionsChanged, (prev, p) => { if (p === lk.localParticipant) onMyPermissions(prev); renderAll(); })
      .on(E.DataReceived, onData)
      .on(E.AudioPlaybackStatusChanged, () => { if (!lk.canPlaybackAudio) $('perm-note').textContent = 'Tap anywhere to turn on sound.'; $('perm-note').classList.toggle('hidden', lk.canPlaybackAudio); })
      .on(E.Disconnected, reason => { if (joined) leave(reason === L().DisconnectReason?.PARTICIPANT_REMOVED ? 'You were removed by the host.' : 'You were disconnected.'); });
    document.body.addEventListener('click', () => { if (lk && !lk.canPlaybackAudio) lk.startAudio().catch(() => {}); });
  }
  function myRole() { try { return JSON.parse(lk.localParticipant.metadata || '{}').role || hintRole; } catch (e) { return hintRole; } }
  function roleOf(p) { try { return JSON.parse(p.metadata || '{}').role || 'audience'; } catch (e) { return 'audience'; } }
  function onStage(p) { return ROOM.mode === 'meeting' || (p.permissions && p.permissions.canPublish); }
  function iCanPublish() { return !!(lk && lk.localParticipant.permissions && lk.localParticipant.permissions.canPublish); }
  // Host locks: a person cannot publish mic (source 2) / camera (source 1) unless the host allows it
  function srcOk(p, n, name) {
    const a = p && p.permissions && p.permissions.canPublishSources;
    if (!a || !a.length) return true;
    return a.indexOf(n) >= 0 || a.indexOf(name) >= 0;
  }
  function micOk(p) { return srcOk(p, 2, 'MICROPHONE'); }
  function camOk(p) { return srcOk(p, 1, 'CAMERA'); }
  async function onMyPermissions(prev) {
    const wasMic = !prev || srcOk({ permissions: prev }, 2, 'MICROPHONE'), wasCam = !prev || srcOk({ permissions: prev }, 1, 'CAMERA');
    const lp0 = lk.localParticipant;
    if (!wasMic && micOk(lp0)) { mToast('The host allowed your microphone. Tap 🎤 to speak.'); if (handUp) { setHandBtn(false); sendData('hand', { on: false }); hands.delete(lp0.identity); handTs.delete(lp0.identity); } }
    if (wasMic && !micOk(lp0)) mToast('The host turned off your microphone.', true);
    if (!wasCam && camOk(lp0)) mToast('The host allowed your camera. Tap 📷 to turn it on.');
    if (wasCam && !camOk(lp0)) mToast('The host turned off your camera.', true);
    applyControlState();
    if (iCanPublish() && !(prev && prev.canPublish)) {
      mToast('You are now on stage 🎤');
      hands.delete(lk.localParticipant.identity); setHandBtn(false);
      await lk.localParticipant.setMicrophoneEnabled(true).catch(() => {});
    } else if (!iCanPublish() && prev && prev.canPublish) mToast('You moved back to the audience.');
  }

  /* ---------- rendering ---------- */
  function allParticipants() { return [lk.localParticipant, ...Array.from(lk.remoteParticipants.values())]; }
  function renderAll() {
    if (!lk) return;
    const Track = L().Track;
    const ps = allParticipants();
    $('c-count').textContent = '👥 ' + ps.length;
    const stageList = ps.filter(onStage);
    const keep = new Set();
    const grid = $('grid');
    // screen share
    let screenTrack = null;
    for (const p of ps) { const pub = p.getTrackPublication(Track.Source.ScreenShare); if (pub && pub.track && !pub.isMuted) { screenTrack = pub.track; break; } }
    const sc = $('screen');
    if (screenTrack) {
      if (sc._t !== screenTrack) { sc.innerHTML = ''; sc.appendChild(screenTrack.attach()); sc._t = screenTrack; }
      sc.classList.remove('hidden');
    } else { sc.classList.add('hidden'); sc.innerHTML = ''; sc._t = null; }
    $('stage').classList.toggle('hasscreen', !!screenTrack);
    stageList.forEach(p => {
      keep.add(p.identity);
      let el = tiles.get(p.identity);
      if (!el) {
        el = document.createElement('div'); el.className = 'tile' + (p.isLocal ? ' me' : '');
        el.innerHTML = '<div class="av"></div><div class="nm"></div><div class="st"></div>';
        tiles.set(p.identity, el); grid.appendChild(el);
      }
      const nm = (p.name || p.identity) + (p.isLocal ? ' (You)' : '');
      el.querySelector('.nm').textContent = nm;
      el.querySelector('.av').textContent = initial(p.name || p.identity);
      const role = roleOf(p);
      el.querySelector('.st').innerHTML = (role === 'host' ? '<span>Host</span>' : '') + (p.isMicrophoneEnabled ? '' : '<span>🔇</span>') + (hands.has(p.identity) ? '<span>✋' + handNo(p.identity) + '</span>' : '');
      const pub = p.getTrackPublication(Track.Source.Camera);
      const tr = pub && pub.track && !pub.isMuted ? pub.track : null;
      let v = el.querySelector('video');
      if (tr) {
        if (!v || el._t !== tr) { if (v) v.remove(); v = tr.attach(); v.setAttribute('playsinline', ''); el.insertBefore(v, el.firstChild); el._t = tr; }
        el.querySelector('.av').style.display = 'none';
      } else { if (v) v.remove(); el._t = null; el.querySelector('.av').style.display = ''; }
    });
    tiles.forEach((el, id) => { if (!keep.has(id)) { el.remove(); tiles.delete(id); } });
    if (spotId && !tiles.has(spotId)) spotId = null;
    tiles.forEach((el, id) => el.classList.toggle('spot', id === spotId));
    grid.classList.toggle('hasspot', !!spotId);
    grid.classList.toggle('one', tiles.size === 1);
    renderPeople();
    const badge = hands.size + (myRole() === 'host' ? LOBBY.length : 0);
    $('hand-dot').textContent = badge; $('hand-dot').classList.toggle('hidden', !badge);
    $('b-ppl').title = 'People';
  }
  function renderPeople() {
    if (!lk) return;
    const iAmHost = myRole() === 'host';
    const rows = allParticipants().sort((a, b) => (handTs.get(a.identity) || Infinity) - (handTs.get(b.identity) || Infinity)).map(p => {
      const role = roleOf(p), stage = onStage(p), self = p.isLocal;
      let acts = '';
      if (iAmHost && !self) {
        if (ROOM.mode === 'seminar') acts += stage ? `<button class="btn sm ghost" data-a="demote" data-i="${mEsc(p.identity)}">To audience</button>` : `<button class="btn sm green" data-a="promote" data-i="${mEsc(p.identity)}">Bring on stage</button>`;
        if (stage) acts += `<button class="btn sm ghost" data-s="${spotId === p.identity ? '' : mEsc(p.identity)}">${spotId === p.identity ? '📌 Unpin' : '📌 Spotlight'}</button>`;
        if (role !== 'host' && stage) {
          acts += micOk(p) ? `<button class="btn sm ghost" data-a="lockuser" data-k="mic" data-i="${mEsc(p.identity)}">🔇 Mute</button>` : `<button class="btn sm green" data-a="allowuser" data-k="mic" data-i="${mEsc(p.identity)}">🎤 Allow mic</button>`;
          acts += camOk(p) ? `<button class="btn sm ghost" data-a="lockuser" data-k="cam" data-i="${mEsc(p.identity)}">🚫 Cam off</button>` : `<button class="btn sm green" data-a="allowuser" data-k="cam" data-i="${mEsc(p.identity)}">📷 Allow cam</button>`;
        }
        acts += `<button class="btn sm red" data-a="remove" data-i="${mEsc(p.identity)}">Remove</button>`;
      }
      return `<div class="pl"><div>${mEsc(p.name || p.identity)}${self ? ' (You)' : ''} ${hands.has(p.identity) ? '✋' + handNo(p.identity) : ''}<small>${role === 'host' ? 'Host' : stage && ROOM.mode === 'seminar' ? 'Speaker' : ROOM.mode === 'seminar' ? 'Audience' : 'Participant'}</small></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${acts}</div></div>`;
    });
    let top = '';
    if (iAmHost) {
      top += `<div class="hostctl"><button class="btn sm ghost" data-m="mic">🔇 Mute all</button><button class="btn sm ghost" data-m="cam">🚫 Cameras off</button><button class="btn sm green" data-m="allowmic">🎤 Allow all mics</button><button class="btn sm green" data-m="allowcam">📷 Allow all cams</button><button class="btn sm ghost" data-m="lowerhands">✋ Lower all hands</button><button class="btn sm ghost" data-m="chattoggle">${chatOff ? '💬 Turn chat on' : '💬 Turn chat off'}</button>${spotId ? '<button class="btn sm ghost" data-s="">📌 Clear spotlight</button>' : ''}</div>`;
      if (LOBBY.length) {
        top += `<div class="lobby"><div class="lobby-h">Waiting to join (${LOBBY.length}) <button class="btn sm green" data-l="all">Admit all</button></div>` +
          LOBBY.map(x => `<div class="pl"><div>${mEsc(x.name || 'Guest')}<small>${mEsc(x.email || '')}</small></div><div style="display:flex;gap:6px"><button class="btn sm green" data-l="ok" data-u="${mEsc(x.uid)}">Admit</button><button class="btn sm red" data-l="no" data-u="${mEsc(x.uid)}">Deny</button></div></div>`).join('') + '</div>';
      }
    }
    $('pane-ppl').innerHTML = top + rows.join('');
  }
  $('pane-ppl').addEventListener('click', async e => {
    const sb = e.target.closest('button[data-s]');
    if (sb) { spotId = sb.dataset.s || null; sendData('spot', { id: spotId }); renderAll(); return; }
    const mb = e.target.closest('button[data-m]');
    if (mb && mb.dataset.m === 'lowerhands') { hands.clear(); handTs.clear(); setHandBtn(false); sendData('handsdown', {}); renderAll(); mToast('All hands lowered.'); return; }
    if (mb && mb.dataset.m === 'chattoggle') { chatOff = !chatOff; sendData('chatmode', { off: chatOff }); refreshChatUi(); renderAll(); mToast(chatOff ? 'Chat is off for participants.' : 'Chat is on.'); return; }
    if (mb) {
      const mk = mb.dataset.m;
      const allow = mk.indexOf('allow') === 0, kind = mk.replace('allow', '');
      if (!allow) sendData('hostmute', { kind });
      mToast(allow ? (kind === 'mic' ? 'Everyone can use the microphone again.' : 'Everyone can use the camera again.')
                   : (kind === 'mic' ? 'Everyone is muted and locked. Only you can allow a mic.' : 'Everyone\'s camera is off and locked.'));
      api({ action: allow ? 'allowall' : 'muteall', room: ROOM_ID, kind }).catch(e => mToast('Could not do that (' + e.message + ').', true));
      return;
    }
    const lb = e.target.closest('button[data-l]');
    if (lb) {
      lb.disabled = true;
      try {
        if (lb.dataset.l === 'all') await Promise.all(LOBBY.map(x => setLobby(x.uid, 'admitted')));
        else await setLobby(lb.dataset.u, lb.dataset.l === 'ok' ? 'admitted' : 'denied');
      } catch (err) { mToast('Could not update (' + (err.code || err.message) + ').', true); lb.disabled = false; }
      return;
    }
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.dataset.i;
    if (a === 'remove' && !confirm('Remove this person from the room?')) return;
    b.disabled = true;
    try { await api({ action: a, room: ROOM_ID, identity: id, kind: b.dataset.k }); if (a === 'promote') hands.delete(id); if (a === 'remove') setLobby(id, 'denied').catch(() => {}); renderAll(); }
    catch (err) { mToast('Could not do that (' + err.message + ').', true); b.disabled = false; }
  });

  /* ---------- controls ---------- */
  function applyControlState() {
    const can = iCanPublish();
    ['b-mic', 'b-cam', 'b-scr'].forEach(id => { $(id).classList.toggle('hidden', !can); });
    if (!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)) $('b-scr').classList.add('hidden');
    $('b-hand').classList.toggle('hidden', myRole() === 'host' || (ROOM.mode === 'seminar' && can));
    syncBtns();
  }
  function syncBtns() {
    if (!lk) return;
    const lp = lk.localParticipant;
    $('b-mic').classList.toggle('off', !lp.isMicrophoneEnabled); $('b-mic').textContent = !micOk(lp) ? '🔒' : lp.isMicrophoneEnabled ? '🎤' : '🔇';
    $('b-cam').classList.toggle('off', !lp.isCameraEnabled); $('b-cam').textContent = !camOk(lp) ? '🔒' : lp.isCameraEnabled ? '📷' : '🚫';
    $('b-scr').classList.toggle('on', lp.isScreenShareEnabled);
  }
  setInterval(syncBtns, 700);
  $('b-mic').onclick = async () => { if (!micOk(lk.localParticipant)) { mToast('The host has locked your microphone. Tap ✋ to ask.', true); return; } try { await lk.localParticipant.setMicrophoneEnabled(!lk.localParticipant.isMicrophoneEnabled); } catch (e) { mToast('Microphone is blocked.', true); } syncBtns(); renderAll(); };
  $('b-cam').onclick = async () => { if (audioOnly) { mToast('Audio-only mode is on. Turn it off in ⋯ to use the camera.', true); return; } if (!camOk(lk.localParticipant)) { mToast('The host has locked your camera. Tap ✋ to ask.', true); return; } try { await lk.localParticipant.setCameraEnabled(!lk.localParticipant.isCameraEnabled); } catch (e) { mToast('Camera is blocked.', true); } syncBtns(); renderAll(); };
  $('b-scr').onclick = async () => { try { await lk.localParticipant.setScreenShareEnabled(!lk.localParticipant.isScreenShareEnabled); } catch (e) {} syncBtns(); renderAll(); };
  let handUp = false;
  function setHandBtn(on) { handUp = on; $('b-hand').classList.toggle('on', on); }
  $('b-hand').onclick = () => { setHandBtn(!handUp); const ts = Date.now(); sendData('hand', { on: handUp, ts }); const me = lk.localParticipant.identity; if (handUp) { hands.add(me); handTs.set(me, ts); } else { hands.delete(me); handTs.delete(me); } renderAll(); };
  $('b-leave').onclick = () => { if (confirm('Leave this room?')) leave(); };
  $('b-chat').onclick = () => toggleSide('chat'); $('b-ppl').onclick = () => toggleSide('ppl');
  $('tab-chat').onclick = () => setTab('chat'); $('tab-ppl').onclick = () => setTab('ppl');
  function toggleSide(tab) { if (sideOpen && sideTab === tab) { sideOpen = false; } else { sideOpen = true; setTab(tab); } $('side').classList.toggle('hidden', !sideOpen); }
  function setTab(t) {
    sideTab = t; sideOpen = true; $('side').classList.remove('hidden');
    $('tab-chat').classList.toggle('on', t === 'chat'); $('tab-ppl').classList.toggle('on', t === 'ppl');
    $('pane-chat').classList.toggle('hidden', t !== 'chat'); $('pane-ppl').classList.toggle('hidden', t !== 'ppl');
    if (t === 'chat') { unreadChat = 0; $('chat-dot').classList.add('hidden'); }
    refreshChatUi();
  }
  function refreshChatUi() {
    const blocked = chatOff && myRole() !== 'host';
    $('cin').classList.toggle('hidden', sideTab !== 'chat' || blocked);
    $('chat-off').classList.toggle('hidden', sideTab !== 'chat' || !blocked);
  }

  /* ---------- chat / hands (LiveKit data messages) ---------- */
  function sendData(topic, obj) {
    try { lk.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(obj)), { reliable: true, topic }); } catch (e) { console.error(e); }
  }
  function addMsg(name, text, mine) {
    const m = document.createElement('div'); m.className = 'msg' + (ROOM.mode === 'seminar' ? ' q' : '');
    m.innerHTML = '<b></b><span></span>'; m.querySelector('b').textContent = mine ? 'You' : name; m.querySelector('span').textContent = text;
    const box = $('msgs'); box.appendChild(m); $('pane-chat').scrollTop = 1e9;
  }
  $('chat-send').onclick = sendChat; $('chat-in').addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); });
  function sendChat() {
    if (chatOff && myRole() !== 'host') { mToast('Chat is turned off by the host.', true); return; }
    const t = $('chat-in').value.trim().slice(0, 400); if (!t) return;
    sendData('chat', { t }); addMsg('', t, true); $('chat-in').value = '';
  }
  function onData(payload, participant, kind, topic) {
    let d; try { d = JSON.parse(new TextDecoder().decode(payload)); } catch (e) { return; }
    const id = participant && participant.identity;
    if (topic === 'chat' && d.t) {
      if (chatOff && !(participant && roleOf(participant) === 'host')) return;
      addMsg((participant && (participant.name || participant.identity)) || 'Guest', String(d.t).slice(0, 400), false);
      if (!(sideOpen && sideTab === 'chat')) { unreadChat++; $('chat-dot').textContent = unreadChat > 9 ? '9+' : unreadChat; $('chat-dot').classList.remove('hidden'); }
    } else if (topic === 'hostmute' && participant && roleOf(participant) === 'host') {
      const lp = lk.localParticipant;
      if (d.kind === 'mic' && lp.isMicrophoneEnabled) { lp.setMicrophoneEnabled(false).catch(() => {}); mToast('The host muted everyone. Tap the mic to unmute.'); }
      if (d.kind === 'cam' && lp.isCameraEnabled) { lp.setCameraEnabled(false).catch(() => {}); mToast('The host turned off cameras. Tap the camera to turn yours on.'); }
      setTimeout(() => { syncBtns(); renderAll(); }, 300);
    } else if (topic === 'hand' && id) {
      if (d.on) { hands.add(id); handTs.set(id, Number(d.ts) || Date.now()); if (myRole() === 'host' && participant) mToast('✋ ' + (participant.name || participant.identity) + ' raised a hand'); } else { hands.delete(id); handTs.delete(id); }
      renderAll();
    } else if (topic === 'handsdown' && participant && roleOf(participant) === 'host') {
      hands.clear(); handTs.clear(); setHandBtn(false); renderAll(); mToast('The host lowered all hands.');
    } else if (topic === 'spot' && participant && roleOf(participant) === 'host') {
      spotId = d.id ? String(d.id) : null; renderAll();
    } else if (topic === 'chatmode' && participant && roleOf(participant) === 'host') {
      chatOff = !!d.off; refreshChatUi(); mToast(chatOff ? 'The host turned chat off.' : 'The host turned chat on.');
    } else if (topic === 'react' && participant) {
      floatReact(d.e, participant.name || participant.identity);
    }
  }

  /* ---------- hand order, reactions, audio-only, more menu ---------- */
  function handNo(id) {
    const order = Array.from(hands).sort((a, b) => (handTs.get(a) || 0) - (handTs.get(b) || 0));
    const i = order.indexOf(id); return i >= 0 ? (i + 1) : '';
  }
  const REACTS = ['👍', '👏', '❤️', '😂', '🎉', '🙏', '😮'];
  $('react-pop').innerHTML = REACTS.map(e => '<button data-e="' + e + '">' + e + '</button>').join('');
  function floatReact(e, name) {
    if (REACTS.indexOf(e) < 0) return;
    const box = $('reacts'); if (box.children.length > 24) return;
    const el = document.createElement('div'); el.className = 'rfloat';
    el.style.left = (8 + Math.random() * 78) + '%';
    el.innerHTML = '<span class="re"></span><small></small>';
    el.querySelector('.re').textContent = e; el.querySelector('small').textContent = String(name || '').slice(0, 16);
    box.appendChild(el); setTimeout(() => el.remove(), 2800);
  }
  $('b-react').onclick = () => { $('more-pop').classList.add('hidden'); $('react-pop').classList.toggle('hidden'); };
  $('react-pop').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-e]'); if (!b) return;
    $('react-pop').classList.add('hidden');
    const now = Date.now(); if (now - lastReact < 600) return; lastReact = now;
    const e = b.dataset.e; sendData('react', { e }); floatReact(e, 'You');
  });
  function applyAudioOnly() {
    if (!lk) return;
    lk.remoteParticipants.forEach(p => p.trackPublications.forEach(pub => {
      if (pub.kind === 'video' && pub.source === 'camera' && pub.setSubscribed) pub.setSubscribed(!audioOnly);
    }));
    if (audioOnly && lk.localParticipant.isCameraEnabled) lk.localParticipant.setCameraEnabled(false).catch(() => {});
    setTimeout(() => { syncBtns(); renderAll(); }, 300);
  }
  function renderMore() {
    const host = myRole() === 'host';
    $('more-pop').innerHTML =
      '<button data-k="audio">' + (audioOnly ? '🎧 Audio only: ON (tap to turn off)' : '🎧 Audio only (save data)') + '</button>' +
      (host ? '<button data-k="alerts">' + (joinAlerts ? '🔔 Join alerts: ON' : '🔕 Join alerts: OFF') + '</button>' +
              '<button data-k="end" class="danger">⏹ End meeting for everyone</button>' : '');
  }
  $('b-more').onclick = () => { $('react-pop').classList.add('hidden'); renderMore(); $('more-pop').classList.toggle('hidden'); };
  $('more-pop').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-k]'); if (!b) return;
    const k = b.dataset.k; $('more-pop').classList.add('hidden');
    if (k === 'audio') {
      audioOnly = !audioOnly; applyAudioOnly();
      mToast(audioOnly ? 'Audio only: other cameras are off and yours is off. Screen share still shows.' : 'Cameras are back on.');
    } else if (k === 'alerts') { joinAlerts = !joinAlerts; mToast(joinAlerts ? 'Join alerts on.' : 'Join alerts off.'); }
    else if (k === 'end') {
      if (!confirm('End this meeting for everyone? Nobody will be able to join again.')) return;
      try { const { doc, updateDoc } = window.firebaseFunctions; await updateDoc(doc(window.firebaseDB, 'meet_rooms', ROOM_ID), { status: 'ended' }); }
      catch (e) { mToast('Could not end the meeting (' + (e.code || e.message) + ').', true); }
    }
  });
  document.addEventListener('click', ev => {
    if (!ev.target.closest('#b-react,#react-pop')) $('react-pop').classList.add('hidden');
    if (!ev.target.closest('#b-more,#more-pop')) $('more-pop').classList.add('hidden');
  });

  /* ---------- attendance (used for certificates later) ---------- */
  function startAttendance(name) {
    const { doc, setDoc, increment } = window.firebaseFunctions;
    const ref = doc(window.firebaseDB, 'meet_rooms', ROOM_ID, 'attendance', USER.uid);
    const base = { uid: USER.uid, name, email: (USER.email || '').toLowerCase() };
    setDoc(ref, { ...base, lastJoin: Date.now(), lastSeen: Date.now() }, { merge: true }).catch(() => {});
    hbTimer = setInterval(() => setDoc(ref, { lastSeen: Date.now(), seconds: increment(60) }, { merge: true }).catch(() => {}), 60000);
  }

  /* ---------- leave ---------- */
  function leave(message) {
    if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
    const was = joined; joined = false;
    try { if (lk) lk.disconnect(); } catch (e) {}
    lk = null; tiles.clear(); stopPreview(); spotId = null; chatOff = false; audioOnly = false; hands.clear(); handTs.clear();
    document.querySelectorAll('audio').forEach(a => a.remove());
    if (roomUnsub) { roomUnsub(); roomUnsub = null; }
    if (lobbyUnsub) { lobbyUnsub(); lobbyUnsub = null; }
    if (lobbyUnsubSelf) { lobbyUnsubSelf(); lobbyUnsubSelf = null; }
    if (was || message) { msg(message || 'You left the room', ROOM && ROOM.title || ''); }
  }
  window.addEventListener('beforeunload', () => { try { if (lk) lk.disconnect(); } catch (e) {} });
})();
