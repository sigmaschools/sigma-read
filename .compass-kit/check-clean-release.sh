#!/usr/bin/env bash
# Copyright 2026 Sigma
# SPDX-License-Identifier: Apache-2.0
#
# Part of the first-party kit, which the Compass repository writes into each first-party app
# and experiment repository. Do not edit it here: take a new kit version, or open an issue in
# the Compass repository.
#
# The clean-release check: no file names a real person, a competitor or internal research.
# The list of names is private. It lives only in the private Compass repository, and is never
# given to this repository or its CI. It comes from one place:
#   COMPASS_FORBIDDEN_TERMS_FILE  a path to the list, outside this repository
# An agent runs the check locally before pushing, with the list from its Compass checkout:
#   COMPASS_FORBIDDEN_TERMS_FILE=<compass checkout>/internal/forbidden-terms.txt bash .compass-kit/run-checks.sh
# and the Compass project sweeps this repository from its own side (first-party-kit/sweep.sh).
# The list's lines are "cs:<pattern>" (case-sensitive), "ci:<pattern>" (any case), "#"
# comments and blank lines. .compass-kit/check-forbidden-terms.sh searches every file with it,
# internal/ and spikes/ included, in its contents and in its path: files git tracks and files
# not yet added, but not files git ignores. This script never prints the list or any line of
# it: an error from the search is reported without its text, because the search tool quotes
# a pattern it cannot read.
# With no list, the check DID NOT RUN. Under GitHub Actions (GITHUB_ACTIONS is exactly
# "true", as GitHub sets it) that is by design: it says so in one notice and does not fail,
# unless COMPASS_KIT_REQUIRE_TERMS is 1 or true (any other value leaves it off). Anywhere else,
# where an agent runs it before pushing, a check that did not run is a FAILURE, with no way to
# turn that off. An empty list did not run either, and fails everywhere.
# Usage: bash .compass-kit/check-clean-release.sh [--skip-status N] [--not-run-status M]
#   --skip-status N     exit N instead of 0 when, under GitHub Actions, it did not run by design
#   --not-run-status M  exit M instead of 1 when it did not run and that is a failure
#   (run-checks.sh uses both, to tell the two apart from a match)
#   COMPASS_KIT_REQUIRE_TERMS=1 (or true): under GitHub Actions too, no list is a failure.
#   Any other value, or none, is off.
set -uo pipefail

skip_status=0
not_run_status=1
usage() {
  echo "usage: bash .compass-kit/check-clean-release.sh [--skip-status N] [--not-run-status M]" >&2
  echo "  COMPASS_KIT_REQUIRE_TERMS=1 or true: under GitHub Actions too, a run without the names list fails; any other value is off" >&2
  exit 2
}
while [ $# -gt 0 ]; do
  case ${2:-} in '' | *[!0-9]*) usage ;; esac
  case $1 in
    --skip-status) skip_status=$2 ;;
    --not-run-status) [ "$2" -ne 0 ] || usage; not_run_status=$2 ;;
    *) usage ;;
  esac
  shift 2
done

# The repository that holds this script, whatever folder the caller is in.
kitdir="$(cd -- "$(dirname -- "$0")" && pwd -P)" || exit 2
root="$(git -C "$kitdir" rev-parse --show-toplevel 2>/dev/null)" || { echo "check-clean-release: not inside a git work tree" >&2; exit 2; }
root="$(cd -- "$root" && pwd -P)" || exit 2
cd -- "$root" || exit 2

# Under GitHub Actions only when GITHUB_ACTIONS is exactly what GitHub sets: "false", "0" or
# any other value is a local run, where a check that did not run fails.
under_actions=0
if [ "${GITHUB_ACTIONS:-}" = true ]; then under_actions=1; fi
require_terms=0
case ${COMPASS_KIT_REQUIRE_TERMS:-} in 1 | true) require_terms=1 ;; esac

# did_not_run REASON: the check did not run, and that is a failure.
did_not_run() {
  echo "check-clean-release: ************************************************************"
  if [ "$under_actions" -eq 1 ]; then echo "::error::the clean-release check DID NOT RUN: $1."; fi
  echo "check-clean-release: the clean-release check DID NOT RUN: $1. Names, competitors and research references were not looked for, and that is a failure. Run it with COMPASS_FORBIDDEN_TERMS_FILE=<compass checkout>/internal/forbidden-terms.txt."
  echo "check-clean-release: ************************************************************"
  exit "$not_run_status"
}

if [ -z "${COMPASS_FORBIDDEN_TERMS_FILE:-}" ]; then
  if [ "$under_actions" -eq 1 ] && [ "$require_terms" -eq 0 ]; then
    echo "::notice::Clean release is not checked in this repository's CI, by design: the names list stays in the private Compass repository. Agents run this check locally before pushing, with the list from their Compass checkout, and Compass sweeps this repository from its own side."
    exit "$skip_status"
  fi
  did_not_run "no names list was given (COMPASS_FORBIDDEN_TERMS_FILE)"
fi

list=$COMPASS_FORBIDDEN_TERMS_FILE
# A link is refused: one kept outside could point at a file inside the repository.
if [ -L "$list" ]; then
  echo "check-clean-release: COMPASS_FORBIDDEN_TERMS_FILE is a symbolic link; name the list file itself, outside the repository" >&2
  exit 2
fi
if [ ! -f "$list" ] || [ ! -r "$list" ]; then
  echo "check-clean-release: COMPASS_FORBIDDEN_TERMS_FILE does not name a readable file" >&2
  exit 2
fi
# The list must live outside the repository: a file inside would be searched, and every line
# of the list printed as a match. Its folder is compared as it physically is (pwd -P), so a
# folder reached through a link counts where it really is.
listdir=$(cd -- "$(dirname -- "$list")" 2>/dev/null && pwd -P) || listdir=$root
case "$listdir/" in
  "$root/"*)
    echo "check-clean-release: COMPASS_FORBIDDEN_TERMS_FILE is inside the repository; the private list must live outside it. Move it, and do not commit it." >&2
    exit 2
    ;;
esac
case $list in /*) ;; *) list="$listdir/$(basename -- "$list")" ;; esac

# Every line must be one the search reads; a line it would skip or misread is a list that
# checks less than it seems to. Lines are named by number only.
usable=0
bad=""
n=0
cr=$(printf '\r')
while IFS= read -r line || [ -n "$line" ]; do
  n=$((n + 1))
  case $line in
    *"$cr"*) bad="$bad $n" ;;
    '' | '#'*) ;;
    cs:?* | ci:?*) usable=$((usable + 1)) ;;
    *) bad="$bad $n" ;;
  esac
done < "$list"
if [ -n "$bad" ]; then
  echo "check-clean-release: the names list has lines the check cannot read (line$bad): each must be cs:<pattern>, ci:<pattern>, a # comment or blank, with Unix line endings. Fix the list where it is kept." >&2
  exit 1
fi
if [ "$usable" -eq 0 ]; then
  did_not_run "the names list is empty"
fi

# Run the search over every path; show its matches (lines of this repository's files) and its
# advice, but never the text of an error, which may quote a pattern from the list.
rc=0
{ err=$(FORBIDDEN_TERMS_ALL_PATHS=1 bash "$kitdir/check-forbidden-terms.sh" "$list" 2>&1 >&3 3>&-); rc=$?; } 3>&1
case $rc in
  0)
    echo "check-clean-release: checked against $usable terms."
    ;;
  1)
    printf '%s\n' "$err" >&2
    exit 1
    ;;
  *)
    echo "check-clean-release: the search failed with an error (exit $rc), so the files are not known to be clean. Most likely a line of the names list is not a valid pattern: the Compass project must fix the list. The message is withheld everywhere, because it may quote the private list." >&2
    exit 1
    ;;
esac
