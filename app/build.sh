#!/bin/sh
# Compile avec Mono, en ciblant les bibliothèques de référence du .NET Framework Windows.
set -eu
cd "$(dirname "$0")"
work_dir=$(mktemp -d)
trap 'rm -rf -- "$work_dir"' EXIT
package=${REWIND_NET45_PACKAGE:-"$work_dir/net45.nupkg"}
if [ -z "${REWIND_NET45_PACKAGE:-}" ]; then
  curl -fsSL --retry 2 -o "$package" 'https://api.nuget.org/v3-flatcontainer/microsoft.netframework.referenceassemblies.net45/1.0.3/microsoft.netframework.referenceassemblies.net45.1.0.3.nupkg'
fi
# REWIND_NET45_PACKAGE peut pointer vers une copie locale du même paquet pour compiler hors ligne.
printf '%s  %s\n' '23a9f94ea3e2cb88cd8341af75b811c6fb5cb82516fc696e95ed4620279128e3' "$package" | sha256sum --check --status
unzip -q "$package" 'build/.NETFramework/v4.5/*.dll' -d "$work_dir"
refs="$work_dir/build/.NETFramework/v4.5"
set --
for assembly in mscorlib System System.Core System.Windows.Forms System.Drawing System.IO.Compression System.IO.Compression.FileSystem; do
  set -- "$@" "-r:$refs/$assembly.dll"
done
mcs -noconfig -nostdlib -langversion:5 -warn:4 -optimize+ -target:winexe -win32res:rewind.res \
  -out:"$work_dir/Rewind-Setup.exe" "$@" Rewind.cs Premium.cs PremiumForms.cs
mv "$work_dir/Rewind-Setup.exe" ../web/Rewind-Setup.exe
sha256sum ../web/Rewind-Setup.exe
stat -c '%s octets' ../web/Rewind-Setup.exe
