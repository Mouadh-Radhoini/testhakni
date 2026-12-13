#!/usr/bin/env bash
# Execute du JavaScript mongosh sur la base locale : tools/mongo.sh 'db.users.countDocuments()'
MSYS_NO_PATHCONV=1 docker exec testhakni-mongodb mongosh testhakni --quiet --eval "$1"
