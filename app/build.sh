#!/bin/sh
# Construit l'installateur (mono : mcs). rewind.res contient le manifeste « asInvoker » (pas de droits
# administrateur) et les informations de version.
set -e
cd "$(dirname "$0")"
mcs -sdk:4.5 -langversion:5 -warn:4 -optimize+ -target:winexe -win32res:rewind.res -out:../web/Rewind-Setup.exe \
  -r:System.Windows.Forms.dll -r:System.Drawing.dll -r:System.IO.Compression.dll -r:System.IO.Compression.FileSystem.dll \
  Rewind.cs Premium.cs PremiumForms.cs
sha256sum ../web/Rewind-Setup.exe
stat -c '%s octets' ../web/Rewind-Setup.exe
