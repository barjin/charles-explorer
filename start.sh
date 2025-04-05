#!/bin/bash
docker compose up -d db solr ker memgraph

# create a session with five windows
tmux new-session -d -s session -n Solr -d "docker attach --sig-proxy=false charles-explorer-v2-solr-1"
tmux new-window -t session:1 -n Postgres -d "docker attach --sig-proxy=false charles-explorer-v2-db-1"
tmux new-window -t session:2 -n nanoker -d "docker attach --sig-proxy=false charles-explorer-v2-ker-1"
tmux new-window -t session:3 -n memgraph -d "docker attach --sig-proxy=false charles-explorer-v2-memgraph-1"
# tmux new-window -t session:3 -n memgraph -d "docker start -a memgraph"
# tmux new-window -t session:4 -n memgraph -d "docker start -a lab"
tmux new-window -t session:5 -n web -d "bash -c 'cd packages/webapp && yarn dev'"

sudo ./scripts/update_dns.sh

tmux attach -t session