#!/bin/bash

docker compose --profile=app down

tmux kill-session -t session