#!/usr/bin/env bash
# Build a signed APT repository for GFL.
# Usage: build-apt-repo.sh <dir-with-debs> <output-dir>
# Signs with the default secret key in $GNUPGHOME (import it first).
set -euo pipefail

DEB_DIR="$1"
OUT="$2"
SUITE="stable"
COMPONENT="main"
ARCH="amd64"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

rm -rf "$OUT"
mkdir -p "$OUT/pool/$COMPONENT/g/gfl" "$OUT/dists/$SUITE/$COMPONENT/binary-$ARCH"
cp "$DEB_DIR"/*.deb "$OUT/pool/$COMPONENT/g/gfl/"

OUT="$(cd "$OUT" && pwd)"
cd "$OUT"
apt-ftparchive packages pool > "dists/$SUITE/$COMPONENT/binary-$ARCH/Packages"
gzip -9kn "dists/$SUITE/$COMPONENT/binary-$ARCH/Packages"

apt-ftparchive \
  -o APT::FTPArchive::Release::Origin="GFL" \
  -o APT::FTPArchive::Release::Label="GFL" \
  -o APT::FTPArchive::Release::Suite="$SUITE" \
  -o APT::FTPArchive::Release::Codename="$SUITE" \
  -o APT::FTPArchive::Release::Architectures="$ARCH" \
  -o APT::FTPArchive::Release::Components="$COMPONENT" \
  -o APT::FTPArchive::Release::Description="GFL (Gemini for Linux) APT repository" \
  release "dists/$SUITE" > "$OUT.Release.tmp"
mv "$OUT.Release.tmp" "dists/$SUITE/Release"

gpg --batch --yes --pinentry-mode loopback --passphrase '' \
  --clearsign -o "dists/$SUITE/InRelease" "dists/$SUITE/Release"
gpg --batch --yes --pinentry-mode loopback --passphrase '' \
  -abs -o "dists/$SUITE/Release.gpg" "dists/$SUITE/Release"

# Public key (ASCII and binary) and a landing page
cp "$ROOT/apt/gfl-archive-keyring.asc" gfl.asc
gpg --dearmor < gfl.asc > gfl.gpg
cp "$ROOT/apt/index.html" index.html
cp "$ROOT/apt/install-apt.sh" install-apt.sh
touch .nojekyll
echo "APT repository built in $OUT"
