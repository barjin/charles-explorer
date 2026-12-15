#!/bin/bash
# Purges the database and solr indexes and re-seeds the database using the cli container

docker compose build cli
docker compose up cli

./scripts/apply-deltas.sh
