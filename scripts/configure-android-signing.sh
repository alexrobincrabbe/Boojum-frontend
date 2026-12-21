#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PROPS_FILE="$ROOT_DIR/android/keystore.properties"
STORE_FILE="${BOOJUM_UPLOAD_STORE_FILE:-$HOME/keystores/boojum-upload.jks}"
KEY_ALIAS="${BOOJUM_UPLOAD_KEY_ALIAS:-boojum-upload}"

if [ ! -f "$STORE_FILE" ]; then
  echo "Upload keystore not found: $STORE_FILE"
  exit 1
fi

if [ -n "${BOOJUM_UPLOAD_STORE_PASSWORD:-}" ]; then
  STORE_PASSWORD="$BOOJUM_UPLOAD_STORE_PASSWORD"
else
  # Hidden prompt: the password is not echoed and is not stored in shell history.
  read -r -s -p "Upload keystore password: " STORE_PASSWORD
  echo
fi

if [ -z "$STORE_PASSWORD" ]; then
  echo "A keystore password is required."
  exit 1
fi

KEY_PASSWORD="${BOOJUM_UPLOAD_KEY_PASSWORD:-$STORE_PASSWORD}"

umask 077
cat > "$PROPS_FILE" <<EOF
storeFile=$STORE_FILE
storePassword=$STORE_PASSWORD
keyAlias=$KEY_ALIAS
keyPassword=$KEY_PASSWORD
EOF
chmod 600 "$PROPS_FILE" "$STORE_FILE"

export BOOJUM_KEYSTORE_PASSWORD="$STORE_PASSWORD"
if ! keytool -list -keystore "$STORE_FILE" -alias "$KEY_ALIAS" -storepass:env BOOJUM_KEYSTORE_PASSWORD >/dev/null; then
  rm -f "$PROPS_FILE"
  unset BOOJUM_KEYSTORE_PASSWORD STORE_PASSWORD KEY_PASSWORD
  echo "Could not unlock the upload keystore with the supplied password or alias."
  exit 1
fi

unset BOOJUM_KEYSTORE_PASSWORD STORE_PASSWORD KEY_PASSWORD
echo "Wrote Git-ignored signing config to android/keystore.properties"
