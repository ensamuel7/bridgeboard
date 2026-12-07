#!/bin/sh
set -e
bridgeboard migrate
if [ "${SEED_DEMO:-false}" = "true" ] && [ ! -f storage/.seeded ]; then
    bridgeboard db:seed && touch storage/.seeded
fi
# serve works the queues itself; on SIGTERM it finishes the jobs it is running before it exits.
exec bridgeboard serve
