#!/usr/bin/env bash
# إعادة بناء الموقع بعد أي تعديل في المحتوى أو التصميم
set -e
cd "$(dirname "$0")"
npm install --no-audit --no-fund
npm run build
echo "تم — الملفات الجديدة في ../assets/"
