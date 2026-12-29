#!/bin/bash
# Run from apps/pi-lab. Optional argument is a directory with cached packages.
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root"/{proc,sys,dev,tmp,home/pi,sbin,usr/bin,usr/sbin,etc} public/linux
while read -r digest name; do
  url=https://dl-cdn.alpinelinux.org/alpine/v3.23/main/x86/$name
  if [[ $name == seabios.bin ]]; then url=https://raw.githubusercontent.com/copy/v86/d7a5364/bios/seabios.bin; fi
  if [[ -n ${1:-} ]]; then cp "$1/$name" "$tmp/$name"; else curl -fsSL "$url" -o "$tmp/$name"; fi
  echo "$digest  $tmp/$name" | sha256sum -c -
  if [[ $name == *.apk ]]; then tar -xzf "$tmp/$name" -C "$tmp/root" --no-same-owner --warning=no-unknown-keyword --exclude=lib/modules; fi
done < linux/packages.sha256
cp "$tmp/seabios.bin" public/linux/bios.bin
cp "$tmp/root/boot/vmlinuz-virt" public/linux/vmlinuz.bin
install -m755 linux/init "$tmp/root/init"
install -m644 linux/labrc "$tmp/root/etc/labrc"
ln -sf busybox "$tmp/root/bin/sh"
(
  cd "$tmp/root"
  find init bin usr lib dev proc sys tmp home sbin etc -exec touch -h -d @0 {} +
  find init bin usr lib dev proc sys tmp home sbin etc | LC_ALL=C sort | cpio --reproducible -o -H newc --owner=0:0 | gzip -n -9
) > public/linux/root.bin
