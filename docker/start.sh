#!/bin/sh
set -e
bridgeboard migrate
if [ "${SEED_DEMO:-false}" = "true" ] && [ ! -f storage/.seeded ]; then
    bridgeboard db:seed && touch storage/.seeded
fi
# tini reaps the worker if the server exits.
bridgeboard queue:work --queue=default,webhooks &
exec bridgeboard serve
