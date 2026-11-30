---
name: design-system
description: Load the project's design-system rules. Use before any UI work in apps/web - writing or changing a component, screen, style, class name, token or the gallery.
---

# Design system

The rules are binding for all UI (constitution XIV). This skill holds no copy of them.

Before writing any UI code:

1. Read `docs/design-system/rules.md`.
2. Read `docs/design-system/README.md`, then each file it links that covers your task.
3. Follow them. Never disable or skip a check to make it pass.

After the change, run `pnpm check`. If a screen, component or token changed, also run `pnpm test:e2e` and `pnpm test:visual`. Update the approved images only for an intended change, and show them for review.
