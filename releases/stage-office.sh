#!/usr/bin/env bash
# Stage the local WeKan Office viewer distribution in a build's static tree.
set -euo pipefail

source_dir="${1:?usage: stage-office.sh <office-viewer-package> <static-directory>}"
static_dir="${2:?usage: stage-office.sh <office-viewer-package> <static-directory>}"
source_dir="$(cd "$source_dir" && pwd)"
client_dir="$source_dir/../../client/lib"
test -s "$client_dir/officeAttachmentViewer.js"
test -s "$client_dir/attachmentPreviewSource.js"

for format in docx xlsx pptx; do
  test -s "$source_dir/dist/$format.mjs"
  test -s "$source_dir/dist/${format}_parser_bg.wasm"
done
test -s "$source_dir/LICENSE"
test -s "$source_dir/THIRD_PARTY_NOTICES.md"

destination="$static_dir/office"
mkdir -p "$destination"
cp -R "$source_dir/dist/." "$destination/"
cp "$source_dir/LICENSE" "$source_dir/THIRD_PARTY_NOTICES.md" "$destination/"

cp "$client_dir/attachmentPreviewSource.js" "$destination/"
sed -e 's|@wekan/office-open-xml-viewer/docx|./docx.mjs|' \
    -e 's|@wekan/office-open-xml-viewer/xlsx|./xlsx.mjs|' \
    -e 's|@wekan/office-open-xml-viewer/pptx|./pptx.mjs|' \
    "$client_dir/officeAttachmentViewer.js" > "$destination/officeAttachmentViewer.js"
