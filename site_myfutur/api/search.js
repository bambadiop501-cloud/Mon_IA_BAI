// Recherche avec sources (comme Perplexity ou la recherche de ChatGPT) : Wikipédia, gratuit et sans clé.
const { api, readBody, sameOrigin } = require("./_db.js");
const UA = { "User-Agent": "MyFuturBot/1.0 (https://myfutur.vercel.app)" };
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const b = readBody(req);
  const q = String(b.q || "").trim().slice(0, 200);
  const lang = b.lang === "en" ? "en" : "fr";
  if (!q) { res.status(400).json({ error: "query" }); return; }
  try {
    const u = await api("use", b.device, "call", req);
    if (!u || !u.ok) { res.status(402).json({ error: (u && u.reason) || "quota" }); return; }
  } catch (e) { res.status(503).json({ error: "busy" }); return; }
  try {
    const base = `https://${lang}.wikipedia.org/w/api.php`;
    const s = await fetch(`${base}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json&utf8=1`, { headers: UA });
    const sj = await s.json();
    const titles = ((sj.query && sj.query.search) || []).map(x => x.title);
    if (!titles.length) { res.status(200).json({ results: [] }); return; }
    const e = await fetch(`${base}?action=query&prop=extracts&exintro=1&explaintext=1&exchars=1100&redirects=1&titles=${encodeURIComponent(titles.join("|"))}&format=json&utf8=1`, { headers: UA });
    const ej = await e.json();
    const pages = Object.values((ej.query && ej.query.pages) || {});
    const results = titles.map(t => {
      const p = pages.find(x => x.title === t) || {};
      return { title: t, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, "_"))}`, extract: String(p.extract || "").slice(0, 1100) };
    }).filter(x => x.extract);
    res.status(200).json({ results });
  } catch (err) { res.status(502).json({ error: "search_failed" }); }
};
