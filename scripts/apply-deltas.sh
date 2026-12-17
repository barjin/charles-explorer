#!/bin/sh
# Fed through stdin, psql runs each statement on its own, so one failing correction doesn't roll back the rest

docker compose exec -T db psql -U postgres -d charles_explorer_db < ./packages/db-delta/delta.sql
