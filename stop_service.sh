#!/bin/bash

# Stop the Relationship Master FastAPI service

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Check for PID file
if [ -f "service.pid" ]; then
    SERVICE_PID=$(cat service.pid)
    echo "Stopping service with PID: $SERVICE_PID..."
    
    # Kill the process
    kill $SERVICE_PID 2>/dev/null
    
    # Wait for process to terminate
    sleep 2
    
    # Check if process is still running
    if ps -p $SERVICE_PID > /dev/null 2>&1; then
        echo "Process still running, forcing termination..."
        kill -9 $SERVICE_PID 2>/dev/null
    fi
    
    # Remove PID file
    rm -f service.pid
    echo "✅ Service stopped."
else
    echo "No PID file found. Checking for processes on port 8511..."
fi

# Also check for any processes on port 8511
PID=$(lsof -ti:8511 2>/dev/null)
if [ ! -z "$PID" ]; then
    echo "Found additional processes on port 8511 (PIDs: $PID). Stopping them..."
    kill -9 $PID 2>/dev/null
    echo "✅ All processes on port 8511 stopped."
else
    echo "No processes found running on port 8511."
fi
