#!/bin/bash
# clean-set.sh SRC NAME : F's training folder without the CC BY-NC-ND freococo/ocr_arabic_books lines (named NNNN_LL) and without the
# rendered lines (sNNNNN) whose text is one of theirs. Hard links into tesstrain/data/silver-ground-truth-NAME (timestamps kept, so tesstrain
# reuses the line files); SRC is untouched, so nothing is deleted. Then: train.sh wq<X> <empty dir> IT LR OCR_DIR <empty dir named NAME>.
set -e
T=/root/waraq-train/tesstrain/data; SRC=$T/$1; DST=$T/silver-ground-truth-$2
[ ! -e "$DST" ] || { echo "$DST exists"; exit 1; }
mkdir -p "$DST"
python3 - "$SRC" "$DST" <<'EOF'
import os, re, sys
src, dst = sys.argv[1:]; files = os.listdir(src)
text = lambda f: open(os.path.join(src, f), encoding='utf8').read().strip()
nc = {text(f) for f in files if re.match(r'\d{4}_.*\.gt\.txt$', f)}                       # the NC-ND pages' label texts
drop = {f[:-7] for f in files if re.match(r's\d+\.gt\.txt$', f) and text(f) in nc}       # rendered lines that reuse one of them
keep = [f for f in files if not re.match(r'\d{4}_', f) and f.split('.')[0] not in drop]
for f in keep: os.link(os.path.join(src, f), os.path.join(dst, f))
lines = [f for f in keep if f.endswith('.gt.txt')]
print(f'left out: {len(nc)} distinct NC-ND label texts, {sum(1 for f in files if re.match(r"\d{4}_.*\.gt\.txt$", f))} NC-ND page lines, {len(drop)} rendered lines with their text')
print(f'kept: {len(lines)} lines (commons {sum(f.startswith("c-") for f in lines)}, rendered {sum(bool(re.match(r"s\d+", f)) for f in lines)})')
assert not any(re.match(r'\d{4}_', f) for f in os.listdir(dst))
EOF
