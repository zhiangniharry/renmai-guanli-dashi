# 人脉管理大师 (Relationship Master)

AI驱动的人脉智能管理平台。React + FastAPI + SQLite，单文件一键启动。

## 功能特性

- **AI智能助手** - 基于 MiniMax API 的自然语言交互，自动理解联系人意图
- **联系人管理** - 增删改查、分组管理、备注与联系计划
- **日程提醒** - 追踪下次联系时间，逾期提醒
- **多语言** - 中文 / English 界面切换
- **流式响应** - SSE实时推送，AI回复逐字显示
- **本地优先** - SQLite本地存储，数据完全自主

## 快速启动 (Windows)

双击运行 `start.bat`，然后打开浏览器访问：

```
http://localhost:8515
```

首次运行会自动创建虚拟环境并安装依赖（约1-2分钟），之后即开即用。

## 快速启动 (Linux/macOS)

```bash
chmod +x start.sh
./start.sh
```

## 项目结构

```
├── main.py              # FastAPI 后端 (端口 8515)
├── chatbot.py           # AI 多Agent服务 (MiniMax M2.7)
├── translations.py      # 多语言字典
├── start.bat           # Windows 启动脚本
├── deploy.sh           # Linux 部署脚本
├── frontend/           # React + TypeScript + Vite + Tailwind
│   └── src/
│       ├── App.tsx              # 主应用
│       ├── StreamingChatDialog.tsx  # AI聊天对话框
│       └── EmailVerificationPage.tsx
└── dist/               # 预构建静态文件 (FastAPI 直接托管)
```

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS |
| 后端 | FastAPI + uvicorn |
| AI | MiniMax API (MiniMax-M2.7 模型) |
| 数据库 | SQLite (per-user) |
| 通信 | Server-Sent Events (SSE) 流式响应 |

## 环境变量

| 变量 | 说明 |
|------|------|
| `MINIMAX_API_KEY` | MiniMax API 密钥（启动脚本已内置） |

## 开发

```bash
# 前端开发
cd frontend
npm install
npm run dev   # 开发服务器

# 后端
pip install fastapi uvicorn pydantic python-multipart openai pandas aiofiles jinja2
python main.py
```

## License

MIT
