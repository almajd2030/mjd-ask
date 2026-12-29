# -*- coding: utf-8 -*-
import json, sys, re, html
sys.path.insert(0, '/downloads/mjd-ask')
from bank_new import NEW

QA = json.load(open('/downloads/mjd-ask/qa.json', encoding='utf-8'))
QURAN = json.load(open('/downloads/mjd-ask/quran.json', encoding='utf-8'))
DOR = json.load(open('/tmp/dorar_results.json', encoding='utf-8'))
FATWA = json.load(open('/tmp/fatwa.json', encoding='utf-8'))

DROP_HADITH = {'salah-qasr', 'dua-istighfar'}  # مفيش تخريج ثابت مناسب
# رقم نتيجة الدرر لكل سؤال (ترتيب الاستعلامات مش ترتيب الملف)
HADITH_IDX = {
 'salah-jamaa':1,'salah-qasr':2,'salah-tark':3,'salah-layl':4,'sawm-safar':5,
 'sawm-hayd':6,'sawm-qada':7,'zakah-nisab':8,'zakah-fitr':9,'usra-uquq':10,
 'usra-sila':11,'usra-nikah':12,'usra-talaq':13,'muamalat-gharar':14,
 'muamalat-dayn':15,'muamalat-shurut':16,'akhlaq-ghiba':17,'akhlaq-kibr':18,
 'akhlaq-sidq':19,'akhlaq-khuluq':20,'dua-istighfar':21,'dua-tawba':22,'dua-ijaba':23,
}

def clean(s):
    s = re.sub(r'<[^>]+>', '', s or '')
    s = html.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()

def ayah(s, a):
    surah = QURAN[s-1]
    for x in surah['ayahs']:
        if x['i'] == a:
            return {'ref': f"{s} : {a}", 'surah_name': surah['name'], 'text': x['t'].lstrip('\ufeff')}
    raise SystemExit(f"ayah missing {s}:{a}")

def hadith(i):
    v = DOR.get(str(i)) or {}
    p = v.get('pick')
    if not p:
        return None
    grade = clean(p['grade'])
    grade = grade.replace('أخرجه في صحيحه', 'صحيح')
    grade = re.sub(r'سكت عنه.*', 'صالح (سكت عنه أبو داود)', grade)
    return {
        'matn': clean(p['matn']),
        'source': clean(p['book']),
        'number': clean(p['num']),
        'grade': grade,
        'rawi': clean(p['rawi']),
        'display': f"{clean(p['book'])} — رقم {clean(p['num'])} — {grade}",
    }

SKIP = {'akhlaq-ghiba', 'usra-sila', 'dua-tawba'}  # مكررة على أسئلة موجودة أصلاً
new = []
for idx, e in enumerate(NEW, start=1):
    if e['id'] in SKIP:
        continue
    rec = {'id': e['id'], 'section': e['section'], 'q': e['q'], 'short': e['short']}
    rec['quran'] = [ayah(s, a) for s, a in e.get('quran', [])]
    hd = []
    if e.get('hadith') and e['id'] not in DROP_HADITH:
        h = hadith(HADITH_IDX.get(e['id'], 0))
        if h:
            hd.append(h)
    rec['hadith'] = hd
    rec['madhhab'] = e['madhhab']
    rec['detail'] = e['detail']
    rec['fatwa'] = {'org': 'دار الإفتاء المصرية', 'title': e['fatwa_title'], 'url': FATWA.get(e['id'], '')}
    rec['tags'] = e['tags']
    new.append(rec)

have = {q['id'] for q in QA['qa']}
added = [r for r in new if r['id'] not in have]
QA['qa'].extend(added)
QA['updated'] = '2026-12-29'
json.dump(QA, open('/downloads/mjd-ask/qa.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

from collections import Counter
print('added', len(added), 'total', len(QA['qa']))
print(Counter(q['section'] for q in QA['qa']))
missing = [r['id'] for r in added if not r['fatwa']['url']]
print('missing fatwa url:', missing)
print('no hadith:', [r['id'] for r in added if not r['hadith']])
