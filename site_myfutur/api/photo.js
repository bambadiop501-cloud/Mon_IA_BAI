// Vraie photo pour les PDF de B.AI : cherche une image sous licence libre sur Wikimedia Commons,
// la renvoie en data URL (pour l'insérer dans le PDF) avec le crédit à afficher (auteur, licence).
const { sameOrigin } = require("./_db.js");
const UA = "MyFutur/1.0 (https://myfutur.vercel.app; education app)";
const OK_LIC = /^(cc0|cc[ -]by(-sa)?[ -]?[\d.]*|public domain|domaine public|pd)/i;
const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
async function search(q) {
  const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=10" +
    "&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=900";
  const r = await fetch(u, { headers: { "User-Agent": UA } });
  if (!r.ok) return [];
  const j = await r.json();
  const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return pages.map((p) => ({ title: p.title, ii: (p.imageinfo || [])[0] })).filter((x) => x.ii);
}
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const q = String((b && b.q) || "").replace(/[^\p{L}\p{N} '\-]/gu, " ").trim().slice(0, 80);
  if (q.length < 3) { res.status(400).json({ ok: false, reason: "query" }); return; }
  try {
    for (const c of await search(q)) {
      const ii = c.ii, m = ii.extmetadata || {};
      if (!/image\/(jpeg|png)/.test(ii.mime || "")) continue;
      const lic = strip(m.LicenseShortName && m.LicenseShortName.value);
      if (!OK_LIC.test(lic)) continue;
      if ((ii.width || 0) < 300) continue;
      const src = ii.thumburl || ii.url;
      const r = await fetch(src, { headers: { "User-Agent": UA } });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 1500000) continue;
      const mime = /png/.test(ii.mime) ? "image/png" : "image/jpeg";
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
