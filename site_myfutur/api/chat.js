// Relais vers DeepSeek : la clé reste sur le serveur. Chaque réponse est comptée selon ses vrais tokens (budget quotidien en coût réel).
const { api, readBody, sameOrigin } = require("./_db.js");
// Prix en micro-dollars par token (tarifs DeepSeek « heures de pointe », hypothèse prudente).
const PRICES = {
  "deepseek-flash": { miss: 0.44, hit: 0.11, out: 1.32 },
  "deepseek-v4-pro": { miss: 1.32, hit: 0.33, out: 3.96 },
};
function costOf(model, u) {
  if (!u) return 0;
  const p = PRICES[model] || PRICES["deepseek-flash"];
  const hit = u.prompt_cache_hit_tokens || 0;
  const miss = u.prompt_cache_miss_tokens != null ? u.prompt_cache_miss_tokens : Math.max(0, (u.prompt_tokens || 0) - hit);
  return Math.ceil(miss * p.miss + hit * p.hit + (u.completion_tokens || 0) * p.out);
}
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  const key = process.env.DEEPSEEK_API_KEY || process.env.Deepseek_Api_key || process.env.DEEPSEEK_KEY;
  if (!key) { res.status(503).json({ error: "no_key" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const body = readBody(req);
  const msgs = Array.isArray(body.messages) ? body.messages : null;
  if (!msgs || !msgs.length || msgs.length > 40) { res.status(400).json({ error: "messages" }); return; }
  // Photos (exercice, cours) : 2 au plus, images JPEG/PNG/WebP déjà réduites par le téléphone.
  let images = 0, bad = false;
  for (const m of msgs) {
    if (Array.isArray(m.content)) {
      for (const p of m.content) {
        if (p && p.type === "image_url") {
          const u = p.image_url && p.image_url.url;
          if (typeof u !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(u) || u.length > 900000) bad = true;
          images++;
        } else if (!p || p.type !== "text") bad = true;
      }
    }
  }
  if (bad || images > 2) { res.status(400).json({ error: "invalid_request" }); return; }
  if (JSON.stringify(msgs).length > (images ? 2000000 : 120000)) { res.status(413).json({ error: "too_large" }); return; }
  const deep = body.deep === true && !images;
  const last = msgs[msgs.length - 1] || {};
  const kind = last.role === "tool" ? "call" : "msg";
  if (deep && kind === "msg") {
    try {
      const dq = await api("deep", body.device, null, req);
      if (!dq || !dq.ok) { res.status(402).json({ error: (dq && dq.reason) || "pro_only" }); return; }
    } catch (e) { res.status(503).json({ error: "busy" }); return; }
  }
  let q;
  try { q = await api("use", body.device, kind, req); }
  catch (e) { res.status(503).json({ error: "busy" }); return; }
  if (!q || !q.ok) {
    const why = (q && q.reason) || "quota";
    res.status(why === "device" ? 400 : 402).json({ error: why === "device" ? "invalid_request" : why, pro: !!(q && q.pro) });
    return;
  }
  // Modèle : Flash (lit aussi les images) ; V4 Pro pour « Réfléchir plus » (abonnés Pro).
  // Maquette 3D sur mesure : description JSON longue, réflexion courte (le coût réel reste compté dans le quota).
  const big = body.task === "model3d" && !images && !deep;
  const payload = { model: deep ? "deepseek-v4-pro" : "deepseek-flash", messages: msgs,
    max_tokens: deep ? 6000 : q.max ? 6000 : big ? 5000 : q.pro ? 3000 : 1800, reasoning_effort: big ? "low" : deep ? "high" : q.pro ? "high" : "low" };
  if (Array.isArray(body.tools) && body.tools.length) payload.tools = body.tools.slice(0, 20);
  const stream = body.stream === true;
  if (stream) { payload.stream = true; payload.stream_options = { include_usage: true }; }
  try {
    const r = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify(payload),
    });
    if (r.status === 401 || r.status === 402 || r.status === 403) {
      console.error("DeepSeek refuse l'appel : " + r.status + (r.status === 402 ? " (crédit épuisé, recharger le compte DeepSeek)" : " (clé refusée)"));
      res.status(503).json({ error: "maintenance" }); return;
    }
    if (!r.ok) { console.error("DeepSeek erreur " + r.status); res.status(r.status === 429 ? 429 : r.status === 400 ? 400 : 502).json({ error: "upstream_" + r.status }); return; }
    if (stream) {
      // Le texte arrive morceau par morceau, comme sur ChatGPT : on relaie le flux tel quel.
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
      // (le solde à jour est envoyé à la fin, une fois le coût réel compté)
      const reader = r.body.getReader(); const dec = new TextDecoder(); let tail = "", usage = null;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        res.write(Buffer.from(value));
        tail += dec.decode(value, { stream: true });
        const lines = tail.split("\n"); tail = lines.pop();
        for (const l of lines) if (l.indexOf('"usage"') >= 0 && l.startsWith("data:")) { try { const j = JSON.parse(l.slice(5)); if (j.usage) usage = j.usage; } catch (e) {} }
      }
      if (tail.indexOf('"usage"') >= 0) { try { const j = JSON.parse(tail.replace(/^data:/, "")); if (j.usage) usage = j.usage; } catch (e) {} }
      // Le coût réel de cette réponse est compté maintenant, d'après les tokens.
      try {
        const c = await api("charge", body.device, String(costOf(payload.model, usage)), req);
        if (c && c.ok) res.write("data: " + JSON.stringify({ mf_quota: { pro: !!c.pro, left: c.left, pct_left: c.pct_left } }) + "\n\n");
      } catch (e) {}
      res.end();
      return;
    }
    const d = await r.json();
    let quota = { pro: !!q.pro, left: q.left };
    try { const c = await api("charge", body.device, String(costOf(payload.model, d.usage)), req); if (c && c.ok) quota = { pro: !!c.pro, left: c.left, pct_left: c.pct_left }; } catch (e) {}
    res.status(200).json({ message: (d.choices && d.choices[0] && d.choices[0].message) || {}, quota });
  } catch (e) { res.status(502).json({ error: "network" }); }
};
