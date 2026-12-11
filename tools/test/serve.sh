#!/bin/bash
curl -s -o /dev/null http://localhost:8766/ || (cd "$(dirname "$0")/../.." && nohup python3 -m http.server 8766 >/dev/null 2>&1 &)
for i in $(seq 1 20); do curl -s -o /dev/null http://localhost:8766/ && exit 0; sleep 1; done
