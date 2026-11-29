import pathlib
SP=pathlib.Path(__file__).parent
src=(SP/"My_Futur.html").read_text()
reps=[("ton compte Claude","ton compte"),("your Claude account","your account"),
("traités par Claude, une IA d'Anthropic,","traités par B.AI (modèle DeepSeek),"),
("processed by Claude, an AI by Anthropic,","processed by B.AI (DeepSeek model),"),
("Réponses écrites par Claude, une IA.","Réponses écrites par B.AI, une IA."),
("Answers are written by Claude, an AI.","Answers are written by B.AI, an AI."),
('<meta name="claude:viewport-fit-sides" content="cover">\n','')]
reps+=[('<button class="tbtn" data-act="theme"','<button class="tbtn mfpro" type="button" onclick="MFPro.open()" aria-label="B.AI Pro">PRO</button><button class="tbtn" data-act="theme"'),
('    sampling_disabled:L(','    quota:L("Tu as utilisé ton crédit gratuit du jour. Passe à B.AI Pro (bouton PRO en haut) ou reviens demain.","You\'ve used today\'s free credit. Go Pro (PRO button at the top) or come back tomorrow."),\n    pro_limit:L("Tu as atteint la limite Pro du jour. Elle revient demain.","You\'ve reached today\'s Pro limit. It resets tomorrow."),\n    busy:L("B.AI est très demandé en ce moment. Réessaie dans quelques minutes.","B.AI is very busy right now. Try again in a few minutes."),\n    sampling_disabled:L(')]
for a,b in reps:
    assert a in src,a; src=src.replace(a,b)
import patch_bai3
src=patch_bai3.apply(src)
shim=(SP/"shim.js").read_text()
html=('<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
 '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
 '<meta name="description" content="My Futur : orientation, révisions, écoles et budget pour les lycéens et les étudiants.">\n'
 '<meta property="og:type" content="website">\n<meta property="og:url" content="https://myfutur.vercel.app/">\n<meta property="og:title" content="My Futur : ton orientation, tes révisions, ton budget">\n<meta property="og:description" content="Gratuit pour les lycéens et les étudiants : test d\'orientation, écoles près de chez toi, fiches et quiz, budget, et B.AI ton assistant.">\n<meta property="og:image" content="https://myfutur.vercel.app/og.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n'+'<script defer src="/_vercel/insights/script.js"></script>\n'+'<link rel="manifest" href="/manifest.webmanifest">\n<meta name="theme-color" content="#012F49">\n<link rel="icon" href="/icon-192.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="My Futur">\n'+'<script>'+(SP/"bai_plus.js").read_text()+'</script>\n<script>'+(SP/"pro_ui.js").read_text()+'</script>\n<script>'+shim+'</script>\n</head>\n<body>\n'+src+'\n</body>\n</html>\n')
(SP/"vercel_myfutur"/"index.html").write_text(html)
print("ok",len(html))
