#!/bin/sh
# Makes the Play upload key and tells Gradle where it is. The owner runs this
# once, in their own terminal. Nothing it writes is in the repo:
#   ~/.keys/patro-upload.jks       the key
#   ~/.gradle/gradle.properties    its place and password (mode 600)
# Back up both, somewhere other than this computer. With Play App Signing a
# lost upload key can be reset by Google, but it takes days.
set -eu
key="$HOME/.keys/patro-upload.jks"
props="$HOME/.gradle/gradle.properties"
if [ -e "$key" ]; then echo "$key already exists; nothing changed." >&2; exit 1; fi
if grep -qs '^PATRO_UPLOAD_' "$props"; then echo "$props already names an upload key; nothing changed." >&2; exit 1; fi

trap 'stty echo 2>/dev/null || true' EXIT
stty -echo
printf 'New password for the upload key (letters and digits, 12 or more): '; read -r pass; echo
printf 'Again: '; read -r again; echo
stty echo
[ "$pass" = "$again" ] || { echo "The two differ; nothing changed." >&2; exit 1; }
case "$pass" in *[!A-Za-z0-9]*) echo "Letters and digits only; nothing changed." >&2; exit 1 ;; esac
[ "${#pass}" -ge 12 ] || { echo "Too short; nothing changed." >&2; exit 1; }

umask 077
mkdir -p "$HOME/.keys" "$HOME/.gradle"
PATRO_PASS="$pass" keytool -genkeypair -keystore "$key" -alias upload -keyalg RSA -keysize 4096 \
  -validity 10000 -dname "CN=patro upload" -storepass:env PATRO_PASS -keypass:env PATRO_PASS
touch "$props"
chmod 600 "$props"
cat >> "$props" <<EOF

# patro's Play upload key (apps/mobile/scripts/upload-key.sh)
PATRO_UPLOAD_STORE_FILE=$key
PATRO_UPLOAD_STORE_PASSWORD=$pass
PATRO_UPLOAD_KEY_ALIAS=upload
PATRO_UPLOAD_KEY_PASSWORD=$pass
EOF
echo "Done. Back up $key and its password."
