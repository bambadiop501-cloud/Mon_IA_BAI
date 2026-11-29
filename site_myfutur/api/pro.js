// Statut Pro, codes, parrainage, compte élève (numéro + code secret), demande de validation Wave.
const { api, readBody, sameOrigin } = require("./_db.js");
const ACTIONS = ["status", "redeem", "referral", "signup", "login", "logout", "payreq", "sync_get", "sync_put", "story_add", "story_list"];
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const b = readBody(req);
  const action = ACTIONS.includes(b.action) ? b.action : null;
  if (!action) { res.status(400).json({ error: "action" }); return; }
  const s = v => (v == null ? "" : String(v)).slice(0, 80);
  const arg = {
    redeem: s(b.code), referral: s(b.ref),
    signup: { phone: s(b.phone), pin: s(b.pin), name: s(b.name) },
    login: { phone: s(b.phone), pin: s(b.pin) },
    payreq: { phone: s(b.phone), ref: s(b.ref), plan: b.plan === "max" ? "max" : "pro" },
    story_add: { name: s(b.name).slice(0, 30), country: s(b.country), level: s(b.level), story: String(b.story || "").slice(0, 700) },
    sync_put: { updated_at: Number(b.updated_at) || 0, data: b.data && typeof b.data === "object" ? b.data : null },
  }[action] ?? null;
  try { res.status(200).json(await api(action, b.device, arg, req)); }
  catch (e) { res.status(503).json({ ok: false, reason: "busy" }); }
};
