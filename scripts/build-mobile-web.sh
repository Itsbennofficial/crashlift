#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_DIR="${ROOT_DIR}/mobile-web"

rm -rf "${WEB_DIR}"
mkdir -p "${WEB_DIR}"

cp "${ROOT_DIR}/index.html" "${WEB_DIR}/"
cp "${ROOT_DIR}/styles.css" "${WEB_DIR}/"
cp "${ROOT_DIR}/script.js" "${WEB_DIR}/"
cp "${ROOT_DIR}/manifest.webmanifest" "${WEB_DIR}/"
cp "${ROOT_DIR}/service-worker.js" "${WEB_DIR}/"

cp -R "${ROOT_DIR}/assets" "${WEB_DIR}/assets"
cp -R "${ROOT_DIR}/vendor" "${WEB_DIR}/vendor"

echo "Prepared mobile web bundle at ${WEB_DIR}"
