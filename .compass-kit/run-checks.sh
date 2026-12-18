#!/usr/bin/env bash
# Copyright 2026 Sigma
# SPDX-License-Identifier: Apache-2.0
#
# Part of the first-party kit, which the Compass repository writes into each first-party app
# and experiment repository. Do not edit it here: take a new kit version, or open an issue in
# the Compass repository.
#
# Runs every kit check, in order, even when one fails, then prints one line per check and
# fails if any failed. CI runs this (.github/workflows/compass-kit.yml); so does every agent
# before it commits and pushes. The credentials and clean-release checks read every file git
# tracks and every new file it does not ignore, so they can run before a commit.
# It checks the repository that holds it, whatever folder it is called from.
# Usage: COMPASS_FORBIDDEN_TERMS_FILE=<compass checkout>/internal/forbidden-terms.txt bash .compass-kit/run-checks.sh
#   Without the names list the clean-release check DID NOT RUN. Under GitHub Actions
#   (GITHUB_ACTIONS=true, as GitHub sets it) that is by design and is reported, not failed,
#   unless COMPASS_KIT_REQUIRE_TERMS is 1 or true (any other value is off); anywhere else it is
#   a failure, and this run fails (check-clean-release.sh says more).
set -uo pipefail

kitdir="$(cd -- "$(dirname -- "$0")" && pwd -L)" || exit 2
cd -- "$kitdir/.." || exit 2
skipped=3 # check-clean-release's status when, under GitHub Actions, it did not run by design
not_run=4 # its status when it did not run and that is a failure
summary=""
failed=0
for check in check-kit check-kind check-no-credentials check-clean-release; do
  echo "== $check"
  rc=0
  if [ "$check" = check-clean-release ]; then
    bash "$kitdir/$check.sh" --skip-status "$skipped" --not-run-status "$not_run" || rc=$?
  else
    bash "$kitdir/$check.sh" || rc=$?
  fi
  if [ "$rc" -eq 0 ]; then
    line="ok: $check"
  elif [ "$check" = check-clean-release ] && [ "$rc" -eq "$skipped" ]; then
    line="DID NOT RUN: $check (not checked in this CI, by design; see above)"
  elif [ "$check" = check-clean-release ] && [ "$rc" -eq "$not_run" ]; then
    line="DID NOT RUN: $check (no usable names list): this is a failure. Run with COMPASS_FORBIDDEN_TERMS_FILE=<compass checkout>/internal/forbidden-terms.txt"
    failed=$((failed + 1))
  else
    line="FAIL: $check (exit $rc)"
    failed=$((failed + 1))
  fi
  summary="$summary$line
"
  echo
done
echo "== summary"
printf '%s' "$summary"
if [ "$failed" -ne 0 ]; then
  echo "$failed check(s) failed. Fix what they name; never edit a file the kit stamped to make one pass."
  exit 1
fi
if grep -q '^DID NOT RUN' <<<"$summary"; then
  echo "Every kit check that ran passed; clean release is not checked in this CI, by design."
else
  echo "Every kit check passed."
fi
