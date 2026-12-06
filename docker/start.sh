#!/bin/sh
# Migrates, then runs the queue worker beside the server. tini reaps the worker if the server exits.
set -e
bridgeboard migrate
if [ "${SEED_DEMO:-false}" = "true" ] && [ ! -f storage/.seeded ]; then
    bridgeboard db:seed && touch storage/.seeded
fi
bridgeboard queue:work --queue=default,webhooks &
exec bridgeboard serve
