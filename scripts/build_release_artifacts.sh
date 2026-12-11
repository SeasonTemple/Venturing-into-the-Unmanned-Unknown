#!/usr/bin/env bash
# 发版制品构建与校验。章节清单的唯一真源是 book.config.json（chapters[].skill），本脚本不硬编码任何章节。
# 兼容 macOS（Bash 3.2）与 Linux（Bash 4/5）。
#
#   scripts/build_release_artifacts.sh verify [TAG]   发版前校验（委托给 scripts/validate.mjs）
#   scripts/build_release_artifacts.sh build  TAG     产出 dist/ 下三个制品并自检
#
# 环境变量：DIST_DIR（默认 dist）
set -euo pipefail
export PYTHONIOENCODING=utf-8

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

CONFIG="book.config.json"
DIST_DIR="${DIST_DIR:-dist}"
ARCHIVE_PREFIX="ai-native-sdlc-guidebook"
SKILLS_PREFIX="ai-native-sdlc-skills"
BOOK_SCRIPT="scripts/build_book.mjs"
VALIDATE_SCRIPT="scripts/validate.mjs"

fail() { echo "ERROR: $*" >&2; exit 1; }

find_python() {
  local c
  for c in python3 python; do
    if command -v "$c" >/dev/null 2>&1 && "$c" -c 'import sys; sys.exit(0 if sys.version_info[0] == 3 else 1)' >/dev/null 2>&1; then
      echo "$c"
      return 0
    fi
  done
  return 1
}

check_tag() {
  local tag="$1"
  [[ "$tag" =~ ^[0-9A-Za-z][0-9A-Za-z._-]*$ ]] || fail "非法 tag/ref '$tag'：只允许字母数字与 . _ -，且不能含 /（要进文件名）。发布时是否以 v 开头由 release job 另行强制"
}

config_skills() {
  [ -f "$CONFIG" ] || fail "缺少 $CONFIG（章节顺序的唯一真源）"
  command -v node >/dev/null 2>&1 || fail "需要 node 来读取 $CONFIG"
  node -e '
    const fs = require("fs");
    const cfg = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    for (const ch of cfg.chapters) console.log(ch.skill);
  ' "$CONFIG" || fail "$CONFIG 解析失败"
}

cmd_verify() {
  local tag="${1:-}"
  command -v node >/dev/null 2>&1 || fail "需要 node 运行 $VALIDATE_SCRIPT"
  if [ -n "$tag" ]; then
    node "$VALIDATE_SCRIPT" --tag="$tag"
  else
    node "$VALIDATE_SCRIPT"
  fi
}

cmd_build() {
  local tag="${1:-}"
  [ -n "$tag" ] || fail "用法: $0 build TAG"
  check_tag "$tag"

  cmd_verify "$tag"

  local py
  py="$(find_python)" || fail "需要 python3（用于生成 zip，跨平台一致）"
  [ -f "$BOOK_SCRIPT" ] || fail "$BOOK_SCRIPT 不存在：BOOK.md 无法生成，拒绝产出空文件或缺件的发版制品"

  local -a cfg_skills=()
  local line
  while IFS= read -r line; do
    [ -n "$line" ] && cfg_skills+=("$line")
  done < <(config_skills)

  local tarball="$DIST_DIR/$ARCHIVE_PREFIX-$tag-source.tar.gz"
  local zipfile="$DIST_DIR/$SKILLS_PREFIX-$tag.zip"
  local bookmd="$DIST_DIR/BOOK.md"

  mkdir -p "$DIST_DIR"
  rm -f "$tarball" "$zipfile" "$bookmd"

  # a. 全仓源码：优先用 git archive（跨 macOS/Linux，只打入已跟踪文件，天然排除 .git/node_modules/.lab/.scratch/dist 等本地产物）。
  local top="$ARCHIVE_PREFIX-$tag"
  echo "==> source tarball: $tarball"
  git archive --format=tar.gz --prefix="$top/" HEAD -o "$tarball"

  # b. skills zip：顶层就是各章目录名（不带 skills/ 前缀），目录清单来自 book.config.json。
  echo "==> skills zip: $zipfile"
  "$py" - "$zipfile" skills "${cfg_skills[@]}" <<'PY'
import os, sys, zipfile
out, base, *names = sys.argv[1:]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for name in names:
        root = os.path.join(base, name)
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames.sort()
            for fn in sorted(filenames):
                full = os.path.join(dirpath, fn)
                z.write(full, os.path.relpath(full, base).replace(os.sep, "/"))
PY

  # c. BOOK.md：严格按 CLI 契约调用；失败或空文件都直接报错。
  echo "==> BOOK.md: $bookmd"
  node "$BOOK_SCRIPT" --mode=book --out="$bookmd" || fail "node $BOOK_SCRIPT 失败"
  [ -s "$bookmd" ] || fail "$bookmd 不存在或为空：$BOOK_SCRIPT 没有真正产出内容"

  self_check "$py" "$tarball" "$zipfile" "$top" "${cfg_skills[@]}"
  print_manifest "$tarball" "$zipfile" "$bookmd"
}

self_check() {
  local py="$1" tarball="$2" zipfile="$3" top="$4"
  shift 4
  echo "==> 自检"
  local listing bad
  listing="$(tar -tzf "$tarball")"
  bad="$(grep -E "^($top|\.)/(\.git|dist|book|\.build|\.verify|node_modules|\.scratch|\.lab|site/node_modules|site/dist)(/|$)" <<<"$listing" || true)"
  [ -z "$bad" ] || fail "source tarball 含应排除的路径:
$bad"
  grep -qxF "$top/book.config.json" <<<"$listing" || fail "source tarball 缺少 $top/book.config.json"
  echo "  tarball: 顶层目录 $top/，仅包含受跟踪源码（无 .git/node_modules/.lab/.scratch/dist）"

  "$py" - "$zipfile" "$@" <<'PY' || fail "skills zip 自检失败"
import sys, zipfile
zf, *expected = sys.argv[1:]
names = zipfile.ZipFile(zf).namelist()
tops = {n.split("/", 1)[0] for n in names}
if "skills" in tops:
    sys.exit("zip 多包了一层 skills/")
if tops != set(expected):
    sys.exit("zip 顶层与 book.config.json 不一致: 多 %s / 少 %s" % (sorted(tops - set(expected)), sorted(set(expected) - tops)))
for e in expected:
    if (e + "/SKILL.md") not in names:
        sys.exit(e + "/SKILL.md 不在 zip 中")
print("  zip: 顶层 %d 个章节目录，均含 SKILL.md，无 skills/ 外层" % len(tops))
PY
}

print_manifest() {
  echo "==> 制品清单（$DIST_DIR/）"
  local f bytes
  for f in "$@"; do
    bytes="$(wc -c < "$f" | tr -d '[:space:]')"
    awk -v n="$(basename "$f")" -v b="$bytes" 'BEGIN { printf "  %-60s %12d bytes  (%.1f KiB)\n", n, b, b / 1024 }'
  done
}

case "${1:-}" in
  verify) shift; cmd_verify "$@" ;;
  build)  shift; cmd_build "$@" ;;
  *) echo "用法: $0 {verify [TAG]|build TAG}" >&2; exit 2 ;;
esac
