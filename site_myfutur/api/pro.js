// Statut Pro, activation d'un code, parrainage.
const { api, readBody, sameOrigin } = require("./_db.js");
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const b = readBody(req);
  const action = ["status", "redeem", "referral"].includes(b.action) ? b.action : null;
  if (!action) { res.status(400).json({ error: "action" }); return; }
  try {
    const r = await api(action, b.device, action === "redeem" ? b.code : action === "referral" ? b.ref : null, req);
    res.status(200).json(r);
  } catch (e) { res.status(503).json({ ok: false, reason: "busy" }); }
};
