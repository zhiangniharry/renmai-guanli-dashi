# 流式聊天架构图

## 整体架构

```mermaid
graph TB
    subgraph "Frontend - React"
        A[用户输入] --> B[ChatDialog Component]
        B --> C[EventSource SSE Client]
        C --> D[Progress Indicator]
        C --> E[Message Display]
        D --> F[动态图标 & 进度条]
        E --> G[流式文本渲染]
    end
    
    subgraph "Backend - FastAPI"
        H[/api/chat/stream] --> I[StreamingResponse]
        I --> J[MultiAgentChatService]
        J --> K[process_message_stream]
    end
    
    subgraph "AI Processing Pipeline"
        K --> L[1. 分析意图]
        L --> M[2. 生成SQL]
        M --> N[3. 执行任务]
        N --> O[4. 生成回复]
        O --> P[5. 流式输出]
    end
    
    C -.SSE Events.-> I
    L -.Event: analyzing.-> C
    M -.Event: analyzed.-> C
    N -.Event: executing.-> C
    N -.Event: task_progress.-> C
    O -.Event: generating.-> C
    P -.Event: content_chunk.-> C
    P -.Event: complete.-> C
```

## 数据流序列图

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend API
    participant C as ChatService
    participant AI as DeepSeek API
    participant DB as SQLite

    U->>F: 输入消息
    F->>B: POST /api/chat/stream
    B->>C: process_message_stream()
    
    C->>F: Event: start 🚀
    F->>U: 显示 "开始处理..."
    
    C->>AI: 分析意图 (API Call 1)
    C->>F: Event: analyzing 🎯
    F->>U: 显示 "正在分析..." + 进度条
    
    AI-->>C: 返回 SQL 任务列表
    C->>F: Event: analyzed ✅
    F->>U: 显示 "分析完成"
    
    C->>F: Event: executing ⚙️
    F->>U: 显示 "执行 N 个任务..."
    
    loop 每个SQL任务
        C->>F: Event: task_progress 🔄
        F->>U: 显示 "任务 X/N: ..."
        C->>DB: 执行 SQL
        DB-->>C: 返回结果
        C->>F: Event: task_complete ✅
        F->>U: 显示 "任务完成"
    end
    
    C->>AI: 生成回复 (API Call 2, Stream)
    C->>F: Event: generating 💬
    F->>U: 显示 "正在生成回复..."
    
    loop 流式内容
        AI-->>C: 内容片段
        C->>F: Event: content_chunk
        F->>U: 逐字显示内容
    end
    
    C->>F: Event: complete 🎉
    F->>U: 显示 "完成" + 100%
```

## 事件流时间线

```
Time  Event Type        Icon  Progress  UI State
────────────────────────────────────────────────────────
0ms   start            🚀    0%        "开始处理..."
100ms analyzing        🎯    10%       "正在分析意图..."
                                       [旋转动画]
2s    analyzed         ✅    30%       "意图分析完成"
                                       [淡入效果]
2.1s  executing        ⚙️    40%       "正在执行 3 个任务..."
                                       [进度条动画]
2.2s  task_progress    🔄    45%       "1/3: 查询联系人"
                                       [任务指示器]
2.5s  task_complete    ✅    50%       "1/3: 完成"
2.6s  task_progress    🔄    55%       "2/3: 更新日程"
2.9s  task_complete    ✅    60%       "2/3: 完成"
3.0s  task_progress    🔄    65%       "3/3: 添加提醒"
3.3s  task_complete    ✅    70%       "3/3: 完成"
3.4s  generating       💬    75%       "正在生成回复..."
                                       [打字机效果准备]
3.5s  content_chunk    -     80%       "您好！我已经..."
3.6s  content_chunk    -     85%       "为您查询了..."
3.7s  content_chunk    -     90%       "相关信息..."
4.0s  complete         🎉    100%      "完成"
                                       [成功动画]
```

## 组件层次结构

```
ChatDialog
├── Header
│   ├── Title
│   └── Action Buttons (清空/全屏/最小化/关闭)
├── Messages Container
│   ├── Message List
│   │   ├── User Message (右对齐)
│   │   └── Assistant Message (左对齐)
│   └── Progress Indicator (流式时显示)
│       ├── Icon (动态旋转)
│       ├── Stage Text
│       ├── Task Info (可选)
│       └── Progress Bar
└── Input Form
    ├── Text Input
    └── Send Button
```

## 状态管理

```typescript
// ChatDialog 状态
interface ChatState {
  messages: ChatMessage[];           // 消息列表
  input: string;                     // 输入框内容
  loading: boolean;                  // 加载状态
  
  // 流式进度状态
  streamProgress: {
    stage: string;                   // 当前阶段
    icon: string;                    // 图标
    progress: number;                // 进度 0-100
    taskName: string;                // 任务名称
    taskIndex: number;               // 当前任务索引
    totalTasks: number;              // 总任务数
  };
  
  // SSE 连接
  eventSource: EventSource | null;   // SSE 连接对象
  accumulatedContent: string;        // 累积的回复内容
}
```

## 错误处理流程

```mermaid
graph TD
    A[SSE 连接] --> B{连接状态}
    B -->|成功| C[接收事件]
    B -->|失败| D[显示错误]
    
    C --> E{事件类型}
    E -->|error| F[显示错误消息]
    E -->|其他| G[正常处理]
    
    D --> H[自动重连?]
    H -->|是| A
    H -->|否| I[提示用户重试]
    
    F --> J[关闭连接]
    J --> I
    
    G --> K{连接断开?}
    K -->|是| H
    K -->|否| C
```

## 性能优化策略

### 1. 前端优化
- 使用 `React.memo` 包装 ProgressIndicator
- 防抖处理内容更新（每 50ms 批量更新）
- 虚拟滚动（消息超过 100 条时）
- CSS 动画使用 `transform` 和 `opacity`（GPU 加速）

### 2. 后端优化
- 并行执行独立的 SQL 任务
- 使用生成器避免内存占用
- 合理的事件发送频率（避免过于频繁）
- 连接池管理数据库连接

### 3. 网络优化
- HTTP/2 多路复用
- 压缩事件数据（gzip）
- 合理的心跳间隔
- 断线重连机制

## 关键技术点

### SSE 格式
```
data: {"type":"analyzing","data":{"message":"正在分析...","icon":"🎯"}}\n\n
data: {"type":"content_chunk","data":{"content":"您好"}}\n\n
data: {"type":"complete","data":{"progress":100}}\n\n
```

### 流式 API 调用
```python
response = client.chat.completions.create(
    model="deepseek-chat",
    messages=messages,
    stream=True  # 关键参数
)

for chunk in response:
    if chunk.choices[0].delta.content:
        yield chunk.choices[0].delta.content
```

### EventSource 使用
```typescript
const eventSource = new EventSource('/api/chat/stream?username=xxx');

eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    // 处理事件
};

eventSource.onerror = (error) => {
    // 错误处理
    eventSource.close();
};
```

## 测试场景

1. **正常流程**: 完整的分析→执行→生成流程
2. **无任务流程**: 闲聊场景，直接生成回复
3. **多任务并行**: 3+ 个 SQL 任务同时执行
4. **错误处理**: SQL 执行失败、API 超时
5. **网络中断**: 连接断开、重连机制
6. **长文本**: 超长回复的流式显示
7. **快速输入**: 连续发送多条消息

## 兼容性

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ❌ IE 11 (不支持 EventSource)

---

**架构设计完成** ✅
