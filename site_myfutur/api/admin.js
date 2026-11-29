// Page admin : liste des demandes Wave, validation, statistiques, nouveaux codes. Protégée par le mot de passe admin.
const { api, readBody, sameOrigin } = require("./_db.js");
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ error: "method" }); return; }
  if (!sameOrigin(req)) { res.status(403).json({ error: "origin" }); return; }
  const b = readBody(req);
  if (!["list", "approve", "reject", "codes", "stories", "story_ok", "story_no", "owner"].includes(b.action)) { res.status(400).json({ error: "action" }); return; }
  try {
    const r = await api("admin", "admin-panel-0000000", { pass: String(b.pass || "").slice(0, 100), action: b.action, arg: b.arg || {} }, req);
    if (r && r.ok && b.action === "list") {
      const key = process.env.DEEPSEEK_API_KEY || process.env.Deepseek_Api_key || process.env.DEEPSEEK_KEY;
      try {
        const bq = await fetch("https://api.deepseek.com/user/balance", { headers: { Authorization: "Bearer " + key } });
        const bj = bq.ok ? await bq.json() : null;
        const info = bj && bj.balance_infos && bj.balance_infos[0];
        r.ai = bq.ok ? { ok: !!bj.is_available, balance: info ? info.total_balance : null, currency: info ? info.currency : "" } : { ok: false, status: bq.status };
      } catch (e) { r.ai = { ok: false, status: 0 }; }
    }
    res.status(r && r.reason === "forbidden" ? 401 : r && r.reason === "locked" ? 429 : 200).json(r);
  } catch (e) { res.status(503).json({ ok: false, reason: "busy" }); }
};
