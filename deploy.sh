#!/bin/bash
# 1. 进入前端目录并构建
cd /root/test长袖善舞/frontend
npm run build

# 2. 杀掉旧的前端预览进程
pkill -f "vite preview"

# 3. 重新启动前端预览并把日志存好
nohup npx vite preview --host 0.0.0.0 --port 8516 > ../logs/frontend_8516.log 2>&1 &

echo "🚀 前端部署完成！请访问 http://49.235.104.253:8516"
