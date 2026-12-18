#!/usr/bin/env bash
# Copyright 2026 Sigma
# SPDX-License-Identifier: Apache-2.0
#
# Part of the first-party kit, which the Compass repository writes into each first-party app
# and experiment repository. Do not edit it here: take a new kit version, or open an issue in
# the Compass repository.
#
# Fails when the kit's stamped files are missing or edited, when a file .compass-kit/config
# implies is not stamped, when anything sits in .compass-kit/ beside them, when the
# repository's agent files do not point at the rules near their top, or when an app has no
# decision log. The stamped files include the copies of Compass documents in
# .compass-kit/compass/, the one folder below .compass-kit/ the kit writes: every file there
# must be listed in MANIFEST and unedited, and nothing there may be a link. It needs nothing
# outside this repository and no network. Any error from a tool it relies on (a hash tool that
# fails, a file it cannot read) fails the check; it never passes it.
# Usage: bash .compass-kit/check-kit.sh
#        bash check-kit.sh --read-config <config file> <repository>
#        bash check-kit.sh --doc-pattern
#   The second form is how first-party-kit/sync.sh reads a repository's config, and the third
#   how it reads the pattern a copied document's path must fit, so the two apply one set of
#   rules: it prints the settings as key=value lines, or why it refuses them.
set -uo pipefail

# The copies of Compass documents sit in .compass-kit/compass/, at the paths they have in the
# Compass repository, beside the README the kit writes there. Each part of such a path begins
# with a letter or a digit and holds only letters, digits, '_' and '-', with single dots
# between them, and the file is Markdown or text: nothing a linter or bundler acts on.
doc_re='^\.compass-kit/compass/([A-Za-z0-9][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)*/)*[A-Za-z0-9][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)*\.(md|txt)$'
# Every pattern here reads bytes (the C locale), so a letter range never takes in a letter
# from another alphabet.
export LC_ALL=C
doc_path() { [[ $1 =~ $doc_re ]]; } # doc_path PATH: true when PATH fits doc_re
if [ "${1:-}" = --doc-pattern ]; then
  [ $# -eq 1 ] || { echo "usage: check-kit.sh --doc-pattern" >&2; exit 2; }
  printf '%s\n' "$doc_re"
  exit 0
fi

# The design files sync copies into the folder .compass-kit/config names: all of them, as
# `compass app init` copies them (compass/design/design.go, Names), or with design_files=tokens
# only the tokens and the typeface.
design_files="tokens.css compass-ui.css fonts/inter-latin.woff2 fonts/OFL.txt"
design_files_tokens="tokens.css fonts/inter-latin.woff2 fonts/OFL.txt"

# plain_path PATH: true when PATH is relative, plainly written and stays inside the repository.
plain_path() {
  case $1 in
    '' | /* | *..* | ./* | */./* | *//* | */ | *\\* | . ) return 1 ;;
  esac
  return 0
}

# read_config FILE ROOT: reads a repository's .compass-kit/config (ROOT is the repository) into
# design_dir, design_set (the design files to stamp there), helper_file and decision_log. On
# the first thing it refuses it sets cfg_error and returns 1. Lines are key=value; # starts a
# comment. Keys: design_dir=<folder>, design_files=all|tokens (needs design_dir),
# helper_file=<file>.js, decision_log=<file>. A path is relative, written with letters, digits,
# '.', '_', '-' and '/', without '..', with no part that begins with '-', not through a link,
# and not in .compass-kit/ or any .git folder. An unknown key is refused, so a misspelt one is not silently ignored.
read_config() {
  local file=$1 root=$2 n=0 seen="" line key value prefix rest part choice=""
  local cfg_re='^([A-Za-z_]+)[[:space:]]*=[[:space:]]*(.*)$'
  design_dir="" design_set="" helper_file="" decision_log="" cfg_error=""
  if [ -L "$file" ]; then cfg_error=".compass-kit/config is a link; it must be a plain file"; return 1; fi
  [ -e "$file" ] || return 0
  if [ ! -f "$file" ] || [ ! -r "$file" ]; then cfg_error=".compass-kit/config is not a plain file this check can read"; return 1; fi
  while IFS= read -r line || [ -n "$line" ]; do
    n=$((n + 1))
    line=$(printf '%s' "$line" | tr -d '\r' | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//')
    case $line in '' | '#'*) continue ;; esac
    if ! [[ $line =~ $cfg_re ]]; then cfg_error=".compass-kit/config line $n is not key=value"; return 1; fi
    key=${BASH_REMATCH[1]}
    value=${BASH_REMATCH[2]}
    case " $seen " in *" $key "*) cfg_error=".compass-kit/config sets $key twice"; return 1 ;; esac
    seen="$seen $key"
    case $value in
      '') cfg_error=".compass-kit/config line $n: $key has no value"; return 1 ;;
      *[!A-Za-z0-9._/-]*) cfg_error=".compass-kit/config: $key may use only letters, digits, '.', '_', '-' and '/'"; return 1 ;;
    esac
    case $key in
      design_files)
        case $value in
          all | tokens) choice=$value ;;
          *) cfg_error=".compass-kit/config: design_files must be all or tokens, not '$value'"; return 1 ;;
        esac
        continue
        ;;
      design_dir | helper_file | decision_log) ;;
      *) cfg_error=".compass-kit/config line $n: unknown key '$key' (known: design_dir, design_files, helper_file, decision_log)"; return 1 ;;
    esac
    value=${value#./}
    while [ "${value%/}" != "$value" ]; do value=${value%/}; done
    if ! plain_path "$value"; then
      cfg_error=".compass-kit/config: $key=$value must be a relative path inside the repository, without '..'"
      return 1
    fi
    # A path, or any folder in it, that begins with '-' would read as an option to the tools
    # that handle it.
    case /$value in
      */-*) cfg_error=".compass-kit/config: $key=$value has a part that begins with '-'; no file or folder named in config may"; return 1 ;;
    esac
    case /$(printf '%s' "$value" | tr '[:upper:]' '[:lower:]')/ in
      /.compass-kit/* | */.git/*) cfg_error=".compass-kit/config: $key=$value points into a folder the kit or git owns"; return 1 ;;
    esac
    prefix=""
    rest=$value
    while :; do
      part=${rest%%/*}
      prefix=${prefix:+$prefix/}$part
      if [ -L "$root/$prefix" ]; then
        cfg_error=".compass-kit/config: $key=$value passes through a link ($prefix), which could lead outside the repository"
        return 1
      fi
      [ "$prefix" = "$value" ] && break
      rest=${rest#*/}
    done
    case $key in
      design_dir) design_dir=$value ;;
      helper_file)
        case $value in *.js) ;; *) cfg_error=".compass-kit/config: helper_file must name a .js file"; return 1 ;; esac
        helper_file=$value
        ;;
      decision_log) decision_log=$value ;;
    esac
  done < "$file"
  if [ -n "$choice" ] && [ -z "$design_dir" ]; then
    cfg_error=".compass-kit/config: design_files says which design files go in design_dir, which it does not set"
    return 1
  fi
  if [ -n "$design_dir" ]; then
    if [ "$choice" = tokens ]; then design_set=$design_files_tokens; else design_set=$design_files; fi
  fi
  return 0
}

if [ "${1:-}" = --read-config ]; then
  [ $# -eq 3 ] || { echo "usage: check-kit.sh --read-config <config file> <repository>" >&2; exit 2; }
  if ! read_config "$2" "$3"; then
    printf '%s\n' "$cfg_error"
    exit 1
  fi
  printf 'design_dir=%s\ndesign_set=%s\nhelper_file=%s\ndecision_log=%s\n' "$design_dir" "$design_set" "$helper_file" "$decision_log"
  exit 0
fi

# The folder holding this script, as it was reached (a link is not followed), and the
# repository above it. Everything below runs from there, wherever the caller stands.
kitdir="$(cd -- "$(dirname -- "$0")" && pwd -L)" || { echo "check-kit: cannot find .compass-kit/" >&2; exit 2; }
root="$(cd -- "$kitdir/.." && pwd -L)" || { echo "check-kit: cannot find the repository root" >&2; exit 2; }
cd -- "$root" || exit 2
where="check-kit: run the copy in .compass-kit/ at the top of the repository"
if [ "$(basename -- "$kitdir")" != .compass-kit ]; then
  echo "$where" >&2
  exit 2
fi
if [ -L .compass-kit ]; then
  echo "check-kit: .compass-kit is a link; the kit's files must be in a real folder .compass-kit/ at the top of the repository" >&2
  exit 1
fi
if ! top="$(git rev-parse --show-toplevel 2>/dev/null)" || ! top="$(cd -- "$top" && pwd -P)"; then
  echo "check-kit: $root is not inside a git work tree" >&2
  exit 2
fi
if [ "$(cd -- "$kitdir" && pwd -P)" != "$top/.compass-kit" ]; then
  echo "$where ($top/.compass-kit), not a copy elsewhere" >&2
  exit 1
fi

problems=0
problem() { # problem PATH MESSAGE
  echo "check-kit: $1: $2"
  problems=$((problems + 1))
}
edited_advice="this file comes from the first-party kit and must not be edited here; take a new kit version or open an issue in the Compass repository"

# The files every version of the kit stamps. A MANIFEST that leaves one out fails, so a
# stamped file cannot be taken out of the check by dropping its line.
required=".compass-kit/VERSION .compass-kit/KIND .compass-kit/RULES.md .compass-kit/check-kit.sh
.compass-kit/check-kind.sh .compass-kit/check-clean-release.sh .compass-kit/run-checks.sh
.compass-kit/check-no-credentials.sh .compass-kit/check-forbidden-terms.sh .github/workflows/compass-kit.yml
.compass-kit/compass/README.md .compass-kit/compass/APP-CONTRACT.md .compass-kit/compass/docs/design/README.md"

hash_re='^[0-9a-f]{64}$'
sha256_all() { # sha256_all FILE...: prints each file's sha256, one line each in order, or fails
  local out line i=0 files=("$@")
  if command -v sha256sum >/dev/null 2>&1; then
    out=$(sha256sum -- "$@") || return 1
  elif command -v shasum >/dev/null 2>&1; then
    out=$(shasum -a 256 -- "$@") || return 1
  else
    return 1
  fi
  while IFS= read -r line; do
    [ "$i" -lt "${#files[@]}" ] && [[ ${line:0:64} =~ $hash_re ]] && [ "${line:64}" = "  ${files[i]}" ] || return 1
    printf '%s\n' "${line:0:64}"
    i=$((i + 1))
  done <<EOF
$out
EOF
  [ "$i" -eq "${#files[@]}" ]
}

# 1. The three files that say what was delivered. (A stamped file that is a link is found below.)
for f in VERSION KIND MANIFEST; do
  if [ ! -f ".compass-kit/$f" ]; then
    problem ".compass-kit/$f" "missing; this repository does not hold a complete first-party kit. Ask the Compass project for the kit pull request."
  fi
done
if [ -L .compass-kit/MANIFEST ]; then
  problem .compass-kit/MANIFEST "is a link, not the file the kit wrote; $edited_advice"
fi
kind=""
if [ -f .compass-kit/KIND ]; then
  kind=$(cat .compass-kit/KIND) || kind=""
  case $kind in
    app | experiment) ;;
    *) problem .compass-kit/KIND "must say app or experiment; $edited_advice" ;;
  esac
fi
if [ ! -f .compass-kit/MANIFEST ]; then
  echo "check-kit: $problems problem(s); the kit cannot be checked without .compass-kit/MANIFEST."
  exit 1
fi

# The repository's own settings (read_config above): which design files go in which folder,
# where the browser helper goes, and where the decision log is. Only those files, the two
# .github files, files directly in .compass-kit/ and copies of Compass documents in
# .compass-kit/compass/ (doc_re above) may be listed in MANIFEST, because sync removes a listed
# file a later version no longer ships; and every file config implies must be.
if ! read_config .compass-kit/config "$root"; then
  problem .compass-kit/config "$cfg_error; sync refuses it too"
  design_dir="" design_set="" helper_file="" decision_log=""
fi
kit_path() { # kit_path PATH: true when PATH is one the kit may stamp in this repository
  local f
  case $1 in
    .compass-kit/MANIFEST | .compass-kit/config | .compass-kit/compass) return 1 ;;
    .compass-kit/compass/*) doc_path "$1"; return ;;
    .compass-kit/*/*) return 1 ;;
    .compass-kit/?* | .github/workflows/compass-kit.yml | .github/pull_request_template.md) return 0 ;;
  esac
  if [ -n "$helper_file" ] && [ "$1" = "$helper_file" ]; then return 0; fi
  for f in $design_set; do [ "$1" = "$design_dir/$f" ] && return 0; done
  return 1
}

# through_link PATH: true when PATH, or any folder on the way to it, is a link. Nothing is read
# through one, since a link may lead anywhere.
through_link() {
  local prefix="" rest=$1 part
  while :; do
    part=${rest%%/*}
    prefix=${prefix:+$prefix/}$part
    [ -L "$prefix" ] && return 0
    [ "$prefix" = "$1" ] && return 1
    rest=${rest#*/}
  done
}

# 2. MANIFEST: one line per stamped file, "<sha256>  <path>".
listed=$(mktemp "${TMPDIR:-/tmp}/check-kit.XXXXXX") || { echo "check-kit: cannot make a temporary file" >&2; exit 2; }
trap 'rm -f "$listed"' EXIT
line_re='^([0-9a-f]{64})  ([^[:space:]].*)$'
n=0
seen="
"
to_hash=()
wanted=()
# shellcheck disable=SC2094 # the loop reads MANIFEST; problem() only names it on stdout
while IFS= read -r line || [ -n "$line" ]; do
  n=$((n + 1))
  if ! [[ $line =~ $line_re ]]; then
    problem .compass-kit/MANIFEST "line $n is not '<sha256>  <path>'; $edited_advice"
    continue
  fi
  want=${BASH_REMATCH[1]}
  path=${BASH_REMATCH[2]}
  if ! plain_path "$path"; then
    problem .compass-kit/MANIFEST "line $n names a path outside the repository or not plainly written ($path); $edited_advice"
    continue
  fi
  case $path in
    .compass-kit/MANIFEST | .compass-kit/config)
      problem .compass-kit/MANIFEST "line $n lists $path, which is never stamped; $edited_advice"
      continue
      ;;
  esac
  if ! kit_path "$path"; then
    problem "$path" "listed in .compass-kit/MANIFEST, but not a path the kit writes (files directly in .compass-kit/, copies of Compass documents in .compass-kit/compass/, .github/workflows/compass-kit.yml, .github/pull_request_template.md, and the design and helper files .compass-kit/config names); $edited_advice"
    continue
  fi
  case $seen in
    *"
$path
"*)
      problem "$path" "listed twice in .compass-kit/MANIFEST; $edited_advice"
      continue
      ;;
  esac
  seen="$seen$path
"
  printf '%s\n' "$path" >> "$listed"
  if through_link "$path"; then
    problem "$path" "is a link, or lies in a folder that is a link, not the file the kit stamped; $edited_advice"
  elif [ ! -f "$path" ]; then
    problem "$path" "missing; $edited_advice"
  else
    to_hash+=("$path")
    wanted+=("$want")
  fi
done < .compass-kit/MANIFEST
if [ "$n" -eq 0 ]; then
  problem .compass-kit/MANIFEST "is empty; $edited_advice"
fi
# The files are hashed in one call. Every path here passed kit_path, so none holds a space,
# a backslash or a newline that would change how the hash tool prints it.
if [ "${#to_hash[@]}" -gt 0 ]; then
  if got=$(sha256_all "${to_hash[@]}"); then
    i=0
    while IFS= read -r h; do
      [ "$h" = "${wanted[i]}" ] || problem "${to_hash[i]}" "$edited_advice"
      i=$((i + 1))
    done <<EOF
$got
EOF
  else
    for f in "${to_hash[@]}"; do
      problem "$f" "could not compute its sha256 (no working sha256sum or shasum, or the file cannot be read)"
    done
  fi
fi
for f in $required; do
  grep -qxF -- "$f" "$listed" || problem "$f" "not listed in .compass-kit/MANIFEST; $edited_advice"
done
implied=""
for f in $design_set; do implied="$implied $design_dir/$f"; done
if [ -n "$helper_file" ]; then implied="$implied $helper_file"; fi
for f in $implied; do
  grep -qxF -- "$f" "$listed" ||
    problem "$f" "not listed in .compass-kit/MANIFEST, though .compass-kit/config names it; the kit stamps it, so take the kit pull request again rather than dropping it"
done

# 3. Nothing beside the stamped files in .compass-kit/ but MANIFEST and the repository's config.
# find does not follow links, so a link to a folder is listed here as itself and fails. Names
# are read NUL-separated, so a name that holds a newline is seen whole, and refused.
entries=$(mktemp "${TMPDIR:-/tmp}/check-kit.XXXXXX") || { echo "check-kit: cannot make a temporary file" >&2; exit 2; }
trap 'rm -f "$listed" "$entries"' EXIT
find .compass-kit ! -type d -print0 > "$entries" || problem .compass-kit "could not list the folder"
while IFS= read -r -d '' f; do
  case $f in
    *[[:cntrl:]]*)
      problem "$(printf '%s' "$f" | tr '[:cntrl:]' '?')" "its name holds a newline or another control character; only the kit's files and the repository's own .compass-kit/config belong in .compass-kit/. Rename or move it."
      continue
      ;;
    .compass-kit/MANIFEST | .compass-kit/config) continue ;;
  esac
  case $seen in
    *"
$f
"*) ;;
    *) problem "$f" "is not part of the first-party kit; only the kit's files and the repository's own .compass-kit/config belong in .compass-kit/. Move it elsewhere." ;;
  esac
done < "$entries"

# 4. The repository's own agent files point at the common rules.
if [ ! -f AGENTS.md ]; then
  problem AGENTS.md "missing; add it at the top of the repository with a first line telling every agent to read .compass-kit/RULES.md"
elif ! awk '
  { out = ""; rest = $0
    while (rest != "") {
      if (incomment) {
        i = index(rest, "-->"); if (i == 0) { rest = ""; break }
        rest = substr(rest, i + 3); incomment = 0
      } else {
        i = index(rest, "<!--"); if (i == 0) { out = out rest; rest = ""; break }
        out = out substr(rest, 1, i - 1); rest = substr(rest, i + 4); incomment = 1
      }
    }
    if (out ~ /[^[:space:]]/) { count++; if (count <= 10 && index(out, ".compass-kit/RULES.md")) found = 1 }
  }
  END { exit !found }' AGENTS.md; then
  # Blank lines and HTML comments are not counted: an agent reads the top of the file first.
  problem AGENTS.md "does not mention .compass-kit/RULES.md within its first 10 lines of text (blank lines and HTML comments not counted); put the pointer near the top, telling every agent to read it first"
fi

# 5. An app keeps one decision log: docs/DECISIONS.md, or the file config names.
if [ "$kind" = app ]; then
  log=${decision_log:-docs/DECISIONS.md}
  if [ -L "$log" ] || [ ! -f "$log" ]; then
    problem "$log" "missing or not a plain file; a first-party app keeps one decision log (.compass-kit/RULES.md section 6). Add it, or name the repository's own log in .compass-kit/config as decision_log=<path>"
  fi
fi

# Claude Code reads CLAUDE.md and loads only the files it imports, on lines of their own and
# outside code blocks. Any spelling of the name counts: some systems treat it as the same file.
imports() { # imports FILE: prints each @import line outside ``` or ~~~ fences
  awk '/^[[:space:]]*(```|~~~)/ { fence = !fence; next }
       !fence && /^[[:space:]]*@[^[:space:]]+[[:space:]]*$/ { gsub(/[[:space:]]/, ""); sub(/^@\.\//, "@"); print }' "$1"
}
for f in * .[!.]*; do
  [ -e "$f" ] || continue
  lower=$(printf '%s' "$f" | tr '[:upper:]' '[:lower:]')
  [ "$lower" = claude.md ] || continue
  if [ ! -f "$f" ]; then
    problem "$f" "is not a plain file"
    continue
  fi
  if ! found=$(imports "$f"); then
    problem "$f" "could not be read"
    continue
  fi
  for want in @AGENTS.md @.compass-kit/RULES.md; do
    grep -qxF -- "$want" <<<"$found" ||
      problem "$f" "does not import $want; add the line $want on its own (Claude Code loads only files it imports)"
  done
done

if [ "$problems" -ne 0 ]; then
  echo "check-kit: $problems problem(s) found."
  exit 1
fi
echo "check-kit: the first-party kit (version $(cat .compass-kit/VERSION), $(cat .compass-kit/KIND)) is in place and unedited."
