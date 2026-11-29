# J.A.R.V.I.S.

Mod personnel pour Claude Code : un thème bleu nuit, une sphère holographique animée en fond
(3D sur ordinateur, dessin fixe sur téléphone), un bandeau d'état au-dessus du message,
un panneau de bord (état, journal des actions, raccourcis) et une personnalité d'assistant
calme et efficace, en français simple.

Fichiers :
- `hooks/register.tsx` : thème, fond, panneau, bandeau, personnalité.
- `hooks/holo.ts` : la sphère 3D (shader).
- `hooks/make-colors.js` : outil de couleurs fourni par Claude Code.

Pour l'essayer depuis un terminal : `claude --plugin-dir ./jarvis`.
