# 修复说明

## 问题
1. SSE 端点使用了 POST 方法，但 EventSource 只支持 GET
2. 参数传递方式不正确

## 修复内容

### [`main.py`](../main.py:642)
```python
# 修改前
@app.post("/api/chat/stream")
async def chat_stream(username: str, message: ChatMessage):

# 修改后
@app.get("/api/chat/stream")
async def chat_stream(username: str, message: str):
```

**变更说明**:
- 将 POST 改为 GET（EventSource 只支持 GET）
- 将 `message: ChatMessage` 改为 `message: str`（直接从查询参数获取）

### 前端代码
[`frontend/src/StreamingChatDialog.tsx`](../frontend/src/StreamingChatDialog.tsx:95) 已经正确：
```typescript
const eventSource = new EventSource(
  `/api/chat/stream?username=${encodeURIComponent(user.username)}&message=${encodeURIComponent(userMessage)}`
);
```

## 测试步骤

1. **重启后端**
```bash
cd /root/test长袖善舞
python main.py
```

2. **重启前端**
```bash
cd frontend
npm run dev
```

3. **测试流程**
- 登录系统
- 点击聊天按钮
- 输入消息："你好"
- 观察是否显示流式进度

## 原有功能保留

原有的批处理端点 `/api/chat` (POST) 仍然保留，不影响现有功能。

## 如果还有问题

如果流式聊天仍然不工作，可以：
1. 检查浏览器控制台是否有错误
2. 检查后端日志
3. 临时切换回原有的 ChatDialog 组件

切换方法：在 [`App.tsx`](../frontend/src/App.tsx:614) 中：
```typescript
// 使用流式版本（当前）
<StreamingChatDialog ... />

// 切换回原版本
<ChatDialog ... />
```
