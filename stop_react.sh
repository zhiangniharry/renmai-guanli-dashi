#!/bin/bash
echo "Stopping React version on port 8511..."
fuser -k 8511/tcp 2>/dev/null
echo "Stopped."
