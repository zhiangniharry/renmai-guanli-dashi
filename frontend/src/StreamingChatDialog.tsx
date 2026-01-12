import React, { useState, useEffect, useRef } from 'react';

interface User {
  username: string;
  token: string;
  is_admin: boolean;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

type FontSize = 'small' | 'medium' | 'large';
const fontSizeClasses: Record<FontSize, { base: string; sm: string; lg: string; xl: string }> = {
  small: { base: 'text-xs', sm: 'text-sm', lg: 'text-base', xl: 'text-lg' },
  medium: { base: 'text-sm', sm: 'text-base', lg: 'text-lg', xl: 'text-xl' },
  large: { base: 'text-base', sm: 'text-lg', lg: 'text-xl', xl: 'text-2xl' },
};

interface StreamProgress {
  stage: string;
  icon: string;
  progress: number;
  taskName: string;
  taskIndex: number;
  totalTasks: number;
}

interface ProgressIndicatorProps extends StreamProgress {
  darkMode: boolean;
  fontSize: FontSize;
}

function ProgressIndicator({ stage, icon, progress, taskName, taskIndex, totalTasks, darkMode, fontSize }: ProgressIndicatorProps) {
  const fs = fontSizeClasses[fontSize];
  
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl animate-slide-in ${darkMode ? 'bg-gray-800/50' : 'bg-gray-100'}`}>
      <div className="relative flex items-center justify-center">
        <span className="text-2xl animate-spin-slow">{icon}</span>
      </div>
      <div className="flex-1">
        <p className={`font-medium ${fs.sm}`}>{stage}</p>
        {taskName && (
          <p className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {taskIndex}/{totalTasks}: {taskName}
          </p>
        )}
        {progress > 0 && (
          <div className={`mt-1 h-1 rounded-full overflow-hidden ${darkMode ? 'bg-gray-700' : 'bg-gray-300'}`}>
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

interface StreamingChatDialogProps {
  user: User;
  darkMode: boolean;
  fontSize: FontSize;
  minimized: boolean;
  onMinimize: () => void;
  onClose: () => void;
  onDataUpdated?: (type: 'contacts' | 'schedule' | 'all') => void;
}

export default function StreamingChatDialog({ 
  user, darkMode, fontSize, minimized, onMinimize, onClose, onDataUpdated 
}: StreamingChatDialogProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamProgress, setStreamProgress] = useState<StreamProgress>({
    stage: '', icon: '', progress: 0, taskName: '', taskIndex: 0, totalTasks: 0
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const completedRef = useRef<boolean>(false);
  const fs = fontSizeClasses[fontSize];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await fetch(`/api/chat/history?username=${user.username}`);
        const data = await response.json();
        if (data.success && data.messages) {
          setMessages(data.messages);
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
      }
    };
    loadHistory();
  }, [user.username]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamProgress]);

  const clearHistory = async () => {
    if (!confirm('确定要清空所有聊天记录吗？')) return;
    try {
      await fetch(`/api/chat/history?username=${user.username}`, { method: 'DELETE' });
      setMessages([]);
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);
    completedRef.current = false;

    let accumulatedContent = '';
    let assistantMessageIndex = -1;

    try {
      const eventSource = new EventSource(
        `/api/chat/stream?username=${encodeURIComponent(user.username)}&message=${encodeURIComponent(userMessage)}`
      );
      eventSourceRef.current = eventSource;

      eventSource.onmessage = (event) => {
        const streamEvent = JSON.parse(event.data);
        
        switch (streamEvent.type) {
          case 'start':
          case 'analyzing':
          case 'analyzed':
          case 'executing':
          case 'generating':
            setStreamProgress({
              stage: streamEvent.data.message || '',
              icon: streamEvent.data.icon || '',
              progress: streamEvent.data.progress || 0,
              taskName: '',
              taskIndex: 0,
              totalTasks: streamEvent.data.totalTasks || 0
            });
            break;
          
          case 'task_progress':
          case 'task_complete':
            setStreamProgress(prev => ({
              ...prev,
              taskName: streamEvent.data.taskName || '',
              taskIndex: streamEvent.data.taskIndex || 0,
              totalTasks: streamEvent.data.totalTasks || prev.totalTasks,
              progress: streamEvent.data.progress || prev.progress,
              icon: streamEvent.data.icon || prev.icon
            }));
            break;
          
          case 'content_chunk':
            accumulatedContent += streamEvent.data.content || '';
            setMessages(prev => {
              const newMessages = [...prev];
              if (assistantMessageIndex === -1) {
                newMessages.push({ role: 'assistant', content: accumulatedContent });
                assistantMessageIndex = newMessages.length - 1;
              } else {
                newMessages[assistantMessageIndex].content = accumulatedContent;
              }
              return newMessages;
            });
            break;
          
          case 'complete':
            completedRef.current = true;
            setStreamProgress({
              stage: '完成',
              icon: '✅',
              progress: 100,
              taskName: '',
              taskIndex: 0,
              totalTasks: 0
            });
            setTimeout(() => {
              setLoading(false);
              setStreamProgress({ stage: '', icon: '', progress: 0, taskName: '', taskIndex: 0, totalTasks: 0 });
              eventSource.close();
              eventSourceRef.current = null;
            }, 500);
            break;
          
          case 'error':
            setMessages(prev => [...prev, { 
              role: 'assistant', 
              content: `❌ 错误: ${streamEvent.data.error}` 
            }]);
            setLoading(false);
            setStreamProgress({ stage: '', icon: '', progress: 0, taskName: '', taskIndex: 0, totalTasks: 0 });
            eventSource.close();
            eventSourceRef.current = null;
            break;
        }
      };

      eventSource.onerror = (error) => {
        console.error('SSE Error:', error);
        if (!completedRef.current) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: '❌ 连接错误，请重试'
          }]);
        }
        setLoading(false);
        setStreamProgress({ stage: '', icon: '', progress: 0, taskName: '', taskIndex: 0, totalTasks: 0 });
        eventSource.close();
        eventSourceRef.current = null;
      };

    } catch (err: any) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `❌ 错误: ${err.message}` 
      }]);
      setLoading(false);
      setStreamProgress({ stage: '', icon: '', progress: 0, taskName: '', taskIndex: 0, totalTasks: 0 });
    }
  };

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const suggestions = [
    "显示今天的任务",
    "这周应该联系谁？",
    "明天下午3点添加与张三的会议",
    "更新李四的联系状态",
  ];

  if (minimized) {
    return (
      <div className="fixed bottom-20 right-3 sm:bottom-24 sm:right-6 z-50 w-64 sm:w-80 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300">
        <div className={`flex items-center justify-between p-3 sm:p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center gap-2">
            <span className="text-lg sm:text-xl">💬</span>
            <span className={`font-medium ${fs.sm}`}>AI 助手</span>
          </div>
          <div className="flex gap-1 sm:gap-2">
            <button type="button" onClick={onMinimize} className="p-1 sm:p-1.5 rounded-lg hover:bg-gray-700">⬆️</button>
            <button type="button" onClick={onClose} className="p-1 sm:p-1.5 rounded-lg hover:bg-red-500/20 text-red-400">✕</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`fixed ${isFullscreen ? 'inset-0 z-[100]' : 'bottom-20 right-2 left-2 sm:left-auto sm:bottom-24 sm:right-6 z-50 sm:w-96 max-w-[calc(100vw-1rem)]'} ${isFullscreen ? '' : 'rounded-2xl'} shadow-2xl overflow-hidden transition-all duration-300`}>
      {/* Header */}
      <div className={`flex items-center justify-between p-3 sm:p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex items-center gap-2">
          <span className="text-lg sm:text-xl">💬</span>
          <span className={`font-medium ${fs.sm}`}>AI 助手</span>
        </div>
        <div className="flex gap-1 sm:gap-2">
          <button type="button" onClick={clearHistory} className={`p-1 sm:p-1.5 rounded-lg ${fs.base} ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`} title="清空记录">🗑️</button>
          <button type="button" onClick={() => setIsFullscreen(!isFullscreen)} className={`p-1 sm:p-1.5 rounded-lg ${fs.base} ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`} title={isFullscreen ? "退出全屏" : "全屏"}>{isFullscreen ? '⤢' : '⛶'}</button>
          <button type="button" onClick={onMinimize} className={`p-1 sm:p-1.5 rounded-lg ${fs.base} ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`} title="最小化">⬇️</button>
          <button type="button" onClick={onClose} className="p-1 sm:p-1.5 rounded-lg hover:bg-red-500/20 text-red-400" title="关闭">✕</button>
        </div>
      </div>

      {/* Messages */}
      <div className={`${isFullscreen ? 'h-[calc(100vh-7rem)] sm:h-[calc(100vh-8rem)]' : 'h-72 sm:h-96'} overflow-auto p-3 sm:p-4 ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-2">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-3">
              <span className="text-xl sm:text-2xl">🤖</span>
            </div>
            <h2 className={`${fs.sm} font-semibold mb-2`}>今天需要什么帮助？</h2>
            <p className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-3 sm:mb-4`}>试试以下建议：</p>
            <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center">
              {suggestions.map((s, i) => (
                <button key={i} type="button" onClick={() => setInput(s)} className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg border transition-all hover:scale-105 ${fs.base} ${darkMode ? 'border-gray-700 hover:border-indigo-500' : 'border-gray-200 hover:border-indigo-500'}`}>{s}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] sm:max-w-[85%] px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl ${fs.base} ${msg.role === 'user' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && streamProgress.stage && (
              <div className="flex justify-start">
                <ProgressIndicator {...streamProgress} darkMode={darkMode} fontSize={fontSize} />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className={`p-2.5 sm:p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex gap-2">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="输入消息..." className={`flex-1 px-2.5 py-2 sm:px-3 rounded-lg border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.base} ${darkMode ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-200'}`} />
          <button type="submit" disabled={loading || !input.trim()} className={`px-3 py-2 sm:px-4 rounded-lg font-medium bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50 transition-all ${fs.base}`}>发送</button>
        </div>
      </form>
    </div>
  );
}
