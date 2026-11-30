#!/usr/bin/env bash
# Runs a hook script with a supported Node 22, switching to the .nvmrc version if needed.
root="$(cd "$(dirname "$0")/../.." && pwd)"
wanted="$(tr -d '[:space:]v' < "$root/.nvmrc")"

# Same range as package.json "engines": ^22.22.2
supported() {
  "$1" -e 'const [a, b, c] = process.versions.node.split(".").map(Number);
    process.exit(a === 22 && (b > 22 || (b === 22 && c >= 2)) ? 0 : 1)' >/dev/null 2>&1
}

if ! supported node; then
  bin="${NVM_DIR:-$HOME/.nvm}/versions/node/v$wanted/bin"
  if supported "$bin/node"; then
    PATH="$bin:$PATH"
  else
    message="The project hook needs Node $wanted. Run: nvm install $wanted"
    # A stop hook that already blocked once must not block again.
    if grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
      printf '{"systemMessage": "%s"}\n' "$message"
      exit 0
    fi
    echo "$message" >&2
    exit 2
  fi
fi

exec node "$@"
