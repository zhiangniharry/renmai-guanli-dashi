#!/bin/bash
cd /root/relationship_master_react_version
source venv/bin/activate
nohup uvicorn main:app --host 0.0.0.0 --port 8510 > server.log 2>&1 &
echo "React version started on port 8510"
