// Accès à la base Supabase (quotas, Pro, parrainage). La clé MF_SERVER_KEY reste sur le serveur.
const crypto = require("crypto");
const SB_URL = "https://busxfzhkgtooexcwmezd.supabase.co/rest/v1/rpc/mf_api";
const SB_KEY = "sb_publishable_IPb18Hu8_KAjs9Ye0k8nMQ_iD5B5vU9"; // clé publique, sans droits propres
function ipHash(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  return crypto.createHash("sha256").update(ip + "|" + (process.env.MF_SERVER_KEY || "")).digest("hex").slice(0, 32);
}
async function api(action, device, arg, req) {
  const key = process.env.MF_SERVER_KEY;
  if (!key) return { ok: true, reason: "no_db" };
  const r = await fetch(SB_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
    body: JSON.stringify({ p_key: key, p_action: action, p_device: String(device || ""), p_arg: arg == null ? null : (typeof arg === "object" ? JSON.stringify(arg) : String(arg)), p_ip: ipHash(req) }),
  });
  if (!r.ok) throw new Error("db_" + r.status);
  return r.json();
}
function readBody(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = null; } }
  return b || {};
}
function sameOrigin(req) {
  const host = req.headers.host || "";
  const origin = req.headers.origin || req.headers.referer || "";
  return !origin || origin.includes(host);
}
module.exports = { api, readBody, sameOrigin };
