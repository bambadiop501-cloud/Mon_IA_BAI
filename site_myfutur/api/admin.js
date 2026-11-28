// Page admin : liste des demandes Wave, validation, statistiques, nouveaux codes. Protégée par le mot de passe admin.
const { api, readBody, sameOrigin } = require("./_db.js");
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const b = readBody(req);
  if (!["list", "approve", "reject", "codes"].includes(b.action)) { res.status(400).json({ error: "action" }); return; }
  try {
    const r = await api("admin", "admin-panel-0000000", { pass: String(b.pass || "").slice(0, 100), action: b.action, arg: b.arg || {} }, req);
    res.status(r && r.reason === "forbidden" ? 401 : 200).json(r);
  } catch (e) { res.status(503).json({ ok: false, reason: "busy" }); }
};
