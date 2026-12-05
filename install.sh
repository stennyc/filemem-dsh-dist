#!/bin/sh
# filemem-dsh public installer (unix): download the matching platform tarball
# from the dist repo's releases BRANCH (the live distribution lane — the
# GitHub Release ASSET lane is dead: no release ever carries assets, so the
# branch's SHA256SUMS is the version source of truth; owner ruling
# 2026-12-05 全平台收尾), verify the checksum, extract. Then follow the
# README's pnpm step in your DSH profile directory.
#
# Usage: ./install.sh [version]    (no arg = the newest version on the branch)
# The phone proot (no curl) uses install-node.mjs instead; the dshgo / rc1host
# variants are phone-only (install-node.mjs [dshgo|rc1host]).
set -eu
BASE="https://raw.githubusercontent.com/stennyc/filemem-dsh-dist/releases"
SUMS_URL="$BASE/SHA256SUMS"
if [ -n "${1:-}" ]; then
  VER="$1"
else
  VER=$(curl -fsSL "$SUMS_URL" | sed -nE 's|^.*filemem-dsh-([0-9][0-9.]*)(-rc1host|-dshgo)?-.*$|\1|p' | sort -u | sort -V | tail -1)
fi
[ -n "$VER" ] || { echo "latest version not found on the releases branch"; exit 1; }
OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)
case "$OS-$ARCH" in
  linux-x86_64|linux-amd64) TARGET="linux-x64" ;;
  linux-arm64|linux-aarch64) TARGET="linux-arm64" ;;
  darwin-arm64) TARGET="darwin-arm64" ;;
  darwin-x86_64) TARGET="darwin-x64" ;;
  *) echo "unsupported platform: $OS-$ARCH (the branch ships: linux-x64, linux-arm64, darwin-x64, darwin-arm64, windows-x64 — use install.ps1 / install-node.mjs on their own hosts)"; exit 1 ;;
esac
F="filemem-dsh-$VER-$TARGET.tar.gz"
curl -fL -o "$F" "$BASE/$F"
curl -fsSL -o SHA256SUMS "$SUMS_URL"
if command -v sha256sum >/dev/null; then
  grep " $F$" SHA256SUMS | sha256sum -c -
else
  WANT=$(grep " $F$" SHA256SUMS | cut -d' ' -f1)
  [ -n "$WANT" ] || { echo "no checksum row for $F on the releases branch"; exit 1; }
  GOT=$(shasum -a 256 "$F" | cut -d' ' -f1)
  [ "$WANT" = "$GOT" ] || { echo "CHECKSUM MISMATCH for $F"; exit 1; }
  echo "$F: checksum ok"
fi
tar -xzf "$F"
rm -f "$F" SHA256SUMS
echo ""
echo "extracted: $(pwd)/filemem-dsh-$VER"
echo "next: cd <your-dsh-profile-dir> && pnpm add $(pwd)/filemem-dsh-$VER   (see README.md)"
