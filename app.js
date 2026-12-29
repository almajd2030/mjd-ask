/* اسأل واستشير — تطبيق مرجعي: جواب بدليله، وحلم بتفسيره */
const DAY_VERSES=[
{t:'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',r:'الرعد ٢٨'},
{t:'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',r:'الشرح ٥'},
{t:'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',r:'الطلاق ٣'},
{t:'إِنَّ اللَّهَ مَعَ الَّذِينَ اتَّقَوا وَّالَّذِينَ هُم مُّحْسِنُونَ',r:'النحل ١٢٨'}
];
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

/* ---------- بحث بالكلمات لا بالجملة ---------- */
const STOPW = new Set('من في علي عن الي ان هل ما ماذا هو هي هذا هذه ده دي و او ثم قد كان يكون لي لنا بس كده يعني انا عندي لو ولا مش كل بعد قبل يا هنا فيه فيها لان عشان علشان شي حاجه ايه كيف لماذا متي اين كم نعم لا مع حتي اذا الا التي الذي هما هم انت انتم انتم ازاي ليه'.split(' '));
const DIALECT = {'ازاي':'كيف','ازاى':'كيف','وانا':'انا','وانت':'انت','وهو':'هو','وهي':'هي','وفي':'في','ومن':'من','ليه':'لماذا','عايز':'اريد','عاوز':'اريد','ينفع':'يجوز','دلوقتي':'الان','علشان':'لان','عشان':'لان','فين':'اين','امتي':'متي','حاجه':'شي','ايوه':'نعم','كده':'هكذا','ممكن':'يجوز','مش':'لا','عندى':'عندي','ابقي':'ابقى','هيحصل':'يحصل','هيكون':'يكون','بتاع':'','بتاعت':'','بتاعي':''};
function words(s, expand){
  const out = [];
  const seen = {};
  const parts = norm(s).split(' ');
  for (let i=0;i<parts.length;i++){
    let w = parts[i];
    if (DIALECT[w] !== undefined) w = DIALECT[w];
    if (!w || w.length < 2 || STOPW.has(w) || seen[w]) continue;
    seen[w] = 1;
    out.push(w);
    const bare = w.slice(1);
    if (expand && w.length > 3 && (w.charAt(0) === 'و' || w.charAt(0) === 'ف') && !STOPW.has(bare) && !seen[bare]) { seen[bare] = 1; out.push(bare); }
  }
  return out;
}
const LOW = new Set('يجوز حكم حلال حرام اريد اعرف ممكن طريق شيء حاله امر نسيت نسيان نسي'.split(' '));
function stem(w){
  return w.replace(/(ها|هم|كم|نا|ين|ون|ات|ان|ي|ه)$/,'');
}
function scoreOf(qw, item){
  const matched = {};
  let sc = 0;
  function add(w, pts){ if (!matched[w]) { matched[w] = 1; sc += pts; } }
  for (let i=0;i<qw.length;i++){
    const t = qw[i], st = stem(t);
    for (let j=0;j<item.tk.length;j++){
      const w = item.tk[j], sw = stem(w);
      if (w === t || (st.length >= 3 && sw === st)) { add(w, 4); continue; }
      if (st.length >= 3 && sw.length >= 3 && (sw.indexOf(st) === 0 || st.indexOf(sw) === 0)) { add(w, 2); continue; }
      if (t.length >= 3 && w.indexOf(t) === 0) add(w, 2);
    }
  }
  if (item.qt) {
    for (let i=0;i<qw.length;i++){
      const t = qw[i], st = stem(t);
      for (let j=0;j<item.qt.length;j++){
        const w = item.qt[j], sw = stem(w);
        if (w === t || (st.length >= 3 && sw === st)) add('q:' + w, 3);
      }
    }
  }
  return sc;
}
function strongHit(qw, item){
  const content = qw.filter(t => !LOW.has(t));
  let hits = 0, strongExact = false;
  for (let i=0;i<content.length;i++){
    const t = content[i];
    const st = stem(t);
    if (item.tk.indexOf(t) >= 0 || item.tk.some(w => stem(w) === st && st.length >= 3)){
      hits++;
      if (t.length >= 4) strongExact = true;
      continue;
    }
    if (scoreOf([t], item) > 0) hits++;
  }
  return hits >= 2 || strongExact;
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
    state.qIndex = qa.qa.map(e => ({ e, hay: norm([e.q, e.short, e.detail, (e.tags || []).join(' '), e.section].join(' ')), tk: words(e.q, true).concat(words((e.tags || []).join(' '), true)).concat(words(e.short, true)), qt: words(e.q, true) }));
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

/* ---------- SVG icons (no emoji) ---------- */
const ICONS = {
  masjid:'<path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M9.5 20v-4.5a2.5 2.5 0 0 1 5 0V20"/><path d="M2.5 20h19"/>',
  moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  book:'<path d="M12 6.6C10 5 7.4 4.3 4 4.4v13.2c3.4-.1 6 .6 8 2.2 2-1.6 4.6-2.3 8-2.2V4.4c-3.4-.1-6 .6-8 2.2z"/><path d="M12 6.6v13.2"/>',
  clock:'<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3 2"/>',
  coins:'<ellipse cx="12" cy="6.6" rx="6.8" ry="2.9"/><path d="M5.2 6.6v4.8c0 1.6 3 2.9 6.8 2.9s6.8-1.3 6.8-2.9V6.6"/><path d="M5.2 11.4v4.8c0 1.6 3 2.9 6.8 2.9s6.8-1.3 6.8-2.9v-4.8"/>',
  family:'<circle cx="8" cy="8" r="2.5"/><circle cx="16" cy="8" r="2.5"/><path d="M3.6 19c0-2.6 2-4.5 4.4-4.5s4.4 1.9 4.4 4.5"/><path d="M11.6 19c0-2.6 2-4.5 4.4-4.5s4.4 1.9 4.4 4.5"/>',
  handshake:'<path d="M3 12.6l2.9-2.9 3.3 3.3"/><path d="M21 12.6l-2.9-2.9-3.3 3.3"/><path d="M5.9 9.7l3.3 3.3 2.8-2.8 2.8 2.8 3.3-3.3"/><path d="M9.2 19.2l2.8-2.8 2.8 2.8"/>',
  gem:'<path d="M7.2 4h9.6l3.4 5L12 20 3.8 9z"/><path d="M3.8 9h16.4"/><path d="M12 4l-2.4 5L12 20l2.4-11z"/>',
  dua:'<path d="M8 20.2c-2.2-1.5-3.6-3.8-3.6-6.4V9.3a1.6 1.6 0 0 1 3.2 0v2.9"/><path d="M16 20.2c2.2-1.5 3.6-3.8 3.6-6.4V9.3a1.6 1.6 0 0 0-3.2 0v2.9"/><path d="M8 12.2V7.5a1.6 1.6 0 0 1 3.2 0v4.7"/><path d="M16 12.2V7.5a1.6 1.6 0 0 0-3.2 0v4.7"/>',
  alert:'<path d="M12 3.6 2.9 20h18.2L12 3.6Z"/><path d="M12 9.2v4.6"/><path d="M12 17.1h.01"/>',
  check:'<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>'
};
const EMO2KEY = {'🕌':'masjid','🌙':'moon','📖':'book','🕐':'clock','💰':'coins','👨‍👩‍👧':'family','🤝':'handshake','💎':'gem','🤲':'dua'};
function ic(key){
  const p = ICONS[EMO2KEY[key] || key] || ICONS.book;
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

function sectionIcon(id) { const s = (state.qa.sections || []).find(x => x.id === id); return s ? ic(s.icon) : ic('book'); }
function disclaimer() {
  return `<div class="note"><b>تنبيه:</b> ده للاسترشاد العام، مش فتوى شخصية. لو الأمر يخصك أنت، اسأل عالمًا موثوقًا أو جهة إفتاء معتمدة زي دار الإفتاء المصرية.</div>`;
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; setTimeout(() => t.hidden = true, 1800); }

/* ---------- الراوتر ---------- */
function render() {
  if (!state.qa) return;
  const hash = location.hash || '#/';
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  const parts = path.split('/').filter(Boolean);
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('active', a.dataset.tab === (parts[0] || 'home')));
  const view = parts[0] || 'home';
  if (view === 'home') return viewHome();
  if (view === 'ask') return parts[1] ? viewAnswer(parts[1]) : viewAsk();
  if (view === 'quran') return parts[1] ? viewSurah(+parts[1]) : viewQuran();
  if (view === 'times') return viewTimes();
  if (view === 'adhkar') return viewAdhkar();
  if (view === 'dream') return parts[1] ? viewSymbol(decodeURIComponent(parts[1])) : viewDream();
  if (view === 'sources') return viewSources();
  viewHome();
}
window.addEventListener('hashchange', render);

/* ---------- الرئيسية ---------- */

function fmtRef(r){
  const m = String(r).trim().match(/^(.*?)\s*([\u0660-\u0669\d]+)$/);
  return m ? `سورة ${m[1]} — الآية ${m[2]}` : `سورة ${r}`;
}

function viewHome() {
  const top = state.qa.qa.slice(0, 5);
  const dv = DAY_VERSES[new Date().getDate() % DAY_VERSES.length];
  app.innerHTML = `
  <div class="hero">
    <div class="ms">
      <div class="bism">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</div>
      <div class="msframe"><p class="hverse">${esc(dv.t)}</p></div>
      <div class="href">${esc(fmtRef(dv.r))}</div>
      <div class="sadaq">صَدَقَ اللهُ الْعَظِيم</div>
      <div class="sig">اسأل واستشير مع محمود أبو المجد سليم</div>
    </div>
  </div>
  <div class="entry">
    <a href="#/ask"><span class="ic">${ic('masjid')}</span><b>سؤال ديني</b><small>جواب + الآية + الحديث + قول المذاهب</small></a>
    <a href="#/dream"><span class="ic">${ic('moon')}</span><b>فسّر حلمك</b><small>اكتب حلمك ويظهر تفسير كل رمز فيه</small></a>
    <a href="#/quran"><span class="ic">${ic('book')}</span><b>القرآن الكريم</b><small>اقرأ، اسمع، وابحث في الآيات</small></a>
    <a href="#/times"><span class="ic">${ic('clock')}</span><b>مواقيت الصلاة</b><small>مواقيت يومك والقبلة حسب موقعك</small></a>
  </div>
  <form class="search" onsubmit="goAsk(event)">
    <input id="homeQ" type="search" placeholder="اكتب سؤالك… مثل: حكم تأخير الصلاة" aria-label="ابحث في الأسئلة">
    <button type="submit">ابحث</button>
  </form>
  <div class="section-title"><h3>الأقسام</h3></div>
  <div class="chips">${(state.qa.sections || []).map(s => `<a class="chip" href="#/ask/${''}" onclick="setSection('${s.id}');return false;">${ic(s.icon)} ${s.name}</a>`).join('')}</div>
  <div class="section-title"><h3>أسئلة يبحث عنها الناس</h3><a href="#/ask">كل الأسئلة</a></div>
  ${top.map(qaCard).join('')}
  <div class="note">المحتوى الديني مبني على مصادر معلنة: القرآن الكريم، والأحاديث المخروجة في الدرر السنية بأرقامها وأحكامها، وفتاوى دار الإفتاء المصرية. <a href="#/sources" style="color:#0e4d3a;font-weight:700">المصادر كاملة</a></div>`;
}
function goAsk(ev) { ev.preventDefault(); const q = $('#homeQ').value.trim(); location.hash = '#/ask?q=' + encodeURIComponent(q); }

/* ---------- الأسئلة ---------- */
let askState = { q: '', section: '' };
function setSection(id) { askState.section = id; location.hash = '#/ask'; render(); }

/* ---------- إجابة مباشرة من Gemini (اختيارية) ---------- */
/* endpoint for the live answer (Supabase Edge Function). Set when the URL arrives. */
const LIVE_ENDPOINT = 'https://lqsfohecdodmfmahfbjj.supabase.co/functions/v1/ask';
const LIVE_TOKEN = '3f357e99cd0f970fc742792d2dee315d';
function livePrompt(q){
  return 'أنت مساعد فتوى دقيق. أجب عن السؤال التالي بالعربية المصرية البسيطة، في أقل من 150 كلمة.\n'
    + 'قواعد ملزمة:\n'
    + '1) لا تجيب إلا من القرآن الكريم، والسنة الصحيحة، والفتاوى المعتمدة (دار الإفتاء المصرية، الأزهر الشريف، هيئة كبار العلماء، اللجنة الدائمة).\n'
    + '2) اذكر الآية مع اسم السورة ورقم الآية.\n'
    + '3) اذكر الحديث مع المصدر (البخاري أو مسلم أو غيرهما) ورقم الحديث وحكمه (صحيح/حسن/ضعيف). لا تذكر حديثًا لا تعرف رقمه وحكمه.\n'
    + '4) إذا اختلفت المذاهب فاذكر الخلاف باختصار وسمِّ المذاهب.\n'
    + '5) إذا لم تجد دليلًا موثوقًا فاكتب بالحرف: «مالقيتش دليل موثوق» وقل له يسأل دار الإفتاء المصرية. لا تخترع ولا تخمّن.\n'
    + '6) اختم بهذا السطر بالحرف: «ده للاسترشاد، مش بديل عن سؤال عالم.»\n'
    + '7) اكتب فقرة أو فقرتين متصلتين من غير عناوين ولا ترقيم.\n'
    + 'السؤال: ' + q;
}
function rlState(){
  let st = {};
  try { st = JSON.parse(localStorage.getItem('ask.rl') || '{}') || {}; } catch (e) { st = {}; }
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  if (st.day !== today) { st.day = today; st.dayCount = 0; }
  if (!st.minStart || now - st.minStart > 60000) { st.minStart = now; st.minCount = 0; }
  return st;
}
function rlCan(){ const st = rlState(); return st.dayCount < 500 && st.minCount < 15; }
function rlBump(){
  const st = rlState();
  st.dayCount = (st.dayCount || 0) + 1;
  st.minCount = (st.minCount || 0) + 1;
  try { localStorage.setItem('ask.rl', JSON.stringify(st)); } catch (e) { }
}
const LIVE_ERR = {
  origin_not_allowed: 'خدمة الإجابة مش متاحة من العنوان ده دلوقتي.',
  rate_limited: 'وصلت لحد الأسئلة المسموح من الشبكة اللي انت عليها (٢٠ سؤال في الساعة). جرّب تاني بعد شوية، أو اسأل دار الإفتاء المصرية.',
  forbidden: 'خدمة الإجابة رفضت الطلب. حدّث الصفحة وجرّب تاني.',
  server_misconfigured: 'خدمة الإجابة مش متظبطة دلوقتي.',
  busy: 'الخدمة مشغولة شوية. جرّب بعد دقيقة.',
  bad_question: 'السؤال قصير أو طويل زيادة — اكتبه من ٢ لـ٤٠٠ حرف.',
  bad_json: 'حصلت مشكلة في الطلب، جرّب تاني.',
  upstream_error: 'خدمة الإجابة وقعت مؤقتًا، جرّب تاني بعد شوية.',
  no_answer: 'مالقيتش جواب موثوق للسؤال ده.',
  timeout_or_network: 'الاتصال بطيء أو اتقطع، جرّب تاني.',
  nokey: 'خدمة الإجابة مش متظبطة دلوقتي.'
};
function liveErrText(code){
  return LIVE_ERR[code] || 'مش قادر أجيب جواب دلوقتي. جرّب تاني، أو اسأل دار الإفتاء المصرية.';
}
async function askEndpoint(q){
  q = String(q || '').trim();
  if (q.length < 2) { const e = new Error('bad_question'); e.code = 'bad_question'; throw e; }
  if (q.length > 400) q = q.slice(0, 400);
  if (!rlCan()) { const e = new Error('rate_limited'); e.code = 'rate_limited'; throw e; }
  let res;
  try {
    res = await fetch(LIVE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-ask-token': LIVE_TOKEN },
      body: JSON.stringify({ question: q })
    });
  } catch (netErr) {
    const e = new Error('timeout_or_network'); e.code = 'timeout_or_network'; throw e;
  }
  let d = null;
  try { d = await res.json(); } catch (parseErr) { d = null; }
  if (d && d.ok && d.answer) { rlBump(); return String(d.answer).trim(); }
  const code = (d && d.error) ? d.error : ('http_' + res.status);
  const e = new Error(code); e.code = code; throw e;
}
function liveCard(text){
  return '<div class="card live">'
    + '<div class="live-top"><span class="badge live-badge">إجابة مباشرة — مش من بنك الأسئلة</span></div>'
    + '<div class="ai-warn">' + ic('alert') + '<span><b>جواب مولَّد آليًا</b> — مش فتوى معتمدة، ومحدش من أهل العلم راجعه.</span></div>'
    + '<div class="live-text">' + esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n+/g, '<br>') + '</div>'
    + '<div class="src-note"><b>مصادر الجواب:</b> اللي مذكورة جوه النص فوق. راجعها بنفسك قبل ما تعمل بيها — '
    + '<a href="https://www.dar-alifta.org/ar/fatwa/fatwa-request" target="_blank" rel="noopener">تأكد من دار الإفتاء المصرية</a>.</div>'
    + '<div class="note" style="margin:12px 0 0">ده للاسترشاد العام، مش فتوى شخصية. لو الأمر يخصك انت، اسأل عالمًا موثوقًا.</div>'
    + '</div>';
}
function noMatchBlock(nearest){
  return '<div class="empty"><span class="big">' + ic('book') + '</span><b>مالقيتش جواب موثوق للسؤال ده</b><br>'
    + '<span class="muted">مش هنألّف جواب من غير مصدر. اسأل جهة إفتاء معتمدة، أو بصّ على أقرب الأسئلة اللي عندنا.</span>'
    + '<div class="row" style="justify-content:center;margin-top:14px">'
    + '<a class="btn" href="https://www.dar-alifta.org/ar/fatwa/fatwa-request" target="_blank" rel="noopener">اسأل دار الإفتاء المصرية</a>'
    + '<a class="btn line" href="#nearest">شوف أقرب الأسئلة</a></div></div>'
    + '<div id="nearest" class="section-title"><h3>أقرب الأسئلة</h3></div>'
    + nearest.map(function(e){ return qaCard(e); }).join('');
}
async function runLive(q, nearest){
  const box = document.getElementById('liveBox');
  if (!box) return;
  if (!LIVE_ENDPOINT) { box.innerHTML = noMatchBlock(nearest); return; }
  box.innerHTML = '<div class="card live-loading"><span class="spinner" aria-hidden="true"></span>'
    + '<span class="muted">بندوّر على جواب موثوق… ممكن ياخد ثانية أو اتنين.</span></div>';
  try {
    const txt = await askEndpoint(q);
    box.innerHTML = liveCard(txt);
  } catch (err) {
    const code = (err && err.code) || '';
    box.innerHTML = '<div class="empty"><b>' + esc(liveErrText(code)) + '</b></div>' + noMatchBlock(nearest);
  }
}

function viewAsk() {
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  if (params.get('q') !== null) askState.q = params.get('q');
  const qw = words(askState.q);
  let list = state.qIndex;
  let nearest = [];
  if (qw.length){
    const scored = list.map(x => ({ x: x, s: scoreOf(qw, x) })).sort((a, b) => b.s - a.s);
    nearest = scored.slice(0, 5).map(o => o.x.e);
    list = scored.filter(o => o.s > 0 && strongHit(qw, o.x)).map(o => o.x);
  }
  if (askState.section) list = list.filter(x => x.e.section === askState.section);
  const noMatch = qw.length > 0 && list.length === 0;
  app.innerHTML = `
  <h2 class="page">سؤال ديني</h2>
  <p class="muted">كل جواب معاه دليله ومصدره، ومفيش جواب من غير مصدر.</p>
  <form class="search" onsubmit="askSearch(event)">
    <input id="askQ" type="search" value="${esc(askState.q)}" placeholder="ابحث في الأسئلة…" aria-label="ابحث">
    <button type="submit">ابحث</button>
  </form>
  <div class="chips">
    <button class="chip ${!askState.section ? 'on' : ''}" onclick="setSection('')">الكل</button>
    ${(state.qa.sections || []).map(s => `<button class="chip ${askState.section === s.id ? 'on' : ''}" onclick="setSection('${s.id}')">${ic(s.icon)} ${s.name}</button>`).join('')}
  </div>
  ${noMatch ? `<div id="liveBox">${noMatchBlock(nearest)}</div>`
  : (list.length ? list.map(x => qaCard(x.e)).join('') : `<div class="empty"><span class="big">${ic('book')}</span>مفيش أسئلة في القسم ده لسه.</div>`)}
  ${disclaimer()}`;
  if (noMatch && qw.length) { try { runLive(askState.q, nearest); } catch (e) { } }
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
  <div class="row" style="margin-top:16px">
    <button class="btn" onclick="shareAnswer('${esc(e.id)}')">احفظ الجواب كصورة</button>
  </div>
  ${disclaimer()}`;
  window.scrollTo(0, 0);
}

/* ---------- صورة الجواب ---------- */
function wrapLines(ctx, text, maxW){
  const words = String(text).split(/\s+/); const out = []; let line = '';
  for (const w of words){
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line){ out.push(line); line = w; }
    else line = test;
  }
  if (line) out.push(line);
  return out;
}
function drawAnswer(e){
  const W = 1080, PAD = 64, maxW = W - PAD*2;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const blocks = [];
  blocks.push({kind:'q', text: e.q});
  blocks.push({kind:'short', text: e.short});
  (e.quran || []).slice(0,1).forEach(v => blocks.push({kind:'verse', text: v.text}));
  (e.hadith || []).slice(0,1).forEach(h => blocks.push({kind:'hadith', text: '«' + h.matn + '»\n' + (h.display || (h.source + ' ' + h.number + ' — ' + h.grade))}));
  const fontOf = k => k === 'q' ? '600 42px "Reem Kufi",serif'
    : k === 'short' ? '400 33px "IBM Plex Sans Arabic",sans-serif'
    : k === 'verse' ? '400 40px "Scheherazade New",serif'
    : '400 30px "IBM Plex Sans Arabic",sans-serif';
  const lhOf = k => k === 'q' ? 62 : k === 'short' ? 56 : k === 'verse' ? 66 : 48;
  const laid = [];
  let y = 0;
  for (const b of blocks){
    ctx.font = fontOf(b.kind);
    const lines = wrapLines(ctx, b.text, maxW);
    laid.push(Object.assign({}, b, {lines: lines, lh: lhOf(b.kind)}));
    y += lines.length * lhOf(b.kind) + 34;
  }
  const H = 260 + y + 150;
  cv.width = W; cv.height = H;
  const g = ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,'#10231d'); g.addColorStop(1,'#080d0b');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle = 'rgba(201,162,39,.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(26,26,W-52,H-52);
  ctx.textAlign = 'right'; ctx.direction = 'rtl';
  ctx.fillStyle = '#c9a227'; ctx.font = '500 30px "Reem Kufi",serif';
  ctx.fillText('اسأل واستشير', W-PAD, 96);
  ctx.fillStyle = '#8f9b91'; ctx.font = '400 24px "IBM Plex Sans Arabic",sans-serif';
  ctx.fillText(sectionName(e.section), W-PAD, 138);
  let cy = 210;
  for (const b of laid){
    ctx.fillStyle = b.kind === 'q' ? '#fbf6ea' : b.kind === 'verse' ? '#f4ead2' : b.kind === 'hadith' ? '#e8e1cf' : '#e9e2d0';
    ctx.font = fontOf(b.kind);
    for (const ln of b.lines){ ctx.fillText(ln, W-PAD, cy); cy += b.lh; }
    cy += 34;
  }
  ctx.fillStyle = '#c9a227'; ctx.font = '400 24px "Scheherazade New",serif';
  ctx.fillText('اسأل واستشير مع محمود أبو المجد سليم', W-PAD, H-70);
  ctx.fillStyle = '#7e8a80'; ctx.font = '400 22px "IBM Plex Sans Arabic",sans-serif';
  ctx.fillText('almajd2030.github.io/mjd-ask', W-PAD, H-34);
  return cv;
}
function shareAnswer(id){
  const e = state.qa.qa.find(x => x.id === id);
  if (!e) return;
  const cv = drawAnswer(e);
  cv.toBlob(async (blob) => {
    if (!blob) return toast('مش قادر أعمل الصورة');
    const file = new File([blob], 'jawab-' + id + '.png', {type:'image/png'});
    if (navigator.canShare && navigator.canShare({files:[file]})){
      try { await navigator.share({files:[file], title: e.q}); return; } catch (err) { }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
    toast('اتحفظت الصورة في التنزيلات');
  }, 'image/png');
}

/* ---------- الأحلام: مفسّر سردي ---------- */
let picks = [];      // رموز الحلم المختارة
let dreamText = '';

const PLAIN = {
  'ماء': 'الماء في الحلم غالبًا حياة ورزق وخير، وصفاؤه صفاء الحال، وكدره تعب أو قلق.',
  'بحر': 'البحر دنيا واسعة فيها رزق وخوف، والنجاة منه نجاة من همّ كبير.',
  'نهر': 'النهر رزق يجري وسعة في العيش، وجريانه القوي قد يعني همًّا يمرّ.',
  'مطر': 'المطر رحمة وخير وفرج بعد ضيق.',
  'نار': 'النار قد تكون فتنة أو سلطانًا أو مرضًا، وقد تكون نورًا وهداية بحسب حالها.',
  'ثعبان': 'الثعبان عدوّ يظهر لك، وقوّته على قدر حجمه في الحلم.',
  'حية': 'الحيّة عدوّ قريب أو مال، ولدغها أذى من عدوّ.',
  'خيل': 'الخيل عزّ وقوّة وسلطان، وسرعة الخيل سرعة في أمرك.',
  'حصان': 'الحصان عزّ وقوّة ومنصب، وركوبه نيل مرتبة.',
  'كلب': 'الكلب عدوّ ضعيف أو تابع، ونباحه كلام فيك.',
  'هر': 'الهرّ خادم أو لصّ صغير أو امرأة، ولطفه لطف في العيش.',
  'طير': 'الطير رزق وسفر وأخبار، والطيران صعود وفرج.',
  'شجر': 'الشجر رجال وأهل، وثمره أثرهم، واليابس منه ضعف.',
  'بيت': 'البيت الدار والأهل، وبناؤه صلاح حال، وخرابه فراق أو همّ.',
  'باب': 'الباب مدخل الرزق أو الأمر، وفتحه فرج، وإغلاقه منع.',
  'مفتاح': 'المفتاح فرج بعد تعسّر، وقضاء حاجة، وربما ولاية أمر.',
  'سيف': 'السيف قوة وسلطان وحجّة، وحدّه حِدّة في الخصومة.',
  'ذهب': 'الذهب مال وهمّ معه، وربما كان غنمًا أو ميراثًا.',
  'مال': 'المال رزق وهمّ بقدره، وزيادته في الحلم سعة.',
  'موت': 'الموت في الحلم تغيّر حال أو توبة أو سفر، وليس موتًا حقيقيًا في الغالب.',
  'ميت': 'الميت في الحلم خبر أو نصيحة أو انقطاع أمر.',
  'عرس': 'العرس فرح واجتماع، وربما كان همًّا يُفرج عنه.',
  'زواج': 'الزواج ارتباط وعهد، وقد يكون رزقًا أو همًّا بقدره.',
  'طفل': 'الطفل همّ يُربّى أو رزق جديد أو بداية أمر.',
  'دم': 'الدم مال حرام أو أذى، وخروجه فرج من ضيق.',
  'مرض': 'المرض ضعف في الدين أو الدنيا، وشفاؤه فرج.',
  'طعام': 'الطعام رزق، وأكله نيل منه، وطيبه طيب الرزق.',
  'خبز': 'الخبز رزق أساسي وعلم نافع.',
  'عسل': 'العسل شفاء ورزق طيب وكلام حلو.',
  'لبن': 'اللبن فطرة وعلم ورزق صافٍ.',
  'شمس': 'الشمس سلطان أو أب أو أمر ظاهر، وكسوفها همّ في ذلك.',
  'قمر': 'القمر وزير أو امرأة أو خبر، ونقصه نقص في ذلك.',
  'نجوم': 'النجوم رؤساء وعلماء وأخبار.',
  'ليل': 'الليل ستر وهمّ، وطول الليل طول حيرة.',
  'نور': 'النور هداية وعلم وفرج.',
  'ظلام': 'الظلام حيرة وضلال، والخروج منه فرج.',
  'جبل': 'الجبل عظيم من الناس أو أمر صعب، والصعود عليه علوّ.',
  'طريق': 'الطريق دين أو مسلك حياة، واستقامته استقامة الحال.',
  'مدينة': 'المدينة مجتمع وأهل وسلطان.',
  'سوق': 'السوق دنيا ومعاملات ورزق.',
  'مسجد': 'المسجد دين وصلاح وأهل خير.',
  'قرآن': 'القرآن علم ودين وهداية ورفعة.',
  'صلاة': 'الصلاة دين وأمانة وقضاء حاجة.',
  'حج': 'الحج قضاء حاجة وبلوغ أمل.',
  'جنازة': 'الجنازة خبر أو انقطاع أمر أو موعظة.',
  'قبر': 'القبر ستر أو سجن أو نهاية أمر.',
  'جنة': 'الجنة فرح ونجاة ورزق واسع.',
  'جهنم': 'جهنم ضيق وشدة تُخشى، والتوبة منها نجاة.',
  'قيامة': 'القيامة تحوّل كبير في الحال أو حساب.',
  'ملك': 'الملك سلطان أو عظيم قدر.',
  'شيطان': 'الشيطان وسواس وعدوّ يفسد أمرك.',
  'سفر': 'السفر تغيّر حال وانتقال من همّ إلى فرج.',
  'بكاء': 'البكاء رحمة وفرج، وبكاء بلا صوت همّ.',
  'خوف': 'الخوف في الحلم أمان في اليقظة، وربما كان تحذيرًا.',
  'فرح': 'الفرح في الحلم قد يكون همًّا، وضيق الحلم قد يكون فرجًا.',
  'ضيق': 'الضيق في الحلم سعة بعده، والله أعلم.'
};


/* quote the part of the book text that actually belongs to this symbol */
function quoteOf(d){
  const t = String(d.text||'').replace(/\s+/g,' ').trim();
  if (t.length <= 240) return t;
  const sym = String(d.sym||'').replace(/[\u064B-\u0652]/g,'').trim();
  const bare = sym.replace(/^ال/,'');
  const clauses = t.match(/[^.،؛]+[.،؛]?/g) || [t];
  let start = 0;
  for (let i=0;i<clauses.length;i++){
    const c = clauses[i];
    if (c.includes(sym) || (bare.length > 2 && c.includes(bare))) { start = i; break; }
  }
  let out = clauses.slice(start).join(' ').trim();
  if (out.length > 260){
    out = out.slice(0,260);
    const cut = out.lastIndexOf(' ');
    if (cut > 120) out = out.slice(0,cut);
  }
  return (start > 0 ? '… ' : '') + out.trim() + (out.length < t.length ? ' …' : '');
}

function plainOf(d) {
  const key = stripAl(d.norm);
  if (PLAIN[key]) return PLAIN[key];
  // اشتقاق مبسّط من نص الكتاب: أول جملة واضحة
  let t = d.text.replace(/^[\(\)\s«»]+/, '');
  t = t.split(/[.؟!]\s/)[0];
  if (t.length > 165) t = t.slice(0, 162).replace(/\s\S*$/, '') + '…';
  return t;
}
function morphs(word) {
  const w = stripAl(norm(word));
  const out = new Set([w]);
  const add = x => { if (x.length > 2) out.add(x); };
  add(w.replace(/^(ال)+/, ''));
  add(w.replace(/(ها|هم|هما|هن|ه|ك|ي|نا)$/, ''));
  add(w.replace(/(ات|ون|ين|ان|تين)$/, ''));
  add(w.replace(/(ات|ون|ين)$/, 'ة'));
  add(w.replace(/ة$/, ''));
  return [...out];
}
function findSymbols(text) {
  const t = ' ' + norm(text) + ' ';
  const words = new Set(norm(text).split(' '));
  const found = [];
  const push = it => { if (it && !found.includes(it)) found.push(it); };
  for (const it of state.dIndex) {
    const k = stripAl(it.key);
    if (k.length < 2) continue;
    const forms = morphs(it.d.sym);
    if (forms.some(f => words.has(f))) push(it);
  }
  for (const w of words) {
    if (SYN[w]) { const hit = state.dIndex.find(x => stripAl(x.key) === SYN[w]); push(hit); }
  }
  if (found.length < 2) {
    for (const w of words) {
      if (w.length < 3) continue;
      const hit = state.dIndex.filter(x => x.hay.includes(w)).slice(0, 1);
      hit.forEach(push);
      if (found.length >= 4) break;
    }
  }
  return found.slice(0, 16);
}
function viewDream() {
  app.innerHTML = `<h2 class="page">فسّر حلمك</h2>
  <p class="muted">اكتب حلمك بكل تفاصيله، ونطلع لك تفسير كل رمز فيه بشرح مبسّط، مع نص الكتاب ومرجعه.</p>
  <div class="dream-box">
    <textarea id="dreamText" placeholder="مثال: رأيت إني ماشي في شارع واسع، ولقيت بحر قدامي، وبعدين شفت ثعبان على الشجرة ودخلت بيت فيه مفتاح…">${esc(dreamText)}</textarea>
    <div class="row" style="margin-top:10px">
      <button class="btn" onclick="interpret()">فسّر حلمي</button>
      <button class="btn line" onclick="clearDream()">مسح</button>
    </div>
  </div>
  <div id="dreamResult"></div>
  <div class="section-title"><h3>أو دوّر على رمز</h3></div>
  <form class="search" onsubmit="symSearch(event)"><input id="symQ" type="search" placeholder="اكتب الرمز: ماء، ثعبان، عرس…"><button type="submit">ابحث</button></form>
  <div class="chips">${'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('').map(l => `<button class="chip" onclick="browseLetter('${l}')">${l}</button>`).join('')}</div>
  <div id="symList"></div>
  <div class="note"><b>ملاحظة:</b> التعبير ظنّ واجتهاد مش حكم قاطع. النصوص منقولة بألفاظها من كتب التعبير المعتمدة مع الكتاب والصفحة، والشرح المبسّط مختصر من النص نفسه. والله أعلم.</div>`;
}
function clearDream() { dreamText = ''; picks = []; $('#dreamText').value = ''; $('#dreamResult').innerHTML = ''; }
function interpret() {
  const text = $('#dreamText').value.trim();
  if (text.length < 4) return toast('اكتب حلمك الأول');
  dreamText = text;
  picks = findSymbols(text);
  renderDream();
}
function renderDream() {
  const box = $('#dreamResult');
  if (!picks.length) {
    box.innerHTML = `<div class="empty"><span class="big">${ic('dua')}</span>مالقيناش رموز معروفة في الحلم ده.<br>
    <span class="muted">جرّب تكتب التفاصيل بأسماء واضحة (ماء، نار، ثعبان، بيت…)، أو ضيف الرمز بنفسك من تحت.</span></div>` + addBox();
    return;
  }
  const names = picks.map(p => p.d.sym).slice(0, 4).join('، ');
  box.innerHTML = `
  <div class="card intro">
    <b>حلمك في سطر:</b> حلمك فيه ${picks.length} رموز، أبرزها: ${esc(names)}${picks.length > 4 ? ' وغيرها' : ''}. كل رمز بنشرحه بلغة بسيطة، وتحت كل شرح نص الكتاب اللي اتفسر منه.
  </div>
  ${picks.map((p, i) => `<div class="card sym-card">
    <div class="sym-head"><h4>${esc(p.d.sym)}</h4><button class="x" onclick="dropPick(${i})" title="شيل الرمز">×</button></div>
    <p class="plain">${esc(plainOf(p.d))}</p>
    <details><summary>نص الكتاب</summary><p class="txt">${esc(quoteOf(p.d))}</p><div class="cite">${esc(p.d.cite)}</div></details>
    <a class="tiny" style="color:var(--gold);font-weight:600" href="#/dream/${encodeURIComponent(p.d.sym)}">الصفحة الكاملة ←</a>
  </div>`).join('')}
  <div class="card intro"><b>الخلاصة:</b> حلمك بيدور حول ${picks.slice(0, 3).map(p => esc(p.d.sym)).join(' و')}. اقرأ كل رمز في ضوء حالتك أنت، وربط الرموز ببعضها اجتهاد يعبّر عنه من يفهم حالك. والتعبير ظنّ، والله أعلم.</div>
  ${addBox()}`;
}
function addBox() {
  return `<div class="card"><b style="color:var(--gold-soft);font-size:13px">ضيف رمز ناقص</b>
  <form class="search" style="margin:10px 0 0" onsubmit="addPick(event)">
    <input id="addQ" type="search" placeholder="اسم الرمز…"><button type="submit">ضيف</button>
  </form></div>`;
}
function addPick(ev) {
  ev.preventDefault();
  const q = norm($('#addQ').value);
  const hit = state.dIndex.find(x => stripAl(x.key) === q) || state.dIndex.find(x => x.key.includes(q));
  if (!hit) return toast('مفيش رمز بالاسم ده');
  if (!picks.includes(hit)) picks.push(hit);
  renderDream();
}
function dropPick(i) { picks.splice(i, 1); renderDream(); }
function symCard(d) {
  return `<div class="card sym-card"><h4>${esc(d.sym)}</h4><p class="txt">${esc(plainOf(d))}</p>
  <div class="cite">${esc(d.cite || 'كتب تعبير الرؤيا')}</div>
  <a class="tiny" style="color:var(--gold);font-weight:600" href="#/dream/${encodeURIComponent(d.sym)}">الصفحة الكاملة ←</a></div>`;
}
function symSearch(ev) {
  ev.preventDefault();
  const raw = $('#symQ').value; const q = norm(raw);
  const list = state.dIndex.filter(x => x.key.includes(q) || x.d.sym.includes(raw)).slice(0, 30);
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
  <div class="card"><p class="plain" style="font-size:14.5px">${esc(plainOf(d))}</p>
  <details><summary>نص الكتاب كامل</summary><p class="txt" style="font-size:13px;color:#ded6c4">${esc(quoteOf(d))}</p><div class="cite">${esc(d.cite)}</div></details></div>
  ${related.length ? `<div class="section-title"><h3>رموز قريبة</h3></div>` + related.map(x => `<a class="card qa-item" href="#/dream/${encodeURIComponent(x.d.sym)}"><h4>${esc(x.d.sym)}</h4><p>${esc(plainOf(x.d))}</p></a>`).join('') : ''}
  <div class="note">التعبير اجتهاد ظنّي، والرؤيا الصالحة بشارة. ولو الحلم مقلقك، اسأل معبّرًا موثوقًا أو شيخًا تعرفه.</div>`;
  window.scrollTo(0, 0);
}

/* ---------- المصادر ---------- */

/* ---------- الأذكار والعدّاد ---------- */
const ADHKAR = [
  {id:'sub33', group:'تسبيح بعد الصلاة', text:'سُبْحَانَ الله', target:33},
  {id:'ham33', group:'تسبيح بعد الصلاة', text:'الْحَمْدُ لِلَّه', target:33},
  {id:'akb34', group:'تسبيح بعد الصلاة', text:'اللهُ أَكْبَر', target:34},
  {id:'tahlil10', group:'تسبيح بعد الصلاة', text:'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', target:10},
  {id:'istighfar100', group:'أذكار الصباح والمساء', text:'أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ', target:100},
  {id:'subhan100', group:'أذكار الصباح والمساء', text:'سُبْحَانَ اللهِ وَبِحَمْدِهِ', target:100},
  {id:'hawla100', group:'أذكار الصباح والمساء', text:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ', target:100},
  {id:'salawat10', group:'أذكار الصباح والمساء', text:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّد', target:10}
];
function adhState(){
  let s = {};
  try { s = JSON.parse(localStorage.getItem('ask.adhkar') || '{}') || {}; } catch (e) { s = {}; }
  const today = new Date().toISOString().slice(0, 10);
  if (s.day !== today) s = { day: today, c: {} };
  if (!s.c) s.c = {};
  return s;
}
function adhSave(s){ try { localStorage.setItem('ask.adhkar', JSON.stringify(s)); } catch (e) { } }
function adhCount(id){ return adhState().c[id] || 0; }
function adhTap(id){
  const item = ADHKAR.find(x => x.id === id); if (!item) return;
  const s = adhState();
  const cur = s.c[id] || 0;
  if (cur >= item.target) { adhReset(id); return; }
  s.c[id] = cur + 1; adhSave(s);
  if (navigator.vibrate) { try { navigator.vibrate(s.c[id] === item.target ? [18, 40, 18] : 12); } catch (e) { } }
  adhPaint(id);
  adhPaintTop();
  if (s.c[id] === item.target) toast('تمّ العدد — تقبّل الله');
}
function adhReset(id){
  const s = adhState(); s.c[id] = 0; adhSave(s); adhPaint(id); adhPaintTop();
}
function adhPaint(id){
  const item = ADHKAR.find(x => x.id === id); if (!item) return;
  const n = adhCount(id), card = document.getElementById('adh-' + id);
  if (!card) return;
  card.querySelector('.adh-num').textContent = n + ' / ' + item.target;
  card.querySelector('.adh-bar i').style.width = Math.min(100, n / item.target * 100) + '%';
  card.classList.toggle('done', n >= item.target);
  card.querySelector('.adh-ok').innerHTML = n >= item.target ? ic('check') + ' تمّ العدد' : 'دوس للعدّ';
}
function adhPaintTop(){
  const s = adhState();
  const done = ADHKAR.filter(a => (s.c[a.id] || 0) >= a.target).length;
  const el = document.getElementById('adhTop');
  if (el) el.innerHTML = '<b>خلصت ' + done + ' من ' + ADHKAR.length + '</b><span class="muted">' + (done === ADHKAR.length ? 'تقبّل الله منك' : 'كمّل — الباقي قليل') + '</span>';
}
function viewAdhkar(){
  const s = adhState();
  const done = ADHKAR.filter(a => (s.c[a.id] || 0) >= a.target).length;
  const groups = [];
  ADHKAR.forEach(a => { if (groups.indexOf(a.group) < 0) groups.push(a.group); });
  app.innerHTML = '<h2 class="page">الأذكار والعدّاد</h2>'
    + '<p class="muted">دوس على الذكر كل ما تقوله — العدّاد بيحفظ لوحده، وبيتصفّر مع يوم جديد.</p>'
    + '<div class="card adh-top" id="adhTop"><b>خلصت ' + done + ' من ' + ADHKAR.length + '</b><span class="muted">' + (done === ADHKAR.length ? 'تقبّل الله منك' : 'كمّل — الباقي قليل') + '</span></div>'
    + groups.map(g => '<div class="section-title"><h3>' + esc(g) + '</h3></div>'
        + ADHKAR.filter(a => a.group === g).map(a => {
            const n = s.c[a.id] || 0, pct = Math.min(100, n / a.target * 100), ok = n >= a.target;
            return '<div class="card adh' + (ok ? ' done' : '') + '" id="adh-' + a.id + '" onclick="adhTap(\'' + a.id + '\')">'
              + '<div class="adh-head"><span class="adh-num">' + n + ' / ' + a.target + '</span>'
              + '<button class="adh-reset" onclick="event.stopPropagation();adhReset(\'' + a.id + '\')">تصفير</button></div>'
              + '<p class="adh-text">' + esc(a.text) + '</p>'
              + '<div class="adh-bar"><i style="width:' + pct + '%"></i></div>'
              + '<div class="adh-ok">' + (ok ? ic('check') + ' تمّ العدد' : 'دوس للعدّ') + '</div></div>';
          }).join('')).join('')
    + disclaimer();
}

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
