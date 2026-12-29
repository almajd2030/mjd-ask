// اسأل واستشير — Supabase Edge Function (نقطة الإجابة المباشرة)
// نسخة المصدر الرسمية. اللي شغّال على Supabase هو نفس الملف ده.
//
// النشر:
//   1) Supabase dashboard > Edge Functions > ask > Code: الصق محتوى الملف ده في index.ts واضغط Deploy updates.
//      (أو: supabase functions deploy ask --project-ref lqsfohecdodmfmahfbjj)
//   2) Secrets المطلوبة على المشروع: GEMINI_API_KEY و ASK_SHARED_TOKEN.
//      قيمة ASK_SHARED_TOKEN لازم تطابق LIVE_TOKEN اللي في app.js.
//
// العقد: POST {"question": "..."} مع هيدر x-ask-token
//   نجاح: {ok:true, answer, model}
//   أخطاء: forbidden 403 / origin_not_allowed 403 / rate_limited 429 / bad_question 400 /
//          bad_json 400 / busy 429 / upstream_error 502 / no_answer 502 / timeout_or_network 504
//
// اسأل واستشير — Edge Function
// POST {"question": "..."}  + header x-ask-token: <ASK_SHARED_TOKEN>
// returns {ok:true, answer, model} | {ok:false, error}

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-ask-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

const MODELS = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3.5-flash-lite"];
const LIMIT = 20; // requests per IP per hour
const WINDOW_MS = 3600_000;

const hits = new Map<string, number[]>();

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const first = fwd.split(",")[0]?.trim();
  return first || req.headers.get("cf-connecting-ip") || "unknown";
}

function allow(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= LIMIT) {
    hits.set(ip, arr);
    return false;
  }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
    }
  }
  return true;
}

const ALLOWED_ORIGINS = [
  "https://almajd2030.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

function prompt(question: string): string {
  return [
    "أنت مساعد عِلمي داخل تطبيق «اسأل واستشير» لفضيلة الشيخ محمود أبو المجد سليم.",
    "أجب بالعربية الفصحى المبسّطة في حدود ١٥٠ كلمة، من غير مقدمات.",
    "قواعد إلزامية:",
    "١) لا تخترع حديثًا ولا آية ولا رقمًا ولا رابطًا. لو مش متأكد من رقم الحديث أو درجته، اذكر نصّه ومعناه من غير رقم وقول: (راجع تخريجه عند أهل العلم).",
    "٢) لو الحكم مختلف فيه بين المذاهب، اذكر الخلاف باختصار واذكر قول الجمهور.",
    "٣) متكتبش أي رابط فتوًى إلا لو انت متأكد منه تمامًا؛ لو مش متأكد سيبه خالص.",
    "٤) لو السؤال مش واضح أو محتاج تفاصيل، اسأل سؤال توضيحي قصير بدل ما تخمّن.",
    "٥) اقفل الإجابة بجملة: (والله أعلم، ولو الأمر مهم اسأل عالمًا موثوقًا).",
    "٦) متتكلمش عن نفسك ولا تقول إنك ذكاء اصطناعي؛ ادخل في الموضوع على طول.",
    "",
    "السؤال: " + question,
  ].join("\n");
}

async function callGemini(
  key: string,
  model: string,
  question: string,
  thinkingOff: boolean,
): Promise<{ status: number; answer?: string; text?: string }> {
  const generationConfig: Record<string, unknown> = {
    temperature: 0.3,
    maxOutputTokens: 2048,
  };
  if (thinkingOff) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt(question) }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(45000),
    },
  );
  if (!r.ok) {
    const text = await r.text();
    return { status: r.status, text: text.slice(0, 300) };
  }
  const data = await r.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const answer = parts
    .map((p: { text?: string }) => p?.text ?? "")
    .join("\n")
    .trim();
  return { status: 200, answer };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "bad_json" }, 405);

  const origin = req.headers.get("origin") ?? "";
  if (origin && !ALLOWED_ORIGINS.some((o) => origin.startsWith(o))) {
    return json({ ok: false, error: "origin_not_allowed" }, 403);
  }

  const expected = Deno.env.get("ASK_SHARED_TOKEN") ?? "";
  const got = req.headers.get("x-ask-token") ?? "";
  if (!expected) return json({ ok: false, error: "server_misconfigured" }, 500);
  if (got !== expected) return json({ ok: false, error: "forbidden" }, 403);

  const ip = clientIp(req);
  if (!allow(ip)) {
    return json({ ok: false, error: "rate_limited", retry_after_seconds: 3600 }, 429);
  }

  let body: { question?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "bad_json" }, 400);
  }
  const question = String(body?.question ?? "").trim();
  if (question.length < 2 || question.length > 400) {
    return json({ ok: false, error: "bad_question" }, 400);
  }

  const key = Deno.env.get("GEMINI_API_KEY") ?? "";
  if (!key) return json({ ok: false, error: "upstream_error" }, 502);

  for (const model of MODELS) {
    for (const thinkingOff of [true, false]) {
      try {
        const res = await callGemini(key, model, question, thinkingOff);
        if (res.status === 404) break; // model not available for this key
        if (res.status === 429) return json({ ok: false, error: "busy" }, 429);
        if (res.status === 400 && thinkingOff) continue; // retry without thinkingConfig
        if (res.status !== 200) break;
        if (!res.answer) break;
        return json({ ok: true, answer: res.answer, model });
      } catch (e) {
        if ((e as Error)?.name === "TimeoutError") {
          return json({ ok: false, error: "timeout_or_network" }, 504);
        }
        break;
      }
    }
  }
  return json({ ok: false, error: "upstream_error" }, 502);
});
