#!/bin/bash
# ============================================================
#  MHO Music Academy - pregatire deploy Netlify (drag & drop)
# ============================================================
# Ce face: copiaza TOATE fisierele curente ale site-ului din folderul
# principal in folderul "netlify-drop/", curat si actualizat.
#
# Cum se foloseste:
#   1. Ruleaza in Terminal:   bash sync-deploy.sh
#   2. Intra pe netlify.com si trage folderul "netlify-drop/" in zona de deploy.
#
# Asa te asiguri ca deploy-ul contine mereu ultimele schimbari
# (nu o copie veche).
# ============================================================

set -e
cd "$(dirname "$0")"

echo "Pregatesc folderul de deploy..."
rm -rf netlify-drop
mkdir netlify-drop

rsync -a \
  --exclude='.git' \
  --exclude='.github' \
  --exclude='node_modules' \
  --exclude='.claude' \
  --exclude='.firebase' \
  --exclude='.netlify' \
  --exclude='src' \
  --exclude='dataconnect' \
  --exclude='dist' \
  --exclude='MHO-Academy' \
  --exclude='netlify-drop' \
  --exclude='MHO_DEPLOY_*' \
  --exclude='*.zip' \
  --exclude='*.md' \
  --exclude='package.json' \
  --exclude='package-lock.json' \
  --exclude='firebase.json' \
  --exclude='firestore.rules' \
  --exclude='firestore.indexes.json' \
  --exclude='cors.json' \
  --exclude='storage.rules' \
  --exclude='.firebaserc' \
  --exclude='.gitignore' \
  --exclude='.DS_Store' \
  --exclude='*.map' \
  --exclude='script.js' \
  --exclude='Music Registration Script*' \
  --exclude='admin-orni-inscrieri-temp.html' \
  --exclude='sync-deploy.sh' \
  ./ netlify-drop/

# IMPORTANT: folderul care se trage pe Netlify trebuie sa aiba publish = "."
# (altfel Netlify cauta un subfolder si nu publica nimic). Fortam aici.
if [ -f netlify-drop/netlify.toml ]; then
  sed -i '' 's/publish = "netlify-drop"/publish = "."/' netlify-drop/netlify.toml 2>/dev/null || true
fi

date "+Deploy sincronizat: %Y-%m-%d %H:%M:%S" > netlify-drop/DEPLOY_VERSION.txt

# Cream si un singur fisier ZIP (mai usor de tras corect pe Netlify decat un folder).
rm -f SITE-DEPLOY.zip
( cd netlify-drop && zip -r -q -X ../SITE-DEPLOY.zip . -x '.DS_Store' -x '*/.DS_Store' )

FILE_COUNT=$(find netlify-drop -type f | wc -l | tr -d ' ')
echo "Gata! $FILE_COUNT fisiere pregatite."
echo ""
echo "DEPLOY - alege UNA din variante:"
echo "  A) Trage fisierul  SITE-DEPLOY.zip  pe netlify.com (cel mai sigur)"
echo "  B) Trage folderul  netlify-drop/    pe netlify.com"
