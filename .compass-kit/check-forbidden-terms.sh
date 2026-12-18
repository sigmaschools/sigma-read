#!/usr/bin/env bash
# Fails if any releasable file names a real person, a child, a competitor, or our
# internal research, in its contents or in its path. Rule and rationale: CONTRIBUTING.md,
# "Names, competitors and research". Files git tracks and files not yet added are searched;
# files git ignores are not. A matching line or path is shown; a pattern from the list never
# is, and an error from either matcher fails the check without its text.
# Usage: tools/check-forbidden-terms.sh [terms-file]
# FORBIDDEN_TERMS_ALL_PATHS=1 searches every path, internal/ and spikes/ included. The
# first-party kit sets it: in an app repository those folders are released like any other.
# FORBIDDEN_TERMS_NAMES_ONLY=1 prints only the name of each file that fails, each ended by a
# NUL byte (a file may be named more than once), and no advice: the first-party sweep counts them.
# A file .gitattributes marks binary (-diff, binary) is still searched, as text: a
# repository's own attributes cannot hide a file. Only its name is shown, never its lines.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
terms="${1:-internal/forbidden-terms.txt}"
[ -f "$terms" ] || { echo "terms file not found: $terms" >&2; exit 2; }

# Paths that never ship and are allowed to keep the history as it happened.
# internal/: working material (reviews, competitor research, partner analysis, decision records).
# spikes/:   lab prototypes; production code is rewritten under compass/, never copied.
excludes=(':(exclude)internal/' ':(exclude)spikes/')
all_paths=0
if [ "${FORBIDDEN_TERMS_ALL_PATHS:-}" = 1 ]; then
  all_paths=1
  excludes=()
fi
names_only=0
if [ "${FORBIDDEN_TERMS_NAMES_ONLY:-}" = 1 ]; then names_only=1; fi

cs=$(mktemp); ci=$(mktemp); paths=$(mktemp); hits=$(mktemp); marked=$(mktemp)
trap 'rm -f "$cs" "$ci" "$paths" "$hits" "$marked"' EXIT
grep -E '^cs:' "$terms" | sed 's/^cs://' > "$cs" || true
grep -E '^ci:' "$terms" | sed 's/^ci://' > "$ci" || true

# git grep exits 0 on a match, 1 on none and anything else on an error (a broken pattern,
# a bad pathspec). Only 1 means clean: an error fails the check instead of passing it. Its
# error text is never shown, since git quotes the pattern it could not read.
found=0
search() { # search [git grep flags...] patterns-file
  local rc=0
  if [ "$names_only" -eq 1 ]; then
    git grep --untracked -l -z -I -E "$@" -- . ${excludes[@]+"${excludes[@]}"} 2>/dev/null || rc=$?
  else
    git grep --untracked -n -I -E "$@" -- . ${excludes[@]+"${excludes[@]}"} 2>/dev/null || rc=$?
  fi
  case $rc in
    0) found=1 ;;
    1) ;;
    *) echo "The content search failed (exit $rc), for example on a line of the list that is not a valid pattern; the check cannot say the files are clean." >&2; exit 2 ;;
  esac
}
if [ -s "$cs" ]; then search -f "$cs"; fi
if [ -s "$ci" ]; then search -i -f "$ci"; fi

# The paths of the same files: tracked, and untracked but not ignored. grep reads them one per
# NUL-ended record, so any file name is read whole. Its error output is dropped, since it can
# quote the pattern it could not read; grep exits 0 on a match, 1 on none, anything else on an error.
if ! git ls-files -z --cached --others --exclude-standard -- . ${excludes[@]+"${excludes[@]}"} > "$paths"; then
  echo "git ls-files failed; the check cannot say the file names are clean." >&2
  exit 2
fi
match_paths() { # match_paths [grep flags...] patterns-file
  local rc=0
  grep -z -E "$@" < "$paths" > "$hits" 2>/dev/null || rc=$?
  case $rc in
    0)
      found=1
      if [ "$names_only" -eq 1 ]; then
        cat "$hits"
      else
        tr '\0' '\n' < "$hits" | sed 's/$/: the file name matches a listed term/'
      fi
      ;;
    1) ;;
    *) echo "The file-name search failed (exit $rc); the check cannot say the file names are clean." >&2; exit 2 ;;
  esac
}
if [ -s "$cs" ]; then match_paths -f "$cs"; fi
if [ -s "$ci" ]; then match_paths -i -f "$ci"; fi

# git grep -I skips a file the repository's attributes mark binary (-diff, or the binary
# macro), so a `* -diff` line would hide every file. Those files are searched again here as
# text, whole, with the same excludes; a link is not followed (git grep never follows one).
# Only the file's name is shown. A file git finds binary by its contents alone stays skipped.
if ! git ls-files -z --cached --others --exclude-standard -- ':(attr:-diff)' ${excludes[@]+"${excludes[@]}"} > "$marked"; then
  echo "git ls-files failed; the check cannot say the files marked binary are clean." >&2
  exit 2
fi
marked_hit() { # marked_hit FILE [grep flags...] patterns-file: 0 on a match, 1 on none
  local f=$1 rc=0
  shift
  grep -a -q -E "$@" -- "$f" 2>/dev/null || rc=$?
  case $rc in
    0 | 1) return "$rc" ;;
    *) echo "The search of files marked binary failed (exit $rc); the check cannot say they are clean." >&2; exit 2 ;;
  esac
}
if [ -s "$marked" ]; then
  while IFS= read -r -d '' f; do
    [ -f "$f" ] && [ ! -L "$f" ] || continue
    hit=0
    if [ -s "$cs" ] && marked_hit "$f" -f "$cs"; then hit=1; fi
    if [ -s "$ci" ] && marked_hit "$f" -i -f "$ci"; then hit=1; fi
    if [ "$hit" -eq 1 ]; then
      found=1
      if [ "$names_only" -eq 1 ]; then printf '%s\0' "$f"; else printf '%s: matches (the file is marked binary by .gitattributes)\n' "$f"; fi
    fi
  done < "$marked"
fi

if [ "$found" -ne 0 ]; then
  [ "$names_only" -eq 1 ] && exit 1
  echo >&2
  echo "Forbidden terms found above. Use a role instead of a name (the founder, the pilot student," >&2
  echo "a test learner account, a guardian), describe Compass's own design instead of a competitor's," >&2
  if [ "$all_paths" -eq 1 ]; then
    echo "and cite published sources instead of internal research." >&2
  else
    echo "and cite published sources instead of internal research. See CONTRIBUTING.md." >&2
  fi
  exit 1
fi
[ "$names_only" -eq 1 ] && exit 0
echo "No forbidden terms in releasable files."
