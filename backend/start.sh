#!/bin/sh
# One image, two roles. The ROLE environment variable picks which process runs,
# so the same build serves the API and the embedding worker.
set -e

if [ "$ROLE" = "worker" ]; then
  exec rq worker embeddings --url "$REDIS_URL" --worker-class rq.SimpleWorker
else
  exec uvicorn app.main:app --host 0.0.0.0 --port 8000
fi
