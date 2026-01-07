#!/bin/bash

# Start the Relationship Master FastAPI service in the background
# This script should be run from the project root directory

# Use the current directory as the working directory
WORKING_DIR="$(pwd)"
echo "Using working directory: $WORKING_DIR"

# Check if main.py exists
if [ ! -f "main.py" ]; then
    echo "Error: main.py not found in $WORKING_DIR"
    exit 1
fi

# Install Python dependencies
echo "Installing Python dependencies..."
pip install fastapi uvicorn sqlite3 pydantic

# Check if uvicorn is installed
if ! command -v uvicorn &> /dev/null; then
    echo "uvicorn not found. Installing with pip..."
    pip install uvicorn[standard]
fi

# Create logs directory if it doesn't exist
mkdir -p "$WORKING_DIR/logs"

# Kill any existing process on port 8511
echo "Checking for existing processes on port 8511..."
PID=$(lsof -ti:8511 2>/dev/null || echo "")
if [ ! -z "$PID" ]; then
    echo "Stopping existing process (PID: $PID)..."
    kill -9 $PID 2>/dev/null
    sleep 2
fi

# Start the service with nohup
echo "Starting Relationship Master service on port 8511..."
nohup uvicorn main:app --host 0.0.0.0 --port 8511 > "$WORKING_DIR/logs/app.log" 2>&1 &

# Get the process ID
SERVICE_PID=$!
echo "Service started with PID: $SERVICE_PID"

# Wait a moment to check if it's running
sleep 3

# Check if the service is running
if ps -p $SERVICE_PID > /dev/null 2>&1; then
    echo "✅ Service is running successfully!"
    echo "📝 Logs are being written to: $WORKING_DIR/logs/app.log"
    echo "🌐 Access the service at: http://localhost:8511"
    echo "📋 Process ID (PID): $SERVICE_PID"
    echo "To stop the service, run: kill $SERVICE_PID"
else
    echo "❌ Service failed to start. Check $WORKING_DIR/logs/app.log for details."
    exit 1
fi

# Save PID to a file for reference
echo $SERVICE_PID > "$WORKING_DIR/service.pid"
echo "PID saved to $WORKING_DIR/service.pid"
