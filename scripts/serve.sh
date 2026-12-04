#!/bin/sh
# Starts the production server for local operator use. Secrets are read from the macOS login Keychain
# at start-up into this process's environment only (never written to files):
#   CLAUSEGUARD_OPERATOR_TOKEN -> CG_OPERATOR_TOKEN (operator sign-in for paid / signing actions)
#   GEMINI_API_KEY is read by the app itself from the Keychain when a check runs.
# Copy the operator token to the clipboard for the sign-in box with:
#   security find-generic-password -a "$USER" -s CLAUSEGUARD_OPERATOR_TOKEN -w | pbcopy
set -e
cd "$(dirname "$0")/.."
if command -v security >/dev/null 2>&1; then
  CG_OPERATOR_TOKEN="$(security find-generic-password -a "$USER" -s CLAUSEGUARD_OPERATOR_TOKEN -w 2>/dev/null || true)"
  export CG_OPERATOR_TOKEN
fi
export CG_NETWORK="${CG_NETWORK:-local}"
PORT="${PORT:-3210}"
exec npx next start -H 127.0.0.1 -p "$PORT"
