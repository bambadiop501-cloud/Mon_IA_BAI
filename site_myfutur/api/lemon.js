// Webhook Lemon Squeezy : chaque achat par carte confirmé (produit « 1 mois », paiement unique) active 30 jours de Pro, sans intervention.
// Variable Vercel requise : LEMON_WEBHOOK_SECRET (le « signing secret » du webhook dans Lemon Squeezy).
const crypto = require("crypto");
const { api } = require("./_db.js");
async function raw(req) {
  if (typeof req.body === "string") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
  return Buffer.concat(chunks).toString("utf8");
}
module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).end(); return; }
  const secret = process.env.LEMON_WEBHOOK_SECRET;
  if (!secret) { res.status(503).json({ error: "not_configured" }); return; }
  const body = await raw(req);
  const sig = String(req.headers["x-signature"] || "");
  const want = crypto.createHmac("sha256", secret).update(body).digest("hex");
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) { res.status(401).json({ error: "signature" }); return; }
  let ev; try { ev = JSON.parse(body); } catch (e) { res.status(400).end(); return; }
  const name = ev.meta && ev.meta.event_name;
  if (name !== "order_created") { res.status(200).json({ ignored: name }); return; }
  const attrs = (ev.data && ev.data.attributes) || {};
  if (attrs.status && attrs.status !== "paid") { res.status(200).json({ ignored: "unpaid" }); return; }
  const device = ev.meta.custom_data && ev.meta.custom_data.device;
  if (!device) { res.status(200).json({ ignored: "no_device" }); return; }
  try {
    const r = await api("grant", device, { provider: "lemon", ref: name + ":" + (ev.data && ev.data.id), days: 30, amount: String(attrs.total_formatted || attrs.total || "") }, req);
    res.status(200).json(r);
  } catch (e) { res.status(500).json({ error: "db" }); }
};
