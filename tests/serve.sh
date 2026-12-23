#!/bin/bash
# rebuild the test copy and restart only the server this script started
cd "$(dirname "$0")/.." && mkdir -p tests/s && cp tests/face.png tests/s/ && npx tsc --noEmit | head -20 && NEXT_PUBLIC_MQTT_URLS=ws://localhost:9001 npx next build > /tmp/build.log 2>&1 || { tail -30 /tmp/build.log; exit 1; }
[ -f /tmp/srv.pid ] && kill $(cat /tmp/srv.pid) 2>/dev/null; sleep 1
nohup node node_modules/next/dist/bin/next start -p 3000 > /tmp/srv.log 2>&1 & echo $! > /tmp/srv.pid; sleep 3; tail -1 /tmp/srv.log
# the local message relay, if it isn't running yet
(echo > /dev/tcp/localhost/9001) 2>/dev/null || { cd tests; nohup node broker.mjs > /tmp/broker.log 2>&1 & sleep 1; }
