#!/usr/bin/env bash
# Cópia de segurança diária da base de dados e das fotos, com rotação.
# Instalar (como root):
#   install -m 750 deploy/copia-seguranca.sh /usr/local/bin/encontra-me-copia
#   echo '30 2 * * * root /usr/local/bin/encontra-me-copia' > /etc/cron.d/encontra-me
# Guardar também uma cópia fora do servidor (outro disco, outra máquina ou armazenamento externo).
set -euo pipefail

BASE="${BASE:-encontra_me}"
APP="${APP:-/srv/encontra-me}"
DESTINO="${DESTINO:-/var/backups/encontra-me}"
DIAS="${DIAS:-14}"
# opções extra para o mariadb-dump, ex.: --defaults-extra-file=/root/.copia.cnf (como root não são precisas)
OPCOES_DUMP="${OPCOES_DUMP:-}"
data="$(date +%F_%H%M)"
base="$DESTINO/base_${data}.sql.gz"
fotos="$DESTINO/fotos_${data}.tar.gz"

umask 077
mkdir -p "$DESTINO"
# grava em ficheiros temporários: uma cópia falhada nunca fica com ar de cópia válida
trap 'rm -f "$base.parcial" "$fotos.parcial"' EXIT

# --single-transaction: cópia coerente sem parar o site
# shellcheck disable=SC2086
mariadb-dump $OPCOES_DUMP --single-transaction --routines --triggers --default-character-set=utf8mb4 "$BASE" \
  | gzip -9 > "$base.parcial"
tar -czf "$fotos.parcial" -C "$APP/assets/uploads" fotos

# confirma que as cópias se leem antes de as aceitar e de apagar as antigas
gzip -t "$base.parcial"
zcat "$base.parcial" | tail -n 1 | grep -q 'Dump completed' || { echo 'Cópia da base incompleta.' >&2; exit 1; }
tar -tzf "$fotos.parcial" > /dev/null
mv "$base.parcial" "$base"
mv "$fotos.parcial" "$fotos"

find "$DESTINO" -type f \( -name 'base_*.sql.gz' -o -name 'fotos_*.tar.gz' \) -mtime +"$DIAS" -delete
echo "Cópia feita: $base e $fotos"
