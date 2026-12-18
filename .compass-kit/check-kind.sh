#!/usr/bin/env bash
# Copyright 2026 Sigma
# SPDX-License-Identifier: Apache-2.0
#
# Part of the first-party kit, which the Compass repository writes into each first-party app
# and experiment repository. Do not edit it here: take a new kit version, or open an issue in
# the Compass repository.
#
# Fails unless README.md says, within its first 30 lines, what kind of repository this is,
# and agrees with .compass-kit/KIND:
#   a first-party app:  **Kind:** first-party app   and   **Owning project:** <its name>
#   an experiment:      **Kind:** experiment, **Question:**, **Started by:**,
#                       **Started:** YYYY-MM-DD and **Review by:** YYYY-MM-DD
# Each may also be written as a list item ("- **Kind:** experiment"). Lines inside HTML
# comments or fenced code blocks do not count. The review date is after the start date and no
# more than 366 days after it. An experiment past its review date passes, with a notice: the
# date asks for the founder's decision, it does not block work. A passing experiment's last
# line gives its review date (first-party-kit/sweep.sh reads it).
# Usage: bash .compass-kit/check-kind.sh
set -uo pipefail

kitdir="$(cd -- "$(dirname -- "$0")" && pwd -L)" || exit 2
cd -- "$kitdir/.." || exit 2

problems=0
problem() {
  echo "check-kind: $1"
  problems=$((problems + 1))
}

if [ ! -f .compass-kit/KIND ]; then
  echo "check-kind: .compass-kit/KIND is missing, so the kind cannot be checked; check-kit says more."
  exit 1
fi
kind=$(cat .compass-kit/KIND) || exit 2
if [ ! -f README.md ]; then
  echo "check-kind: README.md is missing; it must open with the kind lines in .compass-kit/RULES.md."
  exit 1
fi
# The first 30 lines, without HTML comments or fenced code blocks. (A carriage return at the
# end of a line, from Windows line endings, is trimmed with the other trailing space below.)
head=$(head -n 30 README.md | awk '
  !incomment && /^( |  |   )?(```|~~~)/ { fence = !fence; next }
  fence { next }
  {
    out = ""; rest = $0
    while (rest != "") {
      if (incomment) {
        i = index(rest, "-->")
        if (i == 0) { rest = ""; break }
        rest = substr(rest, i + 3); incomment = 0
      } else {
        i = index(rest, "<!--")
        if (i == 0) { out = out rest; rest = ""; break }
        out = out substr(rest, 1, i - 1); rest = substr(rest, i + 4); incomment = 1
      }
    }
    print out
  }') || { echo "check-kind: README.md could not be read" >&2; exit 2; }

# field LABEL: sets $val to the value after "**LABEL:**" in the first 30 lines, trimmed.
# Returns 1 when the line is absent, 3 when it appears more than once.
val=""
field() {
  local matches count
  val=""
  matches=$(printf '%s\n' "$head" | grep -E "^([-*][[:space:]]+)?\\*\\*$1:\\*\\*" || true)
  count=$(printf '%s' "$matches" | grep -c '' || true)
  [ "$count" -eq 0 ] && return 1
  [ "$count" -gt 1 ] && return 3
  val=$(printf '%s\n' "$matches" | sed -E "s/^([-*][[:space:]]+)?\\*\\*$1:\\*\\*//; s/^[[:space:]]+//; s/[[:space:]]+\$//")
}

# need LABEL: sets $val, or records a problem naming the line and returns 1.
need() {
  local rc=0
  field "$1" || rc=$?
  case $rc in
    1) problem "README.md: no \"**$1:**\" line in the first 30 lines (see .compass-kit/RULES.md)"; return 1 ;;
    3) problem "README.md: \"**$1:**\" appears more than once in the first 30 lines; keep one"; return 1 ;;
  esac
  if [ -z "$val" ]; then
    problem "README.md: \"**$1:**\" has no value"
    return 1
  fi
}

# real_date VALUE: true when VALUE is a calendar date written YYYY-MM-DD.
real_date() {
  printf '%s\n' "$1" | awk -F- 'NF != 3 || $1 !~ /^[0-9][0-9][0-9][0-9]$/ || $2 !~ /^[0-9][0-9]$/ || $3 !~ /^[0-9][0-9]$/ { exit 1 }
    { y = $1 + 0; m = $2 + 0; d = $3 + 0
      split("31 28 31 30 31 30 31 31 30 31 30 31", len, " ")
      if (m == 2 && ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)) len[2] = 29
      if (m < 1 || m > 12 || d < 1 || d > len[m]) exit 1 }'
}

# days_between FROM TO: prints the days from one YYYY-MM-DD date to another (a real date each).
days_between() {
  printf '%s %s\n' "$1" "$2" | awk '
    function daynum(s,   p, y, m, d) { # days since 0000-03-01 in the proleptic Gregorian calendar
      split(s, p, "-"); y = p[1] + 0; m = p[2] + 0; d = p[3] + 0
      if (m <= 2) { y -= 1; m += 12 }
      return 365 * y + int(y / 4) - int(y / 100) + int(y / 400) + int((153 * (m - 3) + 2) / 5) + d - 1
    }
    { print daynum($2) - daynum($1) }'
}

said=""
if need Kind; then
  value=$val
  case $value in
    "first-party app") said=app ;;
    experiment) said=experiment ;;
    *) problem "README.md: \"**Kind:** $value\" is not a kind; write \"**Kind:** first-party app\" or \"**Kind:** experiment\"" ;;
  esac
fi
if [ -n "$said" ] && [ "$said" != "$kind" ]; then
  if [ "$said" = app ]; then words="first-party app"; else words=experiment; fi
  problem "README.md says \"**Kind:** $words\" but .compass-kit/KIND says $kind; the kit for an $kind was delivered. Correct the README, or ask the Compass project for the other kind of kit."
fi

case $kind in
  app)
    need "Owning project" || true
    ;;
  experiment)
    need Question || true
    need "Started by" || true
    start=""
    review=""
    if need Started; then start=$val; fi
    if need "Review by"; then review=$val; fi
    if [ -n "$start" ] && ! real_date "$start"; then
      problem "README.md: \"**Started:** $start\" is not a date written YYYY-MM-DD"
      start=""
    fi
    if [ -n "$review" ] && ! real_date "$review"; then
      problem "README.md: \"**Review by:** $review\" is not a date written YYYY-MM-DD"
      review=""
    fi
    if [ -n "$start" ] && [ -n "$review" ]; then
      span=$(days_between "$start" "$review") || span=""
      case $span in
        '' | *[!0-9-]*) problem "README.md: the days from $start to $review could not be counted" ;;
        *)
          if [ "$span" -lt 1 ]; then
            problem "README.md: the review date $review must be after the start date $start"
          elif [ "$span" -gt 366 ]; then
            problem "README.md: the review date $review is $span days after the start date $start; it must be no more than 366 days after it (extend later with a new date if needed)"
          fi
          ;;
      esac
    fi
    today=$(date -u +%Y-%m-%d) || today=""
    if [ "$problems" -eq 0 ] && [ -n "$review" ] && [ -n "$today" ] && [[ $review < $today ]]; then
      msg="This experiment is past its review date ($review): the founder decides whether it graduates, folds into an app, is extended with a new date, or retires."
      if [ "${GITHUB_ACTIONS:-}" = true ]; then echo "::notice::$msg"; else echo "check-kind: notice: $msg"; fi
    fi
    ;;
  *)
    problem ".compass-kit/KIND says \"$kind\", which is not app or experiment; check-kit says more"
    ;;
esac

if [ "$problems" -ne 0 ]; then
  echo "check-kind: $problems problem(s) found."
  exit 1
fi
if [ "$kind" = app ]; then
  echo "check-kind: README.md names a first-party app and its owning project."
else
  echo "check-kind: README.md names an experiment, its question, who started it and its dates (review by $review)."
fi
