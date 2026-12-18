// Four Bins vision proxy.
// A Cloudflare Worker that takes one photo from the app, asks Gemini what the
// object is, and answers with a bin, a reason and the rule it breaks or follows.
// The API key lives here as a Worker secret. It never reaches the page or the repo.

const STREAMS = `
Chennai's four mandatory streams (Greater Chennai Corporation, Solid Waste Management Rules 2026):
- wet (green bin): food and biodegradable waste
- dry (blue bin): paper, plastic, metal, glass and other recyclables, including non-recyclable dry waste
- sanitary (red bin): diapers, sanitary napkins and similar, wrapped separately
- hazardous (black bin): batteries, bulbs, e-waste, expired medicines, paints, pesticides, chemicals, cosmetics
`;

const ALLOWED_ORIGINS = [
  "https://tinkudas-rgb.github.io",
  "http://localhost:8000",
  "http://localhost:8765",
  "http://localhost:8766"
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "access-control-allow-origin": allow,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "origin"
  };
}

function reply(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return reply({ ok: true, model: env.MODEL || "gemini-2.5-flash" }, 200, origin);
    }

    if (request.method !== "POST") {
      return reply({ ok: false, error: "method_not_allowed" }, 405, origin);
    }

    let payload;
    try {
      payload = await request.json();
    } catch (err) {
      return reply({ ok: false, error: "bad_json" }, 400, origin);
    }

    const image = payload && payload.image;
    if (!image || typeof image !== "string") {
      return reply({ ok: false, error: "no_image" }, 400, origin);
    }

    // Keep the request small: the page already downscales, this is a backstop.
    const base64 = image.replace(/^data:image\/[a-z]+;base64,/, "");
    if (base64.length > 4_000_000) {
      return reply({ ok: false, error: "image_too_large" }, 413, origin);
    }

    const catalogue = Array.isArray(payload.items) ? payload.items.slice(0, 200) : [];

    const prompt = [
      "You are sorting one item of household waste for a household in Chennai, India.",
      STREAMS,
      "The household has a list of items already sorted. Use it to keep your answer consistent:",
      catalogue.map((it) => `- ${it.n}: ${it.b}`).join("\n"),
      "Answer in two layers.",
      "Layer one, the tested set: a plastic water bottle, glass bottle, metal can, newspaper, cardboard box, milk packet, tetra pack, banana peel, egg shells, tea leaves, coconut shell, AA battery, CFL bulb, tube light, old mobile phone, charger, diaper, paint can, aerosol can. For these, identify them plainly and be near certain.",
      "Layer two, everything else: reason from the four stream definitions above, not from general knowledge about waste, and return the bin with an honest confidence. If the photo is unclear, or the object could reasonably be more than one thing, set confidence to \"low\" and bin to \"unknown\" rather than guessing. A question is better than a wrong answer.",
      "Look at the photo and answer about the single most prominent waste item in it.",
      "Rules:",
      "1. If you cannot identify the item with reasonable confidence, set bin to \"unknown\" and say what you would need.",
      "2. If the photo shows more than one distinct item, sort the most prominent one and name it precisely.",
      "3. reason: one short sentence a person can act on, in plain English, no jargon.",
      "4. rule: which stream category the item falls under and why, in one sentence.",
      "5. prep: what to do before it goes in the bin (rinse, flatten, wrap, keep dry, keep separate). Empty string if nothing.",
      "6. next: what happens to it after collection (composted, sorted for recycling, landfill, special collection point).",
      "7. matched_item: the name from the household list that matches, or empty string."
    ].join("\n");

    const body = {
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inline_data: { mime_type: payload.mime || "image/jpeg", data: base64 } }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 800,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            item: { type: "string" },
            bin: { type: "string", enum: ["wet", "dry", "sanitary", "hazardous", "unknown"] },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
            reason: { type: "string" },
            rule: { type: "string" },
            prep: { type: "string" },
            next: { type: "string" },
            matched_item: { type: "string" }
          },
          required: ["item", "bin", "confidence", "reason", "rule", "prep", "next", "matched_item"]
        }
      }
    };

    const model = env.MODEL || "gemini-2.5-flash";
    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + env.GEMINI_API_KEY;

    let upstream;
    try {
      upstream = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
    } catch (err) {
      return reply({ ok: false, error: "upstream_unreachable" }, 502, origin);
    }

    if (upstream.status === 429) {
      return reply({ ok: false, error: "quota" }, 429, origin);
    }
    if (!upstream.ok) {
      const detail = await upstream.text();
      return reply({ ok: false, error: "upstream_error", status: upstream.status, detail: detail.slice(0, 300) }, 502, origin);
    }

    const data = await upstream.json();
    const text =
      data && data.candidates && data.candidates[0] && data.candidates[0].content
        ? data.candidates[0].content.parts.map((p) => p.text || "").join("")
        : "";

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return reply({ ok: false, error: "unparsable", raw: text.slice(0, 300) }, 502, origin);
    }

    return reply({ ok: true, result: parsed }, 200, origin);
  }
};
