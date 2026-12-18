#!/usr/bin/env bash
# Fails when a file looks like it holds a password, key or other credential: every file git
# tracks, and every file not yet added that git does not ignore, so it can run before a commit.
# Covers code, docs, config and scripts alike: a credential written anywhere in a
# repository is readable by everyone with access, and stays in git history.
#
# Credentials live in the hosting platform's environment variables or the team's
# password manager. Docs list usernames and roles only.
#
# A line that is a deliberate fake (a CI placeholder, a test fixture) can end with
# the marker  credential-check: allow  and is then skipped.
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
# Skip only this script itself (its patterns would match), wherever it lives in the repository,
# added to git or not yet.
self="$(cd "$(dirname "$0")" && git ls-files --full-name --cached --others -- "$(basename "$0")" | head -n 1)"
if [[ -z "$self" ]]; then
  echo "check-no-credentials: run the copy of this script inside the repository's work tree" >&2
  exit 2
fi
cd "$root"

patterns=(
  # A table with a Password column
  '^\|([^|]*\|)*[[:space:]]*pass(word|wd)[[:space:]]*\|'
  # "user@example.com / secret" sign-in pairs  credential-check: allow
  '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}[[:space:]]+/[[:space:]]+[^[:space:]/]+'
  # password: "secret", pwd = 'secret' in code or config (a quoted literal, not a variable)  credential-check: allow
  '(^|[[:space:]{,(])["'"'"']?(password|passwd|pwd|pw)["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'`][^"'"'"'`[:space:]$]{4,}["'"'"'`]'
  # A literal handed to a hashing call, alone or joined to a variable. Any quote in the first
  # argument counts (body["password"] too): it fails closed, and the allow marker covers a real exception.
  # A password field built from a variable plus a literal, or a template string
  '(bcrypt\.hash|hashPassword|hashSync)\([^,)]*["'"'"'`]'
  '(password|passwd|pwd|pw)["'"'"']?[[:space:]]*[:=][[:space:]]*([]A-Za-z0-9_.()[]+[[:space:]]*\+[[:space:]]*["'"'"'`]|["'"'"'`][^"'"'"'`]*["'"'"'`][[:space:]]*\+|`[^`]*\$\{)'
  # Known key formats
  'sk-ant-[A-Za-z0-9_-]{20,}'
  'sk-[A-Za-z0-9]{32,}'
  'AIza[0-9A-Za-z_-]{35}'
  'gh[pousr]_[A-Za-z0-9]{30,}'
  'github_pat_[A-Za-z0-9_]{30,}'
  're_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}'
  '(sr_live|cak|cop|crk)_[A-Za-z0-9_-]{20,}'
  '-----BEGIN [A-Z ]*PRIVATE KEY-----'
  # A database URL with a password in it
  '(postgres|postgresql|mysql|mongodb(\+srv)?)://[^:/[:space:]]+:[^@[:space:]]+@'
)

regex=$(IFS='|'; echo "${patterns[*]}")

# git grep exits 0 on matches and 1 on none; anything else (a bad pattern or pathspec)
# must fail the check, never pass it quietly.
search() {
  local out status=0
  out=$(git grep --untracked -n -I -i -E "$@") || status=$?
  if (( status > 1 )); then
    echo "check-no-credentials: git grep failed (exit $status)" >&2
    exit 2
  fi
  printf '%s\n' "$out"
}

# Lock files and this script are skipped; everything else git tracks or would add is checked.
found=$(search "$regex" -- . ':!package-lock.json' ':!**/package-lock.json' ':!go.sum' ":!$self")
matches=$(printf '%s\n' "$found" \
  | grep -v -i 'credential-check: allow' \
  | grep -v -E '://[^:/[:space:]]+:[^@[:space:]]+@(localhost|127\.0\.0\.1)[:/]' || true)

# In prose (Markdown and text), an unquoted "Password: secret" or "password - secret" too
prose_regex='(^|[^A-Za-z_-])(password|passwd|pwd)[*_]*([[:space:]]*[:=]|[[:space:]]+-[[:space:]])[*_`[:space:]]*[A-Za-z0-9!@#%^&*._-]{4,}'
found=$(search "$prose_regex" -- '*.md' '*.txt')
prose=$(printf '%s\n' "$found" | grep -v -i 'credential-check: allow' || true)
matches=$(printf '%s\n%s' "$matches" "$prose" | sed '/^$/d')

# git grep -I skips a file the repository's attributes mark binary (-diff, or the binary
# macro), so a `* -diff` line would hide every file. Those files are read again here as text,
# with the same exclusions and the same allow marker; a link is not followed (git grep never
# follows one). Only the file's name is shown, never its lines. A file git finds binary by its
# contents alone stays skipped.
marked=$(mktemp)
trap 'rm -f "$marked"' EXIT
if ! git ls-files -z --cached --others --exclude-standard -- ':(attr:-diff)' \
  ':!package-lock.json' ':!**/package-lock.json' ':!go.sum' ":!$self" > "$marked"; then
  echo "check-no-credentials: git ls-files failed" >&2
  exit 2
fi
lines=""
marked_lines() { # marked_lines FILE PATTERN: sets $lines to the file's matching lines, less allowed ones
  local out rc=0
  out=$(grep -a -i -E -e "$2" -- "$1" 2>/dev/null) || rc=$?
  if (( rc > 1 )); then
    echo "check-no-credentials: the search of files marked binary failed (exit $rc)" >&2
    exit 2
  fi
  lines=$(printf '%s\n' "$out" | grep -v -i 'credential-check: allow' || true)
}
while IFS= read -r -d '' f; do
  [[ -f "$f" && ! -L "$f" ]] || continue
  marked_lines "$f" "$regex"
  hit=$(printf '%s\n' "$lines" | grep -v -E '://[^:/[:space:]]+:[^@[:space:]]+@(localhost|127\.0\.0\.1)[:/]' || true)
  case $f in
    *.md | *.txt) marked_lines "$f" "$prose_regex"; hit="$hit$lines" ;;
  esac
  if [[ -n "$hit" ]]; then
    matches=$(printf '%s\n%s: matches (the file is marked binary by .gitattributes)' "$matches" "$f" | sed '/^$/d')
  fi
done < "$marked"

if [[ -n "$matches" ]]; then
  echo "Possible credentials in files git tracks or would add:"
  echo "$matches"
  echo
  echo "Move the value to an environment variable or the team's password manager."
  echo "If a line is a deliberate fake, end it with: credential-check: allow"
  exit 1
fi
echo "No credentials found in files git tracks or would add."
