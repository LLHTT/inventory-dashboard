#!/bin/sh
# Migrate, load the synthetic data if the database is empty, then serve (ADR-0005).
set -e
cd /app/apps/api
node --import tsx src/cli/migrate.ts
node --import tsx src/cli/seed.ts --if-empty
# The API replaces this shell, so that it receives the signal to stop.
exec node --import tsx src/app/main.ts
