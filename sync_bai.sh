#!/bin/bash
# Copie le cerveau de B.AI (source : racine du dépôt) vers le site Vercel (site_myfutur/bai_lib), à lancer avant chaque publication.
cd "$(dirname "$0")" || exit 1
mkdir -p site_myfutur/bai_lib/fonts
cp cerveau.py outils.py budget.py site_myfutur/bai_lib/
cp fonts/*.ttf fonts/LICENCE-DejaVu.txt site_myfutur/bai_lib/fonts/
echo "bai_lib à jour"
