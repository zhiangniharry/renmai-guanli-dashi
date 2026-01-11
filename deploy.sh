#!/bin/bash
cd /root/test长袖善舞
echo "正在停止旧的后端服务..."
fuser -k 8515/tcp || true
mkdir -p logs
echo "正在启动新的后端服务 (端口 8515)..."
nohup ./venv/bin/python3 -m uvicorn main:app --host 0.0.0.0 --port 8515 > ./logs/backend_8515.log 2>&1 &
echo "🚀 后端部署完成！"

#!/bin/bash
# 1. 进入前端目录并构建
cd /root/test长袖善舞/frontend
npm run build

# 2. 杀掉旧的前端预览进程
pkill -f "vite preview"

# 3. 重新启动前端预览并把日志存好
nohup npx vite preview --host 0.0.0.0 --port 8516 > ../logs/frontend_8516.log 2>&1 &

echo "🚀 前端部署完成！请访问 http://49.235.104.253:8516"
