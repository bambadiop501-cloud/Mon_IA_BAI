// Recherche avec sources (comme Perplexity ou la recherche de ChatGPT).
// 1) Tavily (vrai moteur web, actualités) si la variable TAVILY_API_KEY existe dans Vercel ;
// 2) Wikipédia sinon, ou si Tavily ne répond pas (quota mensuel atteint, panne).
const { api, readBody, sameOrigin } = require("./_db.js");
const UA = { "User-Agent": "MyFuturBot/1.0 (https://myfutur.vercel.app)" };

async function tavily(q, lang, news) {
  const key = process.env.TAVILY_API_KEY;
  if (!key) return null;
  const r = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ query: q, max_results: 5, search_depth: "basic", topic: news ? "news" : "general",
      ...(news ? { days: 30 } : {}), include_answer: false }),
  });
  if (!r.ok) return null;
  const j = await r.json();
  const all = (j.results || []).filter(x => typeof x.score !== "number" || x.score >= 0.35);
  const out = all.slice(0, 3).map(x => ({ title: String(x.title || "").slice(0, 140), url: String(x.url || ""), extract: String(x.content || "").slice(0, 1100) }))
    .filter(x => /^https:\/\//.test(x.url) && x.extract);
  return out.length ? out : null;
}

async function wikipedia(q, lang) {
  const base = `https://${lang}.wikipedia.org/w/api.php`;
  const s = await fetch(`${base}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json&utf8=1`, { headers: UA });
  const sj = await s.json();
  const titles = ((sj.query && sj.query.search) || []).map(x => x.title);
  if (!titles.length) return [];
  const e = await fetch(`${base}?action=query&prop=extracts&exintro=1&explaintext=1&exchars=1100&redirects=1&titles=${encodeURIComponent(titles.join("|"))}&format=json&utf8=1`, { headers: UA });
  const ej = await e.json();
  const pages = Object.values((ej.query && ej.query.pages) || {});
  return titles.map(t => {
    const p = pages.find(x => x.title === t) || {};
    return { title: t, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, "_"))}`, extract: String(p.extract || "").slice(0, 1100) };
  }).filter(x => x.extract);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const b = readBody(req);
  const q = String(b.q || "").trim().slice(0, 200);
  const lang = b.lang === "en" ? "en" : "fr";
  const news = b.news === true;
  if (!q) { res.status(400).json({ error: "query" }); return; }
  try {
    const u = await api("use", b.device, "call", req);
    if (!u || !u.ok) { res.status(402).json({ error: (u && u.reason) || "quota" }); return; }
  } catch (e) { res.status(503).json({ error: "busy" }); return; }
  try {
    let results = null, engine = "web";
    try { results = await tavily(q, lang, news); } catch (e) { results = null; }
    if (!results) { engine = "wikipedia"; results = await wikipedia(q, lang); }
    res.status(200).json({ engine, results });
  } catch (err) { res.status(502).json({ error: "search_failed" }); }
};
