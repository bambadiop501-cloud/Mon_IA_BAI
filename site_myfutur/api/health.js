// État du crédit DeepSeek, sans montant : "ok", "bas" (bientôt épuisé), "vide" (B.AI à l'arrêt) ou "inconnu".
// Sert à la notification quotidienne de l'administrateur. Seuil : MF_LOW_USD (1 $ par défaut, soit environ 1 500 messages).
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.DEEPSEEK_API_KEY || process.env.Deepseek_Api_key || process.env.DEEPSEEK_KEY;
  if (!key) { res.status(200).json({ status: "inconnu" }); return; }
  try {
    const r = await fetch("https://api.deepseek.com/user/balance", { headers: { Authorization: "Bearer " + key } });
    if (!r.ok) { res.status(200).json({ status: r.status === 401 ? "cle_refusee" : "inconnu" }); return; }
    const j = await r.json();
    const info = (j.balance_infos || [])[0] || {};
    const total = Number(info.total_balance || 0);
    const usd = info.currency === "CNY" ? total / 7.2 : total;
    const seuil = Number(process.env.MF_LOW_USD || 1);
    res.status(200).json({ status: !j.is_available || usd <= 0.05 ? "vide" : usd < seuil ? "bas" : "ok" });
  } catch (e) { res.status(200).json({ status: "inconnu" }); }
};
