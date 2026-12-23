// Yousef Shop — طبقة Firebase: تسجيل الدخول، المزامنة، الاشتراكات، لوحة المالك
(async () => {
  const API = window.electronAPI;
const C = API ? await API.getConfig() : await (await fetch('./app.config.json')).json();
  const er = $('aErr');
  let mode = 'in';
  const setMode = m => {
    mode = m;
    $('aTitle').textContent = m === 'in' ? 'تسجيل الدخول' : 'إنشاء حساب';
    $('aBtn').textContent = m === 'in' ? 'دخول' : 'إنشاء الحساب';
    $('a2w').hidden = $('aNw').hidden = m === 'in';
    $('aFg').hidden = m !== 'in';
    $('aSw').textContent = m === 'in' ? 'ليس لديك حساب؟ أنشئ حساباً' : 'لديك حساب؟ سجّل الدخول';
    er.textContent = '';
  };
  setMode('in');
  $('aSw').onclick = () => setMode(mode === 'in' ? 'up' : 'in');
  if (!C.firebase || !C.firebase.apiKey || /YOUR_/.test(C.firebase.apiKey)) {
    er.textContent = 'لم يتم ضبط Firebase بعد. عدّل ملف app.config.json ثم أعد تشغيل التطبيق.';
    $('aBtn').disabled = true; return;
  }
  firebase.initializeApp(C.firebase);
  const auth = firebase.auth(), db = firebase.firestore(), TS = firebase.firestore.Timestamp;
  db.enablePersistence({ synchronizeTabs: false }).catch(() => {});

  const msg = e => ({
    'auth/invalid-credential': 'البريد أو كلمة المرور غير صحيحة', 'auth/user-not-found': 'البريد أو كلمة المرور غير صحيحة',
    'auth/wrong-password': 'البريد أو كلمة المرور غير صحيحة', 'auth/email-already-in-use': 'هذا البريد مستخدم مسبقاً',
    'auth/weak-password': 'كلمة المرور ضعيفة (6 أحرف على الأقل)', 'auth/invalid-email': 'البريد الإلكتروني غير صالح',
    'auth/network-request-failed': 'لا يوجد اتصال بالإنترنت', 'auth/too-many-requests': 'محاولات كثيرة، حاول لاحقاً',
    'permission-denied': 'لا تملك صلاحية لهذا الإجراء'
  }[e.code] || 'حدث خطأ: ' + (e.message || e.code));

  // ---------- تسجيل الدخول ----------
  $('aBtn').onclick = async () => {
    const e = $('aE').value.trim(), p = $('aP').value; er.textContent = '';
    try {
      if (mode === 'in') await auth.signInWithEmailAndPassword(e, p);
      else {
        if (p !== $('aP2').value) return er.textContent = 'كلمتا المرور غير متطابقتين';
        const n = $('aN').value.trim(), c = await auth.createUserWithEmailAndPassword(e, p);
        await db.doc('users/' + c.user.uid).set({ email: e, name: n || e.split('@')[0], createdAt: Date.now() }, { merge: true });
        if (n) c.user.updateProfile({ displayName: n }).catch(() => {});
        $('who').textContent = n || e;
      }
    } catch (x) { er.textContent = msg(x); }
  };
  [ 'aE', 'aP', 'aP2' ].forEach(i => $(i).addEventListener('keydown', ev => { if (ev.key === 'Enter') $('aBtn').click(); }));
  $('aFg').onclick = async () => {
    const e = $('aE').value.trim(); if (!e) return er.textContent = 'اكتب بريدك أولاً';
    try { await auth.sendPasswordResetEmail(e); er.textContent = 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك'; } catch (x) { er.textContent = msg(x); }
  };
  $('gBtn').hidden = !C.googleEnabled;
  $('gBtn').onclick = async () => {
    try {
      er.textContent = 'سيُفتح المتصفح لإكمال تسجيل الدخول…';
      const r = await API.googleSignIn();
      await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(r.idToken, r.accessToken));
      er.textContent = '';
    } catch (x) { er.textContent = String(x.message || x).includes('NOT_CONFIGURED') ? 'تسجيل Google غير مُعدّ' : 'تعذّر تسجيل الدخول عبر Google'; }
  };
  $('logout').onclick = $('lockOut').onclick = () => auth.signOut();

  // ---------- الحالة ----------
  const COLS = ['items', 'sales', 'pays', 'days', 'custs', 'opening', 'repairs'];
  const sortFn = { items: (a, b) => (a._o || 0) - (b._o || 0), sales: (a, b) => a.d - b.d, pays: (a, b) => a.d - b.d, days: (a, b) => a.e - b.e, custs: (a, b) => (a.d || 0) - (b.d || 0), opening: (a, b) => (a.t || 0) - (b.t || 0), repairs: (a, b) => (a.d || 0) - (b.d || 0) };
  let me = null, isAdmin = false, CFG = {}, SUB = null, cL = false, sL = false, syncOn = false;
  let shadow = {}, metaS = '', metaLoaded = false, tm = 0, rf = 0, unsubs = [], syncU = [], adminU = [];
  const uref = () => db.collection('users').doc(me.uid);
  const refresh = () => { cancelAnimationFrame(rf); rf = requestAnimationFrame(() => render()); };
  function resetState() {
    S.items = []; S.sales = []; S.pays = []; S.days = []; S.custs = []; S.opening = []; S.repairs = []; S.dayStart = 0;
    COLS.forEach(c => shadow[c] = new Map()); metaS = ''; metaLoaded = false; window.SUB = null; render();
  }
  resetState();

  // ---------- المزامنة بين الأجهزة ----------
  function startSync() {
    if (syncOn || !me) return; syncOn = true; const b = uref();
    COLS.forEach(c => syncU.push(b.collection(c).onSnapshot(sn => {
      const arr = [], m = new Map();
      sn.forEach(d => { const o = { ...d.data(), id: d.id }; arr.push(o); m.set(d.id, JSON.stringify(o)); });
      shadow[c] = m; S[c] = arr.sort(sortFn[c]); refresh();
    }, () => {})));
    syncU.push(b.collection('store').doc('meta').onSnapshot(s => {
      if (s.exists) { const o = s.data(); if (o.rate) S.rate = o.rate; S.low = o.low == null ? undefined : o.low; S.dayStart = o.dayStart || 0; S.remTpl = o.remTpl || undefined; $('rate').value = S.rate; }
      metaS = JSON.stringify({ rate: S.rate, low: S.low == null ? null : S.low, dayStart: S.dayStart || 0, remTpl: S.remTpl || null }); metaLoaded = true; refresh();
    }, () => {}));
  }
  function stopSync() { syncU.forEach(f => f()); syncU = []; syncOn = false; }
  async function flush() {
    if (!me || !syncOn) return; const ops = [], b = uref();
    COLS.forEach(c => {
      const arr = S[c] || (S[c] = []), seen = new Set();
      arr.forEach((o, i) => {
        if (!o.id) o.id = uid();
        if (c === 'items' && o._o == null) o._o = Date.now() + i;
        seen.add(o.id); const j = JSON.stringify(o);
        if (shadow[c].get(o.id) !== j) { ops.push(['s', b.collection(c).doc(o.id), JSON.parse(j)]); shadow[c].set(o.id, j); }
      });
      [...shadow[c].keys()].forEach(id => { if (!seen.has(id)) { ops.push(['d', b.collection(c).doc(id)]); shadow[c].delete(id); } });
    });
    const meta = { rate: S.rate, low: S.low == null ? null : S.low, dayStart: S.dayStart || 0, remTpl: S.remTpl || null }, mj = JSON.stringify(meta);
    if (metaLoaded && mj !== metaS) { ops.push(['s', b.collection('store').doc('meta'), meta]); metaS = mj; }
    try {
      for (let i = 0; i < ops.length; i += 400) {
        const bt = db.batch();
        ops.slice(i, i + 400).forEach(o => o[0] === 's' ? bt.set(o[1], o[2]) : bt.delete(o[1]));
        await bt.commit();
      }
    } catch (e) { toast('تعذّرت المزامنة'); }
  }
  window.cloudSave = () => { clearTimeout(tm); tm = setTimeout(flush, 200); };

  // ---------- بوابة الاشتراك ----------
  const MAINT_DEFAULT = 'التطبيق قيد الصيانة والتحديث حالياً، سنعود خلال قليل.';
  let priceTxt = '';
  function maintBar() {
    const on = isAdmin && !!CFG.maint;
    $('annBar').hidden = !on;
    $('annBar').textContent = on ? '⚠️ وضع الصيانة مفعّل — المشتركون مقفلون وأنت مستثنى. أوقفه من «المالك ← الإعدادات».' : '';
  }
  function gate() {
    if (!(cL && sL)) return;
    const maint = !isAdmin && !!CFG.maint;                                   // المالك مستثنى دائماً
    const subBad = CFG.enforce !== false && !(SUB && SUB.on && SUB.end > Date.now());
    const need = !isAdmin && (maint || subBad);
    $('lock').hidden = !need || document.body.classList.contains('supOnly');
    if (!need) document.body.classList.remove('supOnly');
    $('lockT').textContent = maint ? 'التطبيق قيد الصيانة' : (SUB && SUB.end <= Date.now() ? 'انتهت فترة الاشتراك' : 'الاشتراك غير فعّال'); $('lockWaBtn').hidden = maint;
    $('lockD').textContent = maint ? ((CFG.maintMsg || '').trim() || MAINT_DEFAULT) : 'اشتراكك منتهٍ أو غير مفعّل. تواصل مع مالك التطبيق لتفعيله.';
    $('lockInfo').textContent = maint ? '' : (SUB ? 'ينتهي/انتهى اشتراكك في: ' + new Date(SUB.end).toLocaleDateString('en-GB') + (SUB.on ? '' : ' (موقوف)') : 'لا يوجد اشتراك مفعّل لحسابك.');
    $('lockPrice').textContent = maint ? '' : priceTxt;
    maintBar();
    if (need) { if (syncOn) flush(); stopSync(); }   // نرسل أي تعديلات معلّقة أولاً حتى لا يضيع شيء
    else startSync();
  }
  function prices() {
    const f = v => fmt(v, CFG.pc || 'USD'), t = CFG.pm != null ? 'السعر الشهري: ' + f(CFG.pm) + ' · السنوي: ' + f(CFG.py) : '';
    $('priceInfo').textContent = t; priceTxt = t; window.subPrice = { pm: CFG.pm, py: CFG.py, pc: CFG.pc }; if (window.subUI) subUI();
  }
  setInterval(gate, 60000);

  // ---------- الدعم الفني (مجموعة support_tickets) ----------
  const ST = { new: 'جديدة', progress: 'قيد المعالجة', resolved: 'تم الحل' };
  const stTag = s => `<span class="tag st-${esc(s)}">${ST[s] || esc(s)}</span>`;
  const sfd = t => new Date(t || 0).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const TK = () => db.collection('support_tickets');
  let tk = [], tkAll = [];
  const seenKey = () => 'supSeen:' + (me ? me.uid : '');
  const getSeen = () => { try { return JSON.parse(localStorage.getItem(seenKey())) || {}; } catch (e) { return {}; } };
  const markSeen = (id, ts) => { const s = getSeen(); s[id] = Math.max(Date.now(), ts || 0); try { localStorage.setItem(seenKey(), JSON.stringify(s)); } catch (e) {} };
  const needsAdmin = t => t.status === 'new' || (t.lastBy === 'user' && t.status !== 'resolved');

  async function sendReply(t, text, admin) {
    const now = Date.now(), ref = TK().doc(t.id);
    await ref.collection('messages').add({ from: admin ? 'admin' : 'user', text, t: now, name: admin ? 'الدعم الفني' : (me.displayName || '') });
    const upd = { updatedAt: now, lastBy: admin ? 'admin' : 'user' };
    if (admin && t.status === 'new') upd.status = 'progress';       // رد المالك ينقلها إلى «قيد المعالجة»
    if (!admin && t.status === 'resolved') upd.status = 'new';      // رد المشترك على تذكرة محلولة يعيد فتحها
    await ref.update(upd);
  }

  function mkThread(root, admin) {
    root.innerHTML = `<div class="row" style="align-items:center;gap:8px"><div style="flex:1"><b class="th-t"></b><div class="mut th-i"></div></div><span class="th-s fit"></span><button class="btn s g fit th-c" style="margin:0">إغلاق</button></div>
<div class="th-m" style="margin:12px 0;display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto"></div>
<textarea class="th-r" rows="3" maxlength="2000" placeholder="اكتب رسالتك…"></textarea>
<div class="row" style="margin-top:8px;align-items:center"><button class="btn th-send" style="margin:0">إرسال</button>${admin ? '<select class="th-st"><option value="new">جديدة</option><option value="progress">قيد المعالجة</option><option value="resolved">تم الحل</option></select><button class="btn s d fit th-del" style="margin:0">حذف التذكرة</button>' : ''}</div>`;
    const q = s => root.querySelector(s);
    let cur = null, unsub = null, msgs = [];
    const mine = admin ? 'admin' : 'user';
    const bub = m => `<div style="align-self:${m.from === mine ? 'flex-start' : 'flex-end'};max-width:85%;background:${m.from === mine ? 'var(--soft)' : 'color-mix(in srgb,var(--pri) 14%,var(--card))'};border:1px solid var(--line);border-radius:12px;padding:8px 12px"><div class="mut" style="font-size:12px">${esc(m.name || (m.from === 'admin' ? 'الدعم الفني' : ''))} · ${sfd(m.t)}</div><div style="white-space:pre-wrap">${esc(m.text)}</div></div>`;
    function draw() {
      if (!cur) return;
      q('.th-t').textContent = cur.title;
      q('.th-i').textContent = (admin ? (cur.name || '') + ' · ' + (cur.email || '') + ' · ' : '') + 'فُتحت ' + sfd(cur.createdAt);
      q('.th-s').innerHTML = stTag(cur.status);
      if (admin) q('.th-st').value = cur.status;
      const box = q('.th-m');
      box.innerHTML = [{ from: 'user', text: cur.desc, t: cur.createdAt, name: cur.name }, ...msgs].map(bub).join('');
      box.scrollTop = box.scrollHeight;
    }
    const api = {
      open(t) {
        if (unsub) unsub(); cur = t; msgs = []; root.hidden = false; draw();
        unsub = TK().doc(t.id).collection('messages').orderBy('t').onSnapshot(s => { msgs = s.docs.map(d => d.data()); draw(); }, () => {});
      },
      refresh(t) { if (cur && cur.id === t.id) { cur = t; draw(); } },
      close() { if (unsub) unsub(); unsub = null; cur = null; msgs = []; root.hidden = true; },
      get id() { return cur && cur.id; }
    };
    q('.th-c').onclick = () => api.close();
    q('.th-send').onclick = async () => {
      const x = q('.th-r').value.trim(); if (!x || !cur) return;
      try { await sendReply(cur, x, admin); q('.th-r').value = ''; } catch (e) { toast('تعذّر إرسال الرسالة'); }
    };
    if (admin) {
      q('.th-st').onchange = () => cur && TK().doc(cur.id).update({ status: q('.th-st').value, updatedAt: Date.now() }).catch(() => toast('تعذّر تحديث الحالة'));
      q('.th-del').onclick = async ev => {
        const b = ev.currentTarget || q('.th-del');
        if (!b.dataset.c) { b.dataset.c = '1'; b.textContent = 'تأكيد الحذف'; setTimeout(() => { if (b.isConnected) { delete b.dataset.c; b.textContent = 'حذف التذكرة'; } }, 4000); return; }
        try {
          const ms = await TK().doc(cur.id).collection('messages').get();
          for (let i = 0; i < ms.docs.length; i += 400) { const bt = db.batch(); ms.docs.slice(i, i + 400).forEach(d => bt.delete(d.ref)); await bt.commit(); }
          await TK().doc(cur.id).delete(); api.close(); toast('تم حذف التذكرة');
        } catch (e) { toast('تعذّر الحذف'); }
      };
    }
    root.hidden = true;
    return api;
  }
  const uTh = mkThread($('stThread'), false), aTh = mkThread($('spThread'), true);

  function drawContact() {
    const w = String(CFG.waPhone || '').replace(/\D/g, ''), t = String(CFG.tgUser || '').replace(/^@/, '').trim();
    const h = (w ? `<button class="btn s fit" style="background:#25d366;margin:0" data-open="https://wa.me/${w}">واتساب</button>` : '')
      + (/^[A-Za-z0-9_]{5,32}$/.test(t) ? `<button class="btn s fit" style="background:#229ed9;margin:0" data-open="https://t.me/${t}">تيليجرام</button>` : '');
    ['supContact', 'lockContact'].forEach(id => $(id).innerHTML = h || '<span class="mut">لم يضف المالك وسائل تواصل مباشرة بعد، استخدم التذاكر.</span>');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-open]'); if (!b) return;
    const u = b.dataset.open; if (/^https:\/\/(wa\.me|t\.me)\//.test(u)) window.open(u, '_blank', 'noopener');
  });
  function badge() {
    const b = $('supBdg'), o = $('ownBdg');
    if (isAdmin) { const n = tkAll.filter(needsAdmin).length; o.hidden = !n; o.textContent = n; b.hidden = true; }
    else { const s = getSeen(), n = tk.filter(t => t.lastBy === 'admin' && t.updatedAt > (s[t.id] || 0)).length; b.hidden = !n; b.textContent = n; o.hidden = true; }
  }
  function drawMine() {
    const s = getSeen();
    $('stList').innerHTML = tbl(tk.map(t => {
      const nw = t.lastBy === 'admin' && t.updatedAt > (s[t.id] || 0);
      return `<tr data-tid="${esc(t.id)}" style="cursor:pointer"><td><b>${esc(t.title)}</b>${nw ? ' <span class="tag" style="background:var(--bad);color:#fff">رد جديد</span>' : ''}</td><td>${stTag(t.status)}</td><td class="mut">${sfd(t.updatedAt)}</td></tr>`;
    }), ['العنوان', 'الحالة', 'آخر تحديث']);
  }
  function drawAdmin() {
    const f = $('spF').value, q = $('spQ').value.trim().toLowerCase();
    const L = tkAll.filter(t => (!f || t.status === f) && (!q || (t.title + ' ' + (t.name || '') + ' ' + (t.email || '')).toLowerCase().includes(q))).sort((a, b) => b.updatedAt - a.updatedAt);
    $('spList').innerHTML = tbl(L.map(t => `<tr data-tid="${esc(t.id)}" style="cursor:pointer"><td><b>${esc(t.name || '—')}</b><br><span class="mut" dir="ltr">${esc(t.email || '')}</span></td><td>${esc(t.title)}${needsAdmin(t) ? ' <span class="tag" style="background:var(--bad);color:#fff">بانتظار الرد</span>' : ''}</td><td>${stTag(t.status)}</td><td class="mut">${sfd(t.updatedAt)}</td></tr>`),
      ['المشترك', 'العنوان', 'الحالة', 'آخر تحديث']);
  }
  const mapDocs = q => q.docs.map(d => ({ ...d.data(), id: d.id }));
  function startSupport(u) {
    $('supTab').hidden = isAdmin;
    if (isAdmin) {
      unsubs.push(TK().onSnapshot(q => { tkAll = mapDocs(q); drawAdmin(); badge(); const t = aTh.id && tkAll.find(x => x.id === aTh.id); if (t) aTh.refresh(t); }, () => {}));
    } else {
      unsubs.push(TK().where('uid', '==', u.uid).onSnapshot(q => {
        tk = mapDocs(q).sort((a, b) => b.updatedAt - a.updatedAt);
        const t = uTh.id && tk.find(x => x.id === uTh.id); if (t) { markSeen(t.id, t.updatedAt); uTh.refresh(t); }
        drawMine(); badge();
      }, () => {}));
    }
  }
  function resetSupport() {
    tk = []; tkAll = []; uTh.close(); aTh.close(); document.body.classList.remove('supOnly');
    $('supBdg').hidden = true; $('ownBdg').hidden = true; $('stList').innerHTML = ''; $('spList').innerHTML = '';
  }
  $('stList').onclick = e => { const r = e.target.closest('tr[data-tid]'); if (!r) return; const t = tk.find(x => x.id === r.dataset.tid); if (t) { markSeen(t.id, t.updatedAt); uTh.open(t); drawMine(); badge(); } };
  $('spList').onclick = e => { const r = e.target.closest('tr[data-tid]'); if (!r) return; const t = tkAll.find(x => x.id === r.dataset.tid); if (t) { aTh.open(t); } };
  $('spQ').oninput = $('spF').onchange = () => drawAdmin();
  $('stSend').onclick = async () => {
    const t = $('stT').value.trim(), d = $('stD').value.trim(), er = $('stErr'); er.textContent = '';
    if (!t || !d) return er.textContent = 'اكتب عنوان المشكلة ووصفها';
    try {
      const now = Date.now();
      await TK().add({ uid: me.uid, name: me.displayName || (me.email || '').split('@')[0], email: me.email || '', title: t.slice(0, 120), desc: d.slice(0, 2000), status: 'new', createdAt: now, updatedAt: now, lastBy: 'user' });
      $('stT').value = ''; $('stD').value = ''; toast('تم إرسال تذكرتك، سنرد عليك قريباً');
    } catch (x) { er.textContent = msg(x); }
  };
  $('ctSave').onclick = () => {
    const w = $('waIn').value.replace(/\D/g, ''), t = $('tgIn').value.trim().replace(/^@/, '');
    if (t && !/^[A-Za-z0-9_]{5,32}$/.test(t)) return toast('معرّف تيليجرام غير صالح (5–32 حرفاً إنجليزياً أو أرقاماً أو _)');
    db.doc('config/app').set({ waPhone: w, tgUser: t }, { merge: true }).then(() => toast('تم حفظ وسائل التواصل')).catch(() => toast('تعذّر الحفظ'));
  };
  $('lockSup').onclick = () => { document.body.classList.add('supOnly'); $('lock').hidden = true; $('supTab').click(); };
  $('supBack').onclick = () => { document.body.classList.remove('supOnly'); gate(); };

  // ---------- وضع الصيانة (config/app: maint + maintMsg) ----------
  const saveMaint = on => db.doc('config/app').set({ maint: on, maintMsg: $('maintTxt').value.trim().slice(0, 500) }, { merge: true });
  $('maintTgl').onchange = () => {
    if ($('maintTgl').checked) { $('maintTgl').checked = false; $('maintConfirm').hidden = false; return; }   // التفعيل يحتاج تأكيداً
    saveMaint(false).then(() => toast('تم إيقاف وضع الصيانة')).catch(() => { toast('تعذّر الحفظ'); ownerCfg(); });
  };
  $('maintNo').onclick = () => { $('maintConfirm').hidden = true; };
  $('maintYes').onclick = () => { $('maintConfirm').hidden = true; saveMaint(true).then(() => toast('تم تفعيل وضع الصيانة')).catch(() => { toast('تعذّر الحفظ'); ownerCfg(); }); };
  $('maintSave').onclick = () => db.doc('config/app').set({ maintMsg: $('maintTxt').value.trim().slice(0, 500) }, { merge: true }).then(() => toast('تم حفظ الرسالة')).catch(() => toast('تعذّر الحفظ'));

  auth.onAuthStateChanged(async u => {
    unsubs.forEach(f => f()); unsubs = []; adminU.forEach(f => f()); adminU = []; stopSync(); clearTimeout(tm);
    cL = sL = false; isAdmin = false; SUB = null; CFG = {}; me = u; resetSupport();
    if (!u) { document.body.classList.remove('authed'); $('lock').hidden = true; $('ownTab').hidden = true; resetState(); return; }
    document.body.classList.add('authed');
    $('who').textContent = u.displayName || u.email;
    try { const r = db.doc('users/' + u.uid); if (!(await r.get()).exists) await r.set({ email: u.email, name: u.displayName || (u.email || '').split('@')[0], createdAt: Date.now() }); } catch (e) {}
    try { isAdmin = (await db.doc('admins/' + u.uid).get()).exists; } catch (e) { isAdmin = false; }
    $('ownTab').hidden = !isAdmin;
    startSupport(u);
    unsubs.push(db.doc('config/app').onSnapshot(s => { CFG = s.exists ? s.data() : {}; cL = true; prices(); drawContact(); gate(); if (isAdmin) ownerCfg(); }, () => { cL = true; gate(); }));
    unsubs.push(db.doc('subs/' + u.uid).onSnapshot(s => {
      if (!s.exists && !isAdmin) {
  const end = new Date(Date.now() + 7 * 864e5);
  db.doc('subs/' + u.uid).set({ plan: 't', on: true, end: TS.fromDate(end) }).catch(() => {});
  return;
}
const d = s.exists ? s.data() : null;
      SUB = d ? { plan: d.plan, on: d.on !== false, end: d.end && d.end.toMillis ? d.end.toMillis() : 0 } : null;
      window.SUB = SUB; sL = true; gate(); dash(); subUI();
    }, () => { sL = true; gate(); }));
    if (isAdmin) startOwner();
  });

  // ---------- لوحة المالك ----------
  let pc = 'USD', plan = 'm', U = [], SB = {};
  seg('pCur', v => pc = v); seg('auPlan', v => plan = v);
  seg('ownSeg', v => ['ov', 'us', 'st', 'sp'].forEach(x => $('og-' + x).hidden = x !== v));
  function ownerCfg() {
    $('enfBtn').textContent = CFG.enforce !== false ? 'مفعّل ✓' : 'غير مفعّل';
    const ca = document.activeElement && document.activeElement.id;
    if (ca !== 'waIn' && ca !== 'tgIn') { $('waIn').value = CFG.waPhone || ''; $('tgIn').value = CFG.tgUser || ''; }
    $('maintTgl').checked = !!CFG.maint;
    if (ca !== 'maintTxt') $('maintTxt').value = CFG.maintMsg || '';
    $('maintState').textContent = CFG.maint ? '🔴 وضع الصيانة مفعّل الآن — المشتركون مقفلون وأنت مستثنى.' : '🟢 التطبيق يعمل بشكل طبيعي عند الجميع.';
    const a = document.activeElement && document.activeElement.id;
    if (a !== 'pM' && a !== 'pY') {
      $('pM').value = CFG.pm ?? ''; $('pY').value = CFG.py ?? ''; pc = CFG.pc || 'USD';
      $('pCur').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === pc));
    }
  }
  $('enfBtn').onclick = () => db.doc('config/app').set({ enforce: !(CFG.enforce !== false) }, { merge: true }).catch(() => toast('تعذّر الحفظ'));
  $('pSave').onclick = () => {
    const m = +$('pM').value, y = +$('pY').value;
    if ($('pM').value === '' || $('pY').value === '' || !(m >= 0) || !(y >= 0)) return toast('أدخل السعرين بشكل صحيح');
    db.doc('config/app').set({ pm: m, py: y, pc }, { merge: true }).then(() => toast('تم حفظ الأسعار')).catch(() => toast('تعذّر الحفظ'));
  };
  async function extend(id, p) {
    const s = SB[id], b = new Date(Math.max(Date.now(), s && s.end ? s.end.toMillis() : 0));
    if (p === 'y') b.setFullYear(b.getFullYear() + 1); else b.setMonth(b.getMonth() + 1);
    await db.doc('subs/' + id).set({ plan: p, end: TS.fromDate(b), on: true }, { merge: true });
  }
  async function removeUser(id) {
    const base = db.doc('users/' + id);
    for (const c of [...COLS, 'store']) {
      const q = await base.collection(c).get();
      for (let i = 0; i < q.docs.length; i += 400) { const bt = db.batch(); q.docs.slice(i, i + 400).forEach(d => bt.delete(d.ref)); await bt.commit(); }
    }
    await db.doc('subs/' + id).delete().catch(() => {}); await base.delete();
  }
  function drawUsers() {
    const rows = U.filter(u => !me || u.id !== me.uid).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).map(u => {
      const s = SB[u.id], end = s && s.end ? s.end.toMillis() : 0, l = Math.ceil((end - Date.now()) / 864e5), on = s && s.on !== false && l > 0;
      const st = !s ? 'بدون اشتراك' : (s.on === false ? 'موقوف' : (l > 0 ? 'متبقي ' + l + ' يوماً' : 'منتهٍ')), id = esc(u.id);
      return `<tr><td><b>${esc(u.name || '')}</b><br><span class="mut" dir="ltr">${esc(u.email || '')}</span></td><td>${s ? (s.plan === 'y' ? 'سنوي' : 'شهري') : '—'}<br><span class="${on ? 'mut' : 'low'}">${st}</span></td><td>${end ? new Date(end).toLocaleDateString('en-GB') : '—'}</td><td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn s g" data-a="m" data-id="${id}">+ شهر</button><button class="btn s g" data-a="y" data-id="${id}">+ سنة</button>${s ? `<button class="btn s g" data-a="t" data-id="${id}">${s.on === false ? 'تفعيل' : 'إيقاف'}</button>` : ''}<button class="btn s d" data-a="x" data-id="${id}">إزالة</button></div></td></tr>`;
    });
    $('ownUsers').innerHTML = tbl(rows, ['المستخدم', 'الاشتراك', 'الانتهاء', 'إجراءات']);
  }
  function startOwner() {
    adminU.push(db.collection('requests').onSnapshot(q => { RQ = q.docs.map(d => ({ ...d.data(), id: d.id })); drawReq(); }, () => {}));
    adminU.push(db.collection('users').onSnapshot(q => { U = q.docs.map(d => ({ ...d.data(), id: d.id })); drawUsers(); }, () => {}));
    adminU.push(db.collection('subs').onSnapshot(q => { SB = {}; q.docs.forEach(d => SB[d.id] = d.data()); drawUsers(); }, () => {}));
  }
  let RQ = [];
  function drawReq() {
    $('reqT').innerHTML = RQ.length ? '<div class="wrap"><table><thead><tr><th>المشترك</th><th>الخطة المطلوبة</th><th>التاريخ</th><th>إجراءات</th></tr></thead><tbody>' + RQ.sort((a, b) => (b.t || 0) - (a.t || 0)).map(r => {
      const id = esc(r.id), pl = r.plan === 'y' ? 'y' : 'm';
      return `<tr><td>${esc(r.name || r.email || r.id)}</td><td><span class="rs rs-ready">${pl === 'y' ? 'سنوية' : 'شهرية'}</span></td><td class="mut">${new Date(r.t || 0).toLocaleDateString('en-GB')}</td><td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn s" data-rq="ok" data-id="${id}" data-p="${pl}">تفعيل المطلوب</button><button class="btn s d" data-rq="no" data-id="${id}">رفض</button></div></td></tr>`;
    }).join('') + '</tbody></table></div>' : '<div class="empty">لا توجد طلبات تجديد.</div>';
  }
  $('reqT').onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    try { if (b.dataset.rq === 'ok') await extend(b.dataset.id, b.dataset.p); await db.doc('requests/' + b.dataset.id).delete(); toast(b.dataset.rq === 'ok' ? 'تم تفعيل الاشتراك' : 'تم رفض الطلب'); }
    catch (x) { toast('تعذّر التنفيذ'); }
  };
  window.SUBCTX = () => ({ sub: SUB, uid: me && me.uid, name: me && (me.displayName || me.email), owner: isAdmin });
  window.SUBREQ = p => db.doc('requests/' + me.uid).set({ t: Date.now(), plan: p, kind: 'renew', name: me.displayName || (me.email || '').split('@')[0], uid: me.uid, email: me.email || '' });
  $('ownUsers').onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return; const id = b.dataset.id, a = b.dataset.a;
    try {
      if (a === 'm' || a === 'y') await extend(id, a);
      else if (a === 't') await db.doc('subs/' + id).set({ on: SB[id].on === false }, { merge: true });
      else if (a === 'x') {
        if (!b.dataset.c) { b.dataset.c = '1'; b.textContent = 'تأكيد (يحذف بياناته)'; setTimeout(() => { if (b.isConnected) { delete b.dataset.c; b.textContent = 'إزالة'; } }, 4000); return; }
        await removeUser(id); toast('تمت إزالة المستخدم وبياناته');
      }
    } catch (x) { toast('تعذّر التنفيذ'); }
  };
  $('auAdd').onclick = async () => {
    const n = $('auN').value.trim(), e = $('auE').value.trim(), p = $('auP').value, r = $('auErr'); r.textContent = '';
    if (!e || p.length < 6) return r.textContent = 'أدخل بريداً وكلمة مرور (6 أحرف على الأقل)';
    try {
      const sec = firebase.apps.find(a => a.name === 'sec') || firebase.initializeApp(C.firebase, 'sec');
      await sec.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
      const c = await sec.auth().createUserWithEmailAndPassword(e, p), id = c.user.uid;
      await sec.auth().signOut();
      await db.doc('users/' + id).set({ email: e, name: n || e.split('@')[0], createdAt: Date.now() });
      await extend(id, plan);
      $('auN').value = $('auE').value = $('auP').value = ''; toast('تمت إضافة المستخدم وتفعيل اشتراكه');
    } catch (x) { r.textContent = msg(x); }
  };
})();
