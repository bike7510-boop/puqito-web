#!/usr/bin/env bash
# Shrink a bag .glb for the web without breaking what the 3D prototype relies on.
#
#   scripts/optimize-bag-model.sh raw-scan.glb assets/3d/navy-bucket.glb [texture-size]
#
# Run scripts/check-bag-model.py on the RAW file first (size/unit checks need
# uncompressed geometry), then this, then the checker again on the output.
#
# Differences from plain `gltf-transform optimize`:
#   --palette false     keep the named yarn/strap/label/metal materials separate
#                       (palette would merge untextured ones into one material)
#   --join-named false  keep named meshes (e.g. a separate strap) separate
#   --texture-compress webp   smaller download; model-viewer decodes WebP natively
#   --compress quantize       NOT the default meshopt: model-viewer 4.1.0 (pinned in the
#                             mockup) fails to load Meshopt files ("setMeshoptDecoder must be
#                             called"). Quantization is read natively — no decoder, no extra
#                             runtime download. (Draco is smaller but fetches a decoder from
#                             gstatic.com at runtime, which outweighs the saving for one model.)
set -euo pipefail

if [ $# -lt 2 ]; then
  sed -n '2,6p' "$0"; exit 1
fi
IN="$1"; OUT="$2"; TEX="${3:-2048}"
GLTF_TRANSFORM="@gltf-transform/cli@4.5.1"   # pinned; bump deliberately

npx -y "$GLTF_TRANSFORM" optimize "$IN" "$OUT" \
  --compress quantize \
  --texture-compress webp \
  --texture-size "$TEX" \
  --palette false \
  --join-named false

in_kb=$(( $(wc -c < "$IN") / 1024 )); out_kb=$(( $(wc -c < "$OUT") / 1024 ))
echo "optimized: ${in_kb} KB -> ${out_kb} KB  ($OUT)"
