#!/usr/bin/env bash
# Attend la dernière fabrication de la branche et range ses images dans le dossier donné.
set -e
sleep 8
id=$(gh run list -w maquettes.yml -b pc2 -L 1 --json databaseId -q '.[0].databaseId')
gh run watch "$id" --interval 15 >/dev/null 2>&1 || true
gh run view "$id" --json conclusion,jobs -q '.conclusion, (.jobs[] | .name + " " + .conclusion + " " + .startedAt + " " + .completedAt)'
rm -rf "$1"; mkdir -p "$1"
gh run download "$id" -n photos -D "$1" || true
gh run view "$id" --log 2>/dev/null | grep -E "photos.*(petit|hors écran|déborde|tas trop|rien à)|photos.*[ABC]-(table|accueil)|Error|error:" | cut -f3- | cut -c30- | head -80
