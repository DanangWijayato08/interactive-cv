#!/usr/bin/env bash
set -euo pipefail

DATA_DIR="${DATA_DIR:-/var/lib/web_porto}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/web_porto}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
ARCHIVE_FILE="${BACKUP_DIR}/web_porto-data-${TIMESTAMP}.tar.gz"

mkdir -p "${BACKUP_DIR}"

if [ ! -d "${DATA_DIR}" ]; then
  echo "ERROR: DATA_DIR tidak ditemukan di ${DATA_DIR}" >&2
  exit 1
fi

echo "==> Mengarsipkan ${DATA_DIR} ke ${ARCHIVE_FILE}..."
tar -czf "${ARCHIVE_FILE}" -C "$(dirname "${DATA_DIR}")" "$(basename "${DATA_DIR}")"

echo "==> Menghapus backup lebih lama dari ${RETENTION_DAYS} hari..."
find "${BACKUP_DIR}" -type f -name "web_porto-data-*.tar.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "==> Backup selesai: ${ARCHIVE_FILE}"
