// Vraie photo pour les PDF de B.AI : cherche une image sous licence libre sur Wikimedia Commons,
// la renvoie en data URL (pour l'insérer dans le PDF) avec le crédit à afficher (auteur, licence).
const { sameOrigin } = require("./_db.js");
const UA = "MyFutur/1.0 (https://myfutur.vercel.app; education app)";
const OK_LIC = /^(cc0|cc[ -]by(-sa)?[ -]?[\d.]*|public domain|domaine public|pd)/i;
const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
async function search(q) {
  const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=15" +
    "&gsrsearch=" + encodeURIComponent(q) + "&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=900";
  const r = await fetch(u, { headers: { "User-Agent": UA } });
  if (!r.ok) return [];
  const j = await r.json();
  return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((p) => ({ title: p.title, idx: p.index || 0, ii: (p.imageinfo || [])[0] })).filter((x) => x.ii);
}
// Légendes en français d'abord, puis en anglais ou sans texte ; on écarte les schémas légendés dans d'autres langues.
const FR = /[\s_\-(]fr[\s_\-.)]|fran[cç]ais|french/i;
const EN = /[\s_\-(]en[\s_\-.)]|english/i;
const OTHER = /[\s_\-(](az|ar|de|es|it|pt|ru|tr|pl|nl|zh|ja|ko|uk|fa|he|hu|cs|sv|ro|ca|eu|gl|vi|id|th|bg|sr|hr|el|fi|da|no|ta|hi|bn|ur|ms|sk|sl|lt|lv|et|ka|hy|kk|uz|mk|sq|be|mn)[\s_\-.)]/i;
// la langue des légendes ne compte que pour les schémas ; pour une photo (ville, monument), la pertinence d'abord
const SCHEMA = /diagram|schema|sch[ée]ma|anatomy|anatomie|cycle|structure|map|carte|chart|organ|system|cell|cellule/i;
function score(c, q) { let s = -c.idx * 0.3; if (OTHER.test(c.title)) s -= 5; if (SCHEMA.test(q)) { if (FR.test(c.title)) s += 4; else if (EN.test(c.title)) s += 1; } return s; }
const CHOC = /autops|cadaver|cadavre|corpse|dissect|dissection|surgery|chirurg|wound|blessure|gore|blood|sang|dead|mort|nude|naked|nu\b|sex/i;
const norm = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[_\-().,]/g, " ");
const STOP = new Set(["the", "and", "of", "de", "la", "le", "les", "des", "du", "photo", "image", "picture", "diagram", "schema", "city"]);
// le titre du fichier doit contenir assez de mots de la recherche (sinon Commons renvoie des fichiers sans rapport)
function relevant(title, q) {
  const w = norm(q).split(/\s+/).filter((x) => x.length >= 3 && !STOP.has(x)), t = norm(title);
  if (!w.length) return true;
  const hit = w.filter((x) => t.includes(x.length > 5 ? x.slice(0, x.length - 1) : x)).length;
  return hit >= Math.max(1, Math.ceil(w.length / 2));
}
async function candidates(q) {
  const words = q.split(/\s+/), tries = [q];
  if (words.length > 3) tries.push(words.slice(0, 3).join(" "));
  if (words.length > 2) tries.push(words.slice(0, 2).join(" "));
  for (const t of tries) {
    const seen = {}, all = [];
    for (const qq of SCHEMA.test(t) ? [t + " fr", t] : [t]) for (const c of await search(qq)) if (!seen[c.title] && relevant(c.title, t)) { seen[c.title] = 1; all.push(c); }
    if (all.length) return all.sort((a, b) => score(b, t) - score(a, t));
  }
  return [];
}
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const q = String((b && b.q) || "").replace(/[^\p{L}\p{N} '\-]/gu, " ").trim().slice(0, 80);
  if (q.length < 3) { res.status(400).json({ ok: false, reason: "query" }); return; }
  try {
    for (const c of await candidates(q)) {
      const ii = c.ii, m = ii.extmetadata || {};
      if (!/image\/(jpeg|png|svg\+xml)/.test(ii.mime || "")) continue;
      const lic = strip(m.LicenseShortName && m.LicenseShortName.value);
      if (!OK_LIC.test(lic)) continue;
      if ((ii.width || 0) < 300) continue;
      if (CHOC.test(c.title + " " + strip(m.ImageDescription && m.ImageDescription.value).slice(0, 300))) continue;   // images choquantes : jamais dans une fiche d'élève
      const src = ii.thumburl || ii.url;
      if (/svg/.test(ii.mime) && !ii.thumburl) continue;
      const r = await fetch(src, { headers: { "User-Agent": UA } });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 1500000) continue;
      const mime = /jpeg/.test(ii.mime) ? "image/jpeg" : "image/png";   // un SVG arrive en vignette PNG
      const author = strip(m.Artist && m.Artist.value).slice(0, 60) || "auteur inconnu";
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.status(200).json({ ok: true, data: "data:" + mime + ";base64," + buf.toString("base64"),
        w: ii.thumbwidth || ii.width, h: ii.thumbheight || ii.height, credit: author + " · " + lic + " · Wikimedia Commons",
        page: ii.descriptionurl || "" });
      return;
    }
    res.status(200).json({ ok: false, reason: "none" });
  } catch (e) { res.status(200).json({ ok: false, reason: "error" }); }
};
