#!/bin/sh
# Measures Apple's on-device model on real lesson notes: every rewrite goes through acceptRewording,
# then read the PASS lines yourself, since a rewrite can keep every fact and still change the meaning.
# Needs a Mac with Apple Intelligence on (macOS 26+). Run from the repo root.
set -e
dir=$(mktemp -d)
npx tsx scripts/reword-eval/notes.mts "$dir"
swiftc -o "$dir/reword" scripts/reword-eval/main.swift
"$dir/reword" "$dir"
npx tsx scripts/reword-eval/judge.mts "$dir"
rm -rf "$dir"
