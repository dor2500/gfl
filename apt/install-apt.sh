#!/usr/bin/env bash
# Add the GFL APT repository and install GFL (Debian / Ubuntu / Kubuntu / Mint / Pop!_OS)
set -euo pipefail
REPO_URL="https://dor2500.github.io/gfl"
SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"

$SUDO install -d -m 0755 /etc/apt/keyrings
curl -fsSL "$REPO_URL/gfl.gpg" | $SUDO tee /etc/apt/keyrings/gfl.gpg > /dev/null
echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/gfl.gpg] $REPO_URL stable main" \
  | $SUDO tee /etc/apt/sources.list.d/gfl.list > /dev/null
$SUDO apt-get update
$SUDO apt-get install -y gfl
echo "GFL installed. Launch it from your app menu or run: gfl"
