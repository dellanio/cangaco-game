S="$1"
for N in 120 300 600 1000; do N=$N TICKS=100 node ../../40-verificacao/claude-igreja/bench-sim.cjs; done
node node_modules/vite/bin/vite.js -c vite.three.config.mts --port 5391 --strictPort > "$S/vite.log" 2>&1 & V=$!
for i in $(seq 40); do curl -s -o /dev/null http://localhost:5391/three.html && break; sleep 0.5; done
BASE=http://localhost:5391/three.html node "$S/perf-rtx.cjs"
kill $V
