#!/bin/bash

# Start the Relationship Master FastAPI service in the background
# This script should be run from the project root directory

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Check if main.py exists
if [ ! -f "main.py" ]; then
    echo "Error: main.py not found in current directory"
    exit 1
fi

# Check if uvicorn is installed
if ! command -v uvicorn &> /dev/null; then
    echo "uvicorn not found. Installing with pip..."
    pip install uvicorn[standard]
fi

# Create logs directory if it doesn't exist
mkdir -p logs

# Kill any existing process on port 8511
echo "Checking for existing processes on port 8511..."
PID=$(lsof -ti:8511)
if [ ! -z "$PID" ]; then
    echo "Stopping existing process (PID: $PID)..."
    kill -9 $PID 2>/dev/null
    sleep 2
fi

# Start the service with nohup
echo "Starting Relationship Master service on port 8511..."
nohup uvicorn main:app --host 0.0.0.0 --port 8511 > logs/app.log 2>&1 &

# Get the process ID
SERVICE_PID=$!
echo "Service started with PID: $SERVICE_PID"

# Wait a moment to check if it's running
sleep 3

# Check if the service is running
if ps -p $SERVICE_PID > /dev/null; then
    echo "✅ Service is running successfully!"
    echo "📝 Logs are being written to: logs/app.log"
    echo "🌐 Access the service at: http://localhost:8511"
    echo "📋 Process ID (PID): $SERVICE_PID"
    echo "To stop the service, run: kill $SERVICE_PID"
else
    echo "❌ Service failed to start. Check logs/app.log for details."
    exit 1
fi

# Save PID to a file for reference
echo $SERVICE_PID > service.pid
echo "PID saved to service.pid"
