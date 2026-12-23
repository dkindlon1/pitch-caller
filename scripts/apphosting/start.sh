#!/bin/sh
# Tests only: "localhost:PORT" inside the container reaches the same port on the machine running it (the local Supabase and
# the tests' fakes), for the ports in FORWARD_PORTS. Then the site, with the command Firebase's build tool wrote.
for p in $FORWARD_PORTS; do
  socat "TCP-LISTEN:$p,bind=127.0.0.1,fork,reuseaddr" "TCP:host.docker.internal:$p" &
done
unset FORWARD_PORTS
exec $(sed -n 's/^ *runCommand: *//p' .apphosting/bundle.yaml)
