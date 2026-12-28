/* اسأل واستشير — تطبيق مرجعي: جواب بدليله، وحلم بتفسيره */
const DAY_VERSES=[{t:"ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",r:'الرَّعۡدِ 28'},{t:"فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",r:'الشَّرۡحِ 5'},{t:"وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥٓ ۚ إِنَّ ٱللَّهَ بَٰلِغُ أَمْرِهِۦ ۚ قَدْ جَعَلَ ٱللَّهُ لِكُلِّ شَىْءٍۢ قَدْرًۭا",r:'الطَّلَاقِ 3'},{t:"إِنَّ ٱللَّهَ مَعَ ٱلَّذِينَ ٱتَّقَوا۟ وَّٱلَّذِينَ هُم مُّحْسِنُونَ",r:'النَّحۡلِ 128'}];
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const state = { qa: null, dreams: null, qIndex: [], dIndex: [] };

/* ---------- أدوات نصية ---------- */
const AR_DIAC = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;
function norm(s) {
  return (s || '')
    .replace(AR_DIAC, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}
function stripAl(s) { return s.replace(/^ال/, ''); }
const SYN = {
  'حصان': 'خيل', 'احصنه': 'خيل', 'فرس': 'خيل', 'تعبان': 'ثعبان', 'افع': 'ثعبان', 'حي': 'ثعبان',
  'قط': 'هر', 'قطه': 'هر', 'هره': 'هر', 'سياره': 'عربه', 'عربيه': 'عربه', 'تليفون': 'هاتف',
  'موبايل': 'هاتف', 'ميت': 'موت', 'ميتت': 'موت', 'جنازه': 'موت', 'عرس': 'زفاف', 'عريس': 'زفاف',
  'جواز': 'زواج', 'نهر': 'ماء', 'بحر': 'ماء', 'مطر': 'ماء', 'اسد': 'سبع', 'نمر': 'سبع', 'ذيب': 'ذيب'
};

/* ---------- تحميل البيانات ---------- */
async function boot() {
  try {
    const [qa, dreams] = await Promise.all([
      fetch('qa.json').then(r => r.json()),
      fetch('dreams.json').then(r => r.json())
    ]);
    state.qa = qa; state.dreams = dreams;
    state.qIndex = qa.qa.map(e => ({ e, hay: norm([e.q, e.short, e.detail, (e.tags || []).join(' '), e.section].join(' ')) }));
    state.dIndex = dreams.map(d => ({ d, key: stripAl(d.norm), hay: norm(d.text) }));
    render();
  } catch (err) {
    app.innerHTML = `<div class="empty"><span class="big">⚠️</span>تعذّر تحميل المحتوى. تأكد من الاتصال وجرّب تاني.</div>`;
    console.error(err);
  }
}

/* ---------- مساعدات عرض ---------- */
function esc(s) { return (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function sectionName(id) { const s = (state.qa.sections || []).find(x => x.id === id); return s ? s.name : ''; }
function sectionIcon(id) { const s = (state.qa.sections || []).find(x => x.id === id); return s ? s.icon : '📖'; }
function disclaimer() {
  return `<div class="note"><b>تنبيه:</b> ده للاسترشاد العام، مش فتوى شخصية. لو الأمر يخصك أنت، اسأل عالمًا موثوقًا أو جهة إفتاء معتمدة زي دار الإفتاء المصرية.</div>`;
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; setTimeout(() => t.hidden = true, 1800); }

/* ---------- الراوتر ---------- */
function render() {
  if (!state.qa) return;
  const hash = location.hash || '#/';
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('active', a.dataset.tab === (parts[0] || 'home')));
  const view = parts[0] || 'home';
  if (view === 'home') return viewHome();
  if (view === 'ask') return parts[1] ? viewAnswer(parts[1]) : viewAsk();
  if (view === 'quran') return parts[1] ? viewSurah(+parts[1]) : viewQuran();
  if (view === 'times') return viewTimes();
  if (view === 'dream') return parts[1] ? viewSymbol(decodeURIComponent(parts[1])) : viewDream();
  if (view === 'sources') return viewSources();
  viewHome();
}
window.addEventListener('hashchange', render);

/* ---------- الرئيسية ---------- */
function viewHome() {
  const top = state.qa.qa.slice(0, 5);
  const dv = DAY_VERSES[new Date().getDate() % DAY_VERSES.length];
  app.innerHTML = `
  <div class="hero">
    <div class="kicker">آية اليوم</div>
    <p class="hverse">${esc(dv.t)}</p>
    <div class="href">${esc(dv.r)}</div>
    <div class="hactions">
      <a class="hbtn" href="#/ask">اسأل سؤالًا</a>
      <a class="hbtn ghost" href="#/dream">فسّر حلمك</a>
    </div>
  </div>
  <div class="entry">
    <a href="#/ask"><span class="ic">📖</span><b>سؤال ديني</b><small>جواب + الآية + الحديث + قول المذاهب</small></a>
    <a href="#/dream"><span class="ic">🌙</span><b>فسّر حلمك</b><small>اكتب حلمك ويظهر تفسير كل رمز فيه</small></a>
    <a href="#/quran"><span class="ic">📖</span><b>القرآن الكريم</b><small>اقرأ، اسمع، وابحث في الآيات</small></a>
    <a href="#/times"><span class="ic">🕐</span><b>مواقيت الصلاة</b><small>مواقيت يومك والقبلة حسب موقعك</small></a>
  </div>
  <form class="search" onsubmit="goAsk(event)">
    <input id="homeQ" type="search" placeholder="اكتب سؤالك… مثل: حكم تأخير الصلاة" aria-label="ابحث في الأسئلة">
    <button type="submit">ابحث</button>
  </form>
  <div class="section-title"><h3>الأقسام</h3></div>
  <div class="chips">${(state.qa.sections || []).map(s => `<a class="chip" href="#/ask/${''}" onclick="setSection('${s.id}');return false;">${s.icon} ${s.name}</a>`).join('')}</div>
  <div class="section-title"><h3>أسئلة يبحث عنها الناس</h3><a href="#/ask">كل الأسئلة</a></div>
  ${top.map(qaCard).join('')}
  <div class="note">المحتوى الديني مبني على مصادر معلنة: القرآن الكريم، والأحاديث المخروجة في الدرر السنية بأرقامها وأحكامها، وفتاوى دار الإفتاء المصرية. <a href="#/sources" style="color:#0e4d3a;font-weight:700">المصادر كاملة</a></div>`;
}
function goAsk(ev) { ev.preventDefault(); const q = $('#homeQ').value.trim(); location.hash = '#/ask?q=' + encodeURIComponent(q); }

/* ---------- الأسئلة ---------- */
let askState = { q: '', section: '' };
function setSection(id) { askState.section = id; location.hash = '#/ask'; render(); }
function viewAsk() {
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  if (params.get('q') !== null) askState.q = params.get('q');
  const q = norm(askState.q);
  let list = state.qIndex;
  if (q) list = list.filter(x => x.hay.includes(q));
  if (askState.section) list = list.filter(x => x.e.section === askState.section);
  app.innerHTML = `
  <h2 class="page">سؤال ديني</h2>
  <p class="muted">كل جواب معاه دليله ومصدره، ومفيش جواب من غير مصدر.</p>
  <form class="search" onsubmit="askSearch(event)">
    <input id="askQ" type="search" value="${esc(askState.q)}" placeholder="ابحث في الأسئلة…" aria-label="ابحث">
    <button type="submit">ابحث</button>
  </form>
  <div class="chips">
    <button class="chip ${!askState.section ? 'on' : ''}" onclick="setSection('')">الكل</button>
    ${(state.qa.sections || []).map(s => `<button class="chip ${askState.section === s.id ? 'on' : ''}" onclick="setSection('${s.id}')">${s.icon} ${s.name}</button>`).join('')}
  </div>
  ${list.length ? list.map(x => qaCard(x.e)).join('') : `<div class="empty"><span class="big">🔍</span>مالقيتش سؤال مطابق.<br><span class="muted">لو سؤالك مش موجود، اسأل جهة إفتاء معتمدة — مش هنألّف جواب.</span><div class="row" style="justify-content:center;margin-top:14px"><a class="btn line" href="https://www.dar-alifta.org/ar/fatwa/fatwa-request" target="_blank" rel="noopener">اطلب فتوى من دار الإفتاء</a></div></div>`}
  ${disclaimer()}`;
}
function askSearch(ev) { ev.preventDefault(); askState.q = $('#askQ').value; location.hash = '#/ask?q=' + encodeURIComponent(askState.q); render(); }
function qaCard(e) {
  return `<a class="card qa-item" href="#/ask/${e.id}">
    <span class="badge">${sectionIcon(e.section)} ${sectionName(e.section)}</span>
    <h4>${esc(e.q)}</h4><p>${esc(e.short)}</p></a>`;
}
function viewAnswer(id) {
  const e = state.qa.qa.find(x => x.id === id);
  if (!e) { app.innerHTML = `<div class="empty">السؤال غير موجود. <a href="#/ask">رجوع</a></div>`; return; }
  app.innerHTML = `
  <div class="back" onclick="history.back()">→ رجوع</div>
  <span class="badge">${sectionIcon(e.section)} ${sectionName(e.section)}</span>
  <h2 class="page">${esc(e.q)}</h2>
  <div class="card"><p style="margin:0;font-size:15.5px">${esc(e.short)}</p></div>
  ${e.quran && e.quran.length ? `<div class="section-title"><h3>الدليل من القرآن</h3></div>` + e.quran.map(v => `
    <div class="verse"><p class="txt">${esc(v.text)}</p><div class="ref">سورة ${esc((v.surah_name || '').replace(/^سُورَةُ\s*/, ''))} — الآية ${esc(v.ref.split(':')[1] || v.ref)}</div></div>`).join('') : ''}
  ${e.hadith && e.hadith.length ? `<div class="section-title"><h3>الدليل من السنة</h3></div>` + e.hadith.map(h => `
    <div class="hadith"><p class="txt">«${esc(h.matn)}»</p><div class="src">${esc(h.rawi ? h.rawi + ' — ' : '')}${esc(h.display || (h.source + ' ' + h.number + ' — ' + h.grade))}</div></div>`).join('') : ''}
  ${e.madhhab ? `<div class="section-title"><h3>المذاهب</h3></div><div class="madhab"><b>${esc(e.madhhab.school)}</b><br>${esc(e.madhhab.note)}</div>` : ''}
  ${e.detail ? `<div class="section-title"><h3>تفصيل</h3></div><div class="card"><p style="margin:0;font-size:14px">${esc(e.detail)}</p></div>` : ''}
  ${e.fatwa ? `<div class="card"><b style="color:#0e4d3a">للتفصيل من جهة الإفتاء</b><br><span class="muted">${esc(e.fatwa.org)}</span><br>
    <a class="btn line" style="display:inline-block;margin-top:10px" href="${esc(e.fatwa.url)}" target="_blank" rel="noopener">${esc(e.fatwa.title)} ↗</a></div>` : ''}
  ${disclaimer()}`;
  window.scrollTo(0, 0);
}

/* ---------- الأحلام ---------- */
function viewDream() {
  app.innerHTML = `
  <h2 class="page">فسّر حلمك</h2>
  <p class="muted">احكي حلمك بكل تفاصيله، ونطلع لك تفسير كل رمز فيه من كتب ابن سيرين والنابلسي وغيرهم، مع اسم الكتاب والصفحة.</p>
  <div class="dream-box">
    <textarea id="dreamText" placeholder="مثال: رأيت إني ماشي في شارع واسع، وفجأة لقيت بحر قدامي ولقيت حصان أبيض بيجري…"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" onclick="interpret()">فسّر حلمي</button>
    <button class="btn line" onclick="document.getElementById('dreamText').value=''">مسح</button></div>
  </div>
  <div id="dreamResult"></div>
  <div class="section-title"><h3>أو دوّر على رمز</h3></div>
  <form class="search" onsubmit="symSearch(event)"><input id="symQ" type="search" placeholder="اكتب الرمز: ماء، ثعبان، عرس…"><button type="submit">ابحث</button></form>
  <div class="chips">${'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('').map(l => `<button class="chip" onclick="browseLetter('${l}')">${l}</button>`).join('')}</div>
  <div id="symList"></div>
  <div class="note"><b>ملاحظة مهمة:</b> التعبير ظنّ واجتهاد، مش حكم قاطع. النصوص هنا منقولة بألفاظها من كتب التعبير المعتمدة مع ذكر الكتاب والصفحة، والله أعلم.</div>`;
}
function findSymbols(text) {
  const t = ' ' + norm(text) + ' ';
  const out = [];
  for (const it of state.dIndex) {
    const k = it.key;
    if (k.length < 2) continue;
    if (t.includes(' ' + k + ' ') || t.includes(' ' + k) && k.length >= 4) out.push(it);
  }
  // synonyms
  for (const [w, target] of Object.entries(SYN)) {
    if (t.includes(' ' + w + ' ') || t.includes(' ' + w)) {
      const hit = state.dIndex.find(x => x.key === target);
      if (hit && !out.includes(hit)) out.push(hit);
    }
  }
  // fallback: text search for words not matched as symbols
  if (out.length < 3) {
    const words = norm(text).split(' ').filter(w => w.length >= 3 && !['رأيت', 'كان', 'في', 'على', 'انا', 'انه', 'وكان', 'كنت'].includes(w));
    for (const w of words) {
      const hit = state.dIndex.filter(x => x.hay.includes(w)).slice(0, 2);
      hit.forEach(h => { if (!out.includes(h)) out.push(h); });
      if (out.length >= 6) break;
    }
  }
  return out.slice(0, 14);
}
function interpret() {
  const text = $('#dreamText').value.trim();
  if (text.length < 3) return toast('اكتب حلمك الأول');
  const hits = findSymbols(text);
  const box = $('#dreamResult');
  if (!hits.length) {
    box.innerHTML = `<div class="empty"><span class="big">🤲</span>مالقيتش رموز معروفة في الحلم ده.<br><span class="muted">جرّب تكتب التفاصيل بأسماء واضحة (ماء، نار، شخص، حيوان…)، أو اسأل معبّرًا موثوقًا.</span></div>`;
    return;
  }
  box.innerHTML = `<div class="section-title"><h3>رموز حلمك (${hits.length})</h3></div>` + hits.map(h => symCard(h.d)).join('');
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function symCard(d) {
  return `<div class="card sym-card"><h4>${esc(d.sym)}</h4><p class="txt">${esc(d.text)}</p>
  <div class="cite">${esc(d.cite || 'كتب تعبير الرؤيا')}</div>
  <a class="tiny" style="color:#0e4d3a;font-weight:700" href="#/dream/${encodeURIComponent(d.sym)}">الصفحة الكاملة ←</a></div>`;
}
function symSearch(ev) {
  ev.preventDefault();
  const q = norm($('#symQ').value);
  const list = state.dIndex.filter(x => x.key.includes(q) || x.d.sym.includes($('#symQ').value)).slice(0, 30);
  $('#symList').innerHTML = list.length ? list.map(x => symCard(x.d)).join('') : `<div class="empty">مفيش رمز بالاسم ده.</div>`;
  $('#symList').scrollIntoView({ behavior: 'smooth' });
}
function browseLetter(l) {
  const list = state.dIndex.filter(x => x.d.sym.replace(/^ال/, '').startsWith(l)).slice(0, 40);
  $('#symList').innerHTML = list.length ? list.map(x => symCard(x.d)).join('') : `<div class="empty">مفيش رموز بالحرف ده.</div>`;
  $('#symList').scrollIntoView({ behavior: 'smooth' });
}
function viewSymbol(name) {
  const d = state.dreams.find(x => x.sym === name);
  if (!d) { app.innerHTML = `<div class="empty">الرمز غير موجود. <a href="#/dream">رجوع</a></div>`; return; }
  const related = state.dIndex.filter(x => x.d.sym !== d.sym && (x.hay.includes(stripAl(d.norm)) || x.key.includes(stripAl(d.norm)))).slice(0, 4);
  app.innerHTML = `<div class="back" onclick="history.back()">→ رجوع</div>
  <span class="badge">تفسير رمز</span><h2 class="page">${esc(d.sym)}</h2>
  <div class="card"><p style="margin:0;font-size:15px">${esc(d.text)}</p><div class="cite" style="margin-top:10px;font-size:11.5px;color:#6b7b74;border-top:1px dashed #e7e0d2;padding-top:8px">${esc(d.cite)}</div></div>
  ${related.length ? `<div class="section-title"><h3>رموز قريبة</h3></div>` + related.map(x => `<a class="card qa-item" href="#/dream/${encodeURIComponent(x.d.sym)}"><h4>${esc(x.d.sym)}</h4><p>${esc(x.d.text)}</p></a>`).join('') : ''}
  <div class="note">التعبير اجتهاد ظنّي، والرؤيا الصالحة بشارة. ولو الحلم مقلقك، الأفضل تسأل معبّرًا موثوقًا أو شيخًا تعرفه.</div>`;
  window.scrollTo(0, 0);
}

/* ---------- المصادر ---------- */
function viewSources() {
  app.innerHTML = `<h2 class="page">المصادر والمنهج</h2>
  <p class="muted">التطبيق ده مرجع، مش مفتي. كل معلومة دينية هنا ليها مصدر مذكور، ومفيش جواب بيتألّف.</p>
  <div class="card"><b style="color:#0e4d3a">منهجنا في الجواب الديني</b>
  <ol style="font-size:13.5px;padding-inline-start:18px;margin:8px 0 0">
    <li>نص الآية من المصحف، ورقمها وسورتها.</li>
    <li>نص الحديث من كتب السنة، ومصدره ورقمه وحكم المحدثين عليه (من الموسوعة الحديثية بالدرر السنية).</li>
    <li>قول المذاهب الأربعة، والخلاف لو موجود، من غير ما نخبّي اختلاف العلماء.</li>
    <li>رابط فتوى رسمية من دار الإفتاء المصرية للتفصيل.</li>
    <li>لو مفيش دليل موثوق: بنقول «مالقيناش» ونوجّه لجهة إفتاء.</li>
  </ol></div>
  <div class="section-title"><h3>المصادر</h3></div>
  <ul class="src">${(state.qa.sources || []).map(s => `<li><b>${esc(s.name)}</b><span>${esc(s.detail)}</span>${s.url ? `<br><a class="tiny" style="color:#0e4d3a" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>` : ''}</li>`).join('')}</ul>
  ${disclaimer()}
  <p class="tiny">إصدار ١ · آخر تحديث: ${esc(state.qa.updated || '')} · عدد الأسئلة: ${state.qa.qa.length} · عدد رموز الأحلام: ${state.dreams.length}</p>`;
}

/* ---------- القرآن ---------- */
const RECITER = 'Alafasy_128kbps';
let audioEl = null, playQueue = [];
async function loadQuran() {
  if (state.quran) return state.quran;
  state.quran = await fetch('quran.json').then(r => r.json());
  state.vIndex = [];
  state.quran.forEach(s => s.ayahs.forEach(a => state.vIndex.push({ s: s.n, sn: s.name, i: a.i, t: a.t, n: norm(a.t) })));
  return state.quran;
}
async function viewQuran() {
  app.innerHTML = `<h2 class="page">القرآن الكريم</h2>
  <p class="muted">المصحف كامل — قراءة وسماع وبحث. النص العثماني، والتلاوة للشيخ مشاري العفاسي.</p>
  <form class="search" onsubmit="quranSearch(event)"><input id="vq" type="search" placeholder="ابحث في الآيات… مثل: الصبر"><button type="submit">ابحث</button></form>
  <div id="quranBody"><div class="empty">جارٍ تحميل المصحف…</div></div>`;
  const q = await loadQuran();
  $('#quranBody').innerHTML = `<div class="section-title"><h3>السور (${q.length})</h3></div>
  <div class="grid-sura">${q.map(s => `<a class="card sura" href="#/quran/${s.n}">
    <span class="num">${s.n}</span><div><b>${esc(s.name)}</b><small>${s.ayahs.length} آية · ${s.type === 'Meccan' ? 'مكية' : 'مدنية'}</small></div></a>`).join('')}</div>`;
}
async function quranSearch(ev) {
  ev.preventDefault();
  const q = norm($('#vq').value);
  if (q.length < 2) return toast('اكتب كلمتين على الأقل');
  await loadQuran();
  const hits = state.vIndex.filter(v => v.n.includes(q)).slice(0, 60);
  $('#quranBody').innerHTML = hits.length
    ? `<div class="section-title"><h3>نتائج البحث (${hits.length})</h3></div>` + hits.map(v => `
      <a class="card" href="#/quran/${v.s}"><span class="badge">سورة ${esc(v.sn)} — آية ${v.i}</span>
      <p style="margin:0" class="ayah-mini">${esc(v.t)}</p></a>`).join('')
    : `<div class="empty"><span class="big">🔍</span>مفيش آية فيها الكلمة دي.</div>`;
}
async function viewSurah(n) {
  const q = await loadQuran();
  const s = q.find(x => x.n === n);
  if (!s) { app.innerHTML = `<div class="empty">السورة غير موجودة</div>`; return; }
  app.innerHTML = `<div class="back" onclick="location.hash='#/quran'">→ كل السور</div>
  <h2 class="page">سورة ${esc(s.name)}</h2>
  <p class="muted">${s.ayahs.length} آية · ${s.type === 'Meccan' ? 'مكية' : 'مدنية'}</p>
  <div class="row" style="margin:10px 0"><button class="btn" onclick="playSurah(${n})">▶ تشغيل السورة</button>
  <button class="btn line" onclick="stopAudio()">⏹ إيقاف</button></div>
  ${n !== 1 && n !== 9 ? `<p style="text-align:center;font-size:20px;color:#0e4d3a">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>` : ''}
  ${s.ayahs.map(a => `<div class="ayah" id="a-${a.i}"><p>${esc(a.t)}</p>
    <div class="ayah-bar"><span class="ref">${a.i}</span><button class="tiny play" onclick="playAyah(${n},${a.i})">▶</button></div></div>`).join('')}`;
  window.scrollTo(0, 0);
}
function ayahUrl(n, i) { return `https://everyayah.com/data/${RECITER}/${String(n).padStart(3, '0')}${String(i).padStart(3, '0')}.mp3`; }
function playAyah(n, i) {
  stopAudio(); audioEl = new Audio(ayahUrl(n, i)); audioEl.play().catch(() => toast('تعذّر تشغيل الصوت'));
  const el = document.getElementById('a-' + i); if (el) el.classList.add('playing');
  audioEl.onended = () => { const e2 = document.getElementById('a-' + i); if (e2) e2.classList.remove('playing'); };
}
function playSurah(n) {
  const s = state.quran.find(x => x.n === n); stopAudio(); playQueue = s.ayahs.map(a => a.i); playNext(n);
}
function playNext(n) {
  if (!playQueue.length) return;
  const i = playQueue.shift();
  audioEl = new Audio(ayahUrl(n, i));
  audioEl.play().catch(() => { });
  const el = document.getElementById('a-' + i);
  if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('playing'); }
  document.querySelectorAll('.ayah.playing').forEach(x => { if (x.id !== 'a-' + i) x.classList.remove('playing'); });
  audioEl.onended = () => { if (el) el.classList.remove('playing'); playNext(n); };
}
function stopAudio() { if (audioEl) { audioEl.pause(); audioEl = null; } playQueue = []; document.querySelectorAll('.ayah.playing').forEach(x => x.classList.remove('playing')); }

/* ---------- المواقيت والقبلة ---------- */
const CITIES = [
  { name: 'طنطا', lat: 30.7885, lng: 31.0019 }, { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 }, { name: 'المنصورة', lat: 31.0409, lng: 31.3785 },
  { name: 'الزقازيق', lat: 30.5877, lng: 31.5020 }, { name: 'مكة المكرمة', lat: 21.3891, lng: 39.8579 }
];
function viewTimes() {
  app.innerHTML = `<h2 class="page">مواقيت الصلاة والقبلة</h2>
  <p class="muted">المواقيت حسب موقعك، واتجاه القبلة من الشمال. الحساب بطريقة الهيئة المصرية العامة للمساحة.</p>
  <div class="row" style="margin:12px 0"><button class="btn" onclick="useMyLocation()">📍 استخدم موقعي</button></div>
  <div class="chips">${CITIES.map(c => `<button class="chip" onclick="loadTimes(${c.lat},${c.lng},'${c.name}')">${c.name}</button>`).join('')}</div>
  <div id="timesBody"><div class="empty">اختار مدينتك أو استخدم موقعك.</div></div>`;
}
function useMyLocation() {
  if (!navigator.geolocation) return toast('جهازك مش بيدعم تحديد الموقع');
  $('#timesBody').innerHTML = `<div class="empty">بنحدد موقعك…</div>`;
  navigator.geolocation.getCurrentPosition(
    p => loadTimes(p.coords.latitude, p.coords.longitude, 'موقعك الحالي'),
    () => { $('#timesBody').innerHTML = `<div class="empty">مقدرناش نحدد موقعك. اختار مدينتك من فوق.</div>`; },
    { timeout: 12000, maximumAge: 600000 }
  );
}
async function loadTimes(lat, lng, label) {
  const body = $('#timesBody'); body.innerHTML = `<div class="empty">بنحمّل المواقيت…</div>`;
  const d = new Date(); const ds = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  try {
    const [t, qb] = await Promise.all([
      fetch(`https://api.aladhan.com/v1/timings/${ds}?latitude=${lat}&longitude=${lng}&method=5`).then(r => r.json()),
      fetch(`https://api.aladhan.com/v1/qibla/${lat}/${lng}`).then(r => r.json())
    ]);
    const tm = t.data.timings, hj = t.data.date.hijri;
    const names = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']];
    const now = new Date(); const mins = now.getHours() * 60 + now.getMinutes();
    let next = null;
    names.forEach(([k, ar]) => { if (k === 'Sunrise') return; const [h, m] = tm[k].split(':').map(Number); const v = h * 60 + m; if (v > mins && (!next || v < next.v)) next = { ar, v, k }; });
    body.innerHTML = `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center"><b style="color:#0e4d3a">${esc(label)}</b>
      <span class="tiny">${esc(hj.day)} ${esc(hj.month.ar)} ${esc(hj.year)}هـ</span></div>
      ${next ? `<p class="muted" style="margin:6px 0 0">الصلاة الجاية: <b style="color:#0e4d3a">${next.ar}</b> بعد ${Math.floor((next.v - mins) / 60)} س ${(next.v - mins) % 60} د</p>` : ''}
      <div class="times-grid">${names.map(([k, ar]) => `<div class="tcell ${next && next.k === k ? 'on' : ''}"><span>${ar}</span><b>${esc(tm[k])}</b></div>`).join('')}</div>
      </div>
      <div class="card"><b style="color:#0e4d3a">اتجاه القبلة</b>
        <div class="compass"><div class="needle" style="transform:rotate(${qb.data.direction}deg)">▲</div></div>
        <p class="muted" style="margin:6px 0 0">القبلة على ${qb.data.direction.toFixed(1)}° من الشمال (مع عقارب الساعة).</p>
      </div>`;
  } catch (e) {
    body.innerHTML = `<div class="empty">تعذّر تحميل المواقيت. جرّب تاني بعد شوية.</div>`;
  }
}

/* ---------- PWA ---------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('#installBtn').hidden = false; });
$('#installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return toast('افتح قائمة المتصفح واختار «إضافة إلى الشاشة الرئيسية»');
  deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#installBtn').hidden = true;
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (document.fonts && document.fonts.ready) { document.fonts.ready.then(() => document.body.classList.add('fonts-ready')); }
setTimeout(() => document.body.classList.add('fonts-ready'), 1500);
boot();
