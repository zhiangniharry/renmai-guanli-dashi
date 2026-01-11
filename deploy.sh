#!/bin/bash

echo "=========================================="
echo "🚀 开始部署人脉管理大师"
echo "=========================================="

# 切换到项目根目录
cd /root/test长袖善舞

# ==================== 后端部署 ====================
echo ""
echo "📦 步骤 1: 部署后端服务..."
echo "正在停止旧的后端服务 (端口 8515)..."
fuser -k 8515/tcp || true
sleep 2

echo "创建日志目录..."
mkdir -p logs

echo "正在启动新的后端服务..."
nohup ./venv/bin/python3 -m uvicorn main:app --host 0.0.0.0 --port 8515 > ./logs/backend_8515.log 2>&1 &
sleep 2

echo "✅ 后端服务已启动在端口 8515"

# ==================== 前端部署 ====================
echo ""
echo "📦 步骤 2: 构建前端..."
cd /root/test长袖善舞/frontend

echo "清理旧的构建文件..."
rm -rf dist

echo "开始构建前端 (包含新的流式聊天组件)..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ 前端构建失败！请检查错误信息"
    exit 1
fi

echo "✅ 前端构建完成"

echo ""
echo "📦 步骤 3: 部署前端服务..."
echo "正在停止旧的前端服务 (端口 8516)..."
pkill -f "vite preview" || true
sleep 2

echo "正在启动新的前端服务..."
nohup npx vite preview --host 0.0.0.0 --port 8516 > ../logs/frontend_8516.log 2>&1 &
sleep 2

echo "✅ 前端服务已启动在端口 8516"

# ==================== 部署完成 ====================
echo ""
echo "=========================================="
echo "🎉 部署完成！"
echo "=========================================="
echo ""
echo "📍 访问地址:"
echo "   前端: http://49.235.104.253:8516"
echo "   后端: http://49.235.104.253:8515"
echo ""
echo "📋 日志文件:"
echo "   后端: /root/test长袖善舞/logs/backend_8515.log"
echo "   前端: /root/test长袖善舞/logs/frontend_8516.log"
echo ""
echo "💡 查看日志命令:"
echo "   tail -f logs/backend_8515.log"
echo "   tail -f logs/frontend_8516.log"
echo ""
echo "🔄 新功能: 流式聊天已启用"
echo "   - 实时进度显示"
echo "   - 动态图标动画"
echo "   - 逐字流式输出"
echo ""
