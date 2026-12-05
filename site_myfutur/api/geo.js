// Renvoie seulement le code pays (2 lettres) vu par Vercel, pour choisir la langue d'un nouveau visiteur. Rien n'est enregistré.
module.exports=(req,res)=>{res.setHeader("Cache-Control","no-store");const c=String(req.headers["x-vercel-ip-country"]||"").toUpperCase().slice(0,2);res.status(200).json({c:/^[A-Z]{2}$/.test(c)?c:""});};
