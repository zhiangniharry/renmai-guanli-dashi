#!/bin/bash
echo "Stopping React version on port 8510..."
fuser -k 8510/tcp 2>/dev/null
echo "Stopped."
