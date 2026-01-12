import React, { useState, useEffect, useRef } from 'react';
import StreamingChatDialog from './StreamingChatDialog';
import EmailVerificationPage from './EmailVerificationPage';

// ==================== Types ====================
interface User {
  username: string;
  token: string;
  is_admin: boolean;
  email?: string;
  email_verified?: boolean;
}

interface Contact {
  id?: number;
  name: string;
  relation: string;
  last_contact: string;
  next_contact: string | null;
  chat_history: string;
  notes: string | null;
  next_action_plan?: string | null;
  group_name?: string;
}

interface Schedule {
  id?: number;
  date: string;
  content: string;
  priority: string;
  status: string;
  repeat_type: string | null;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ==================== Font Size Context ====================
type FontSize = 'small' | 'medium' | 'large';
const fontSizeClasses: Record<FontSize, { base: string; sm: string; lg: string; xl: string }> = {
  small: { base: 'text-xs', sm: 'text-sm', lg: 'text-base', xl: 'text-lg' },
  medium: { base: 'text-sm', sm: 'text-base', lg: 'text-lg', xl: 'text-xl' },
  large: { base: 'text-base', sm: 'text-lg', lg: 'text-xl', xl: 'text-2xl' },
};

// ==================== API Helper ====================
const API_BASE = "/api";

async function api(endpoint: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!response.ok) {
    let errorMessage = 'API Error';
    try {
      const error = await response.json();
      errorMessage = error.detail || errorMessage;
    } catch {
      // If response is not JSON, use status text
      errorMessage = await response.text() || response.statusText;
    }
    throw new Error(errorMessage);
  }
  return response.json();
}

// ==================== Main App ====================
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [showLanding, setShowLanding] = useState(true);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [fontSize, setFontSize] = useState<FontSize>(() => {
    const saved = localStorage.getItem("fontSize");
    return (saved as FontSize) || "small";
  });

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      // Don't automatically set showLanding to false - let the user decide via Home button
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    localStorage.setItem("fontSize", fontSize);
  }, [fontSize]);

  useEffect(() => {
    console.log('App state:', { showLanding, user: user?.username });
  }, [showLanding, user]);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('Global error:', event.error);
    };
    const handleRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled rejection:', event.reason);
    };
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
    setShowLanding(false);
    
    // 检查用户是否有邮箱，如果没有或未验证，可以提示
    if (!userData.email || !userData.email_verified) {
      console.log('用户邮箱状态:', { email: userData.email, verified: userData.email_verified });
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
    setShowLanding(true);
  };

  const handleHome = () => {
    console.log('handleHome called');
    setShowLanding(true);
  };

  const handleGetStarted = () => {
    setShowLanding(false);
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? "bg-gray-950" : "bg-gray-50"}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? "bg-gray-950 text-white" : "bg-gray-50 text-gray-900"}`}>
      {showEmailVerification ? (
        <EmailVerificationPage
          darkMode={darkMode}
          fontSize={fontSize}
          onBack={() => setShowEmailVerification(false)}
          onHome={() => {
            setShowEmailVerification(false);
            setShowLanding(true);
          }}
        />
      ) : showLanding ? (
        <LandingPage
          onGetStarted={handleGetStarted}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
        />
      ) : user ? (
        <Dashboard
          user={user}
          onLogout={handleLogout}
          onHome={handleHome}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          fontSize={fontSize}
          setFontSize={setFontSize}
          onShowEmailVerification={() => setShowEmailVerification(true)}
        />
      ) : (
        <AuthPage
          onLogin={handleLogin}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          fontSize={fontSize}
          onBack={() => { console.log('onBack called'); setShowLanding(true); }}
          onHome={handleHome}
          onShowEmailVerification={() => setShowEmailVerification(true)}
        />
      )}
    </div>
  );
}

// ==================== Landing Page ====================
function LandingPage({ onGetStarted, darkMode, }: { onGetStarted: () => void; darkMode: boolean; setDarkMode: (v: boolean) => void }) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [showChineseManual, setShowChineseManual] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen overflow-hidden relative">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute w-[800px] h-[800px] rounded-full opacity-30 blur-3xl transition-all duration-1000"
          style={{
            background: "radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)",
            left: mousePosition.x * 0.02 - 400,
            top: mousePosition.y * 0.02 - 400,
          }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-4 sm:p-6 lg:px-12">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <span className="text-xl sm:text-2xl">🤝</span>
          </div>
          <span className="font-bold text-base sm:text-xl bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            人脉管理大师
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <button onClick={() => setShowChineseManual(true)} className={`px-3 py-2 sm:px-5 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base font-medium transition-all duration-300 ${darkMode ? "bg-gray-800/50 text-gray-200" : "bg-white/50 text-gray-800"} backdrop-blur-sm`}>
            手册
          </button>
          <button onClick={onGetStarted} className="px-4 py-2 sm:px-6 sm:py-3 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-indigo-500/30 hover:scale-105 transition-all">
            登录
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center justify-center px-4 sm:px-6 pt-8 sm:pt-12 lg:pt-20">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 mb-6 sm:mb-8">
          <span className="text-xs sm:text-sm text-indigo-300">长袖善舞，多钱善贾 —— 范蠡</span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-black text-center mb-4 sm:mb-6 leading-tight">
          <span className="block bg-gradient-to-r from-white via-indigo-200 to-white bg-clip-text text-transparent">
            你的人脉
          </span>
          <span className="block bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            价值千万
          </span>
        </h1>

        <div className="max-w-3xl text-center mb-8 sm:mb-12 space-y-4 sm:space-y-6 px-2">
          <p className="text-base sm:text-xl text-gray-300 leading-relaxed italic">
            "忙碌不是疏远的借口，却是生疏的开始。"
          </p>
          <p className="text-sm sm:text-lg text-gray-400 leading-relaxed hidden sm:block">
            在这个快节奏的时代，我们总是在奔跑，却常常弄丢了那些曾经并肩的人。<br/>
            两年不联系的朋友，再见已是路人。那些本该深耕的资源，在沉默中悄然枯萎。
          </p>
          <p className="text-base sm:text-xl text-white font-medium">
            人到用时方恨少，莫等闲。
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-12 sm:mb-20 w-full sm:w-auto px-4 sm:px-0">
          <button onClick={onGetStarted} className="px-6 py-3 sm:px-10 sm:py-5 rounded-xl sm:rounded-2xl font-bold text-base sm:text-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-2xl shadow-indigo-500/40 hover:scale-105 transition-all">
            开启社交资产管理
          </button>
        </div>

        {/* Features */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 max-w-7xl w-full px-2 sm:px-6 mb-12 sm:mb-20">
          {[
            { icon: "📜", title: "商圣智慧", desc: "效法范蠡，将社交转化为持久资产。" },
            { icon: "🧠", title: "AI 记忆", desc: "AI 帮你记录每一次深度交流。" },
            { icon: "⏰", title: "温情提醒", desc: "在最恰当的时间送去问候。" },
            { icon: "📈", title: "关系洞察", desc: "发现被忽略的千万价值。" }
          ].map((f, i) => (
            <div key={i} className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-gray-900/50 border border-gray-800 backdrop-blur-sm hover:border-indigo-500/50 transition-all">
              <div className="text-2xl sm:text-4xl mb-2 sm:mb-4">{f.icon}</div>
              <h3 className="text-sm sm:text-xl font-bold mb-1 sm:mb-2 text-white">{f.title}</h3>
              <p className="text-xs sm:text-base text-gray-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {showChineseManual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-3xl p-8 shadow-2xl">
            <button onClick={() => setShowChineseManual(false)} className="absolute top-6 right-6 text-gray-400 hover:text-white text-2xl">✕</button>
            <h2 className="text-3xl font-bold mb-6 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">📖 用户手册</h2>
            <div className="space-y-6 text-gray-300 overflow-y-auto max-h-[60vh] pr-4">
              <section>
                <h3 className="text-xl font-bold text-white mb-2">1. 快速开始</h3>
                <p>点击“登录”进入系统。如果您是第一次使用，系统会自动为您创建环境。</p>
              </section>
              <section>
                <h3 className="text-xl font-bold text-white mb-2">2. 关系管理</h3>
                <p>在“联系人”页面添加您的重要人脉。记录他们的喜好、职业以及你们的过往互动。</p>
              </section>
              <section>
                <h3 className="text-xl font-bold text-white mb-2">3. 智能分析</h3>
                <p>利用 AI 对话功能，您可以询问：“我该如何跟张总进一步沟通？”AI 会根据记录给出建议。</p>
              </section>
              <section>
                <h3 className="text-xl font-bold text-white mb-2">4. 提醒功能</h3>
                <p>在“日程”中查看待办。系统会根据您的设置，在关系即将生疏时提醒您进行问候。</p>
              </section>
            </div>
            <button onClick={() => setShowChineseManual(false)} className="w-full mt-8 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all">
              明白了，开始使用
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
// ==================== Auth Page ====================
function AuthPage({ onLogin, darkMode, setDarkMode, fontSize, onBack, onHome, onShowEmailVerification }: { onLogin: (user: User) => void; darkMode: boolean; setDarkMode: (v: boolean) => void; fontSize: FontSize; onBack: () => void; onHome: () => void; onShowEmailVerification: () => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const fs = fontSizeClasses[fontSize];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const data = await api('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        onLogin({
          username: data.username,
          token: data.token,
          is_admin: data.is_admin,
          email: data.email,
          email_verified: data.email_verified
        });
      } else {
        // 新用户注册，需要邮箱
        if (!email.trim()) {
          throw new Error('请填写邮箱地址');
        }
        const data = await api('/auth/register-with-email', {
          method: 'POST',
          body: JSON.stringify({ username, password, email }),
        });
        setIsLogin(true);
        setError('注册成功！请检查您的邮箱以完成验证。');
        // 清空表单
        setUsername('');
        setPassword('');
        setEmail('');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotPasswordEmail.trim()) {
      setError('请填写邮箱地址');
      return;
    }

    setForgotPasswordLoading(true);
    setError('');

    try {
      await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotPasswordEmail }),
      });
      setForgotPasswordSuccess(true);
      setError('密码重置邮件已发送，请检查您的邮箱。');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute w-[600px] h-[600px] rounded-full opacity-20 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)',
            left: -200,
            top: -200,
          }}
        />
        <div 
          className="absolute w-[400px] h-[400px] rounded-full opacity-20 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(168,85,247,0.4) 0%, transparent 70%)',
            right: -100,
            bottom: -100,
          }}
        />
      </div>

      {/* Back Button, Home Button & Theme Toggle */}
      <div className="absolute top-6 left-6 z-20 flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className={`p-3 rounded-xl cursor-pointer transition-all duration-300 flex items-center gap-2 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-sm">返回</span>
        </button>
        <button
          type="button"
          onClick={onHome}
          className={`p-3 rounded-xl cursor-pointer transition-all duration-300 flex items-center gap-2 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span className="text-sm">主页</span>
        </button>
      </div>
      <div className="absolute top-6 right-6 z-20 flex gap-3">
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className={`p-3 rounded-xl transition-all duration-300 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 relative z-10">
        <div className={`w-full max-w-md ${darkMode ? 'bg-gray-900/80' : 'bg-white/80'} backdrop-blur-xl rounded-3xl p-8 shadow-2xl border ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 mb-4 shadow-lg shadow-indigo-500/30">
              <span className="text-3xl">🤝</span>
            </div>
            <h1 className={`${fs.xl} font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent`}>
              人脉管理大师
            </h1>
            <p className={`mt-2 ${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              AI-Powered Relationship Management
            </p>
          </div>

          {/* Tabs */}
          <div className={`flex rounded-xl p-1 mb-6 ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 rounded-lg font-medium transition-all duration-300 ${fs.sm} ${isLogin ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg' : ''}`}
            >
              登录
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 rounded-lg font-medium transition-all duration-300 ${fs.sm} ${!isLogin ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg' : ''}`}
            >
              注册
            </button>
          </div>

          {/* Forgot Password Form */}
          {showForgotPassword ? (
            <div className="space-y-4">
              <div className="text-center mb-4">
                <h2 className={`${fs.lg} font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>忘记密码</h2>
                <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  输入您的邮箱地址，我们将发送密码重置链接
                </p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className={`block ${fs.sm} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    邮箱地址
                  </label>
                  <input
                    type="email"
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                    placeholder="请输入您的邮箱地址"
                    required
                  />
                </div>

                {error && (
                  <div className={`p-3 rounded-xl ${fs.sm} ${error.includes('成功') || error.includes('发送') ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {error}
                  </div>
                )}

                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={forgotPasswordLoading}
                    className={`w-full py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 ${fs.sm}`}
                  >
                    {forgotPasswordLoading ? '发送中...' : '发送重置链接'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setError('');
                      setForgotPasswordSuccess(false);
                    }}
                    className={`w-full py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'} transition-all duration-300`}
                  >
                    返回登录
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* Login/Register Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={`block ${fs.sm} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  {isLogin ? '用户名 / 邮箱' : '用户名'}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                  placeholder={isLogin ? '请输入用户名或邮箱' : '请输入用户名'}
                  required
                />
              </div>

              {!isLogin && (
                <div>
                  <label className={`block ${fs.sm} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    邮箱地址 *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                    placeholder="请输入邮箱地址"
                    required={!isLogin}
                  />
                </div>
              )}

              <div>
                <label className={`block ${fs.sm} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  密码
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                  placeholder="请输入密码"
                  required
                />
              </div>

              {isLogin && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className={`${fs.base} text-indigo-400 hover:text-indigo-300 transition-colors`}
                  >
                    忘记密码？
                  </button>
                </div>
              )}

              {error && (
                <div className={`p-3 rounded-xl ${fs.sm} ${error.includes('成功') || error.includes('发送') ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 ${fs.sm}`}
              >
                {loading ? '加载中...' : isLogin ? '登录' : '创建账户'}
              </button>

              {/* Email Verification Link */}
              {isLogin && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={onShowEmailVerification}
                    className={`${fs.base} text-indigo-400 hover:text-indigo-300 transition-colors`}
                  >
                    需要验证邮箱？
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== Dashboard ====================
function Dashboard({ user, onLogout, onHome, darkMode, setDarkMode, fontSize, setFontSize, onShowEmailVerification }: { user: User; onLogout: () => void; onHome: () => void; darkMode: boolean; setDarkMode: (v: boolean) => void; fontSize: FontSize; setFontSize: (v: FontSize) => void; onShowEmailVerification: () => void }) {
  const [activeTab, setActiveTab] = useState<'contacts' | 'schedule' | 'admin'>('contacts');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMinimized, setChatMinimized] = useState(false);
  const [refreshKey, setRefreshKey] = useState({ contacts: 0, schedule: 0 });
  const [emailStatus, setEmailStatus] = useState({ email: user.email, verified: user.email_verified });
  const fs = fontSizeClasses[fontSize];

  // 获取最新的邮箱状态
  useEffect(() => {
    const checkEmailStatus = async () => {
      try {
        const data = await api(`/auth/check-email-status?username=${user.username}`);
        setEmailStatus({ email: data.email, verified: data.email_verified });
        // 更新 localStorage 中的用户信息
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const userData = JSON.parse(savedUser);
          userData.email = data.email;
          userData.email_verified = data.email_verified;
          localStorage.setItem('user', JSON.stringify(userData));
        }
      } catch (err) {
        console.error('Failed to check email status:', err);
      }
    };
    checkEmailStatus();
  }, [user.username]);

  const tabs = [
    { id: 'contacts', label: '联系人', icon: '👥' },
    { id: 'schedule', label: '日程', icon: '📅' },
    ...(user.is_admin ? [{ id: 'admin', label: '管理', icon: '⚙️' }] : []),
  ];

  // 刷新数据函数
  const refreshData = (type: 'contacts' | 'schedule' | 'all') => {
    if (type === 'contacts' || type === 'all') {
      setRefreshKey(prev => ({ ...prev, contacts: prev.contacts + 1 }));
    }
    if (type === 'schedule' || type === 'all') {
      setRefreshKey(prev => ({ ...prev, schedule: prev.schedule + 1 }));
    }
  };

  return (
    <div className="flex h-screen">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${darkMode ? 'bg-gray-900' : 'bg-white'} border-r ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
        <div className="flex flex-col h-full p-6">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <span className="text-xl">🤝</span>
            </div>
            <span className={`font-bold ${fs.lg}`}>人脉管理大师</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === tab.id ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30' : darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
              >
                <span className="text-xl">{tab.icon}</span>
                <span className={`font-medium ${fs.sm}`}>{tab.label}</span>
              </button>
            ))}
          </nav>

          {/* User Info */}
          <div className={`p-4 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold">
                {user.username[0].toUpperCase()}
              </div>
              <div>
                <div className={`font-medium ${fs.sm}`}>{user.username}</div>
                <div className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {user.is_admin ? 'Administrator' : 'User'}
                </div>
                {/* Email Status */}
                {emailStatus.email ? (
                  <div className={`mt-1 flex items-center gap-1 ${fs.base} ${emailStatus.verified ? 'text-green-400' : 'text-yellow-400'}`}>
                    <span>{emailStatus.verified ? '✅' : '⚠️'}</span>
                    <span>{emailStatus.email}</span>
                    {!emailStatus.verified && (
                      <button
                        onClick={onShowEmailVerification}
                        className="text-indigo-400 hover:text-indigo-300 ml-1"
                      >
                        (验证)
                      </button>
                    )}
                  </div>
                ) : (
                  <div className={`mt-1 ${fs.base} text-yellow-400`}>
                    <button
                      onClick={onShowEmailVerification}
                      className="flex items-center gap-1 hover:text-yellow-300"
                    >
                      <span>⚠️</span>
                      <span>未绑定邮箱</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
            {/* Font Size Selector */}
            <div className="flex gap-1 mb-2">
              {(['small', 'medium', 'large'] as const).map(size => (
                <button
                  key={size}
                  onClick={() => setFontSize(size)}
                  className={`flex-1 py-1.5 rounded-lg text-xs transition-all ${fontSize === size ? 'bg-indigo-500 text-white' : darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}
                >
                  {size === 'small' ? 'A-' : size === 'medium' ? 'A' : 'A+'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button
                onClick={onHome}
                className={`py-2 rounded-lg ${fs.base} transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}
              >
                🏠 主页
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`py-2 rounded-lg ${fs.base} transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
            </div>
            {/* 刷新按钮 */}
            <div className="grid grid-cols-2 gap-2 mb-2">
              <button
                onClick={() => refreshData('contacts')}
                className={`py-2 rounded-lg ${fs.base} transition-all ${darkMode ? 'bg-blue-700 hover:bg-blue-600' : 'bg-blue-100 hover:bg-blue-200'}`}
              >
                🔄 刷新联系人
              </button>
              <button
                onClick={() => refreshData('schedule')}
                className={`py-2 rounded-lg ${fs.base} transition-all ${darkMode ? 'bg-green-700 hover:bg-green-600' : 'bg-green-100 hover:bg-green-200'}`}
              >
                🔄 刷新日程
              </button>
            </div>
            <button
              onClick={onLogout}
              className={`w-full py-2 rounded-lg ${fs.base} bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all`}
            >
              退出登录
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className={`lg:hidden flex items-center justify-between p-4 border-b ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-gray-800">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className={`font-bold ${fs.sm}`}>{tabs.find(t => t.id === activeTab)?.label}</span>
          <button
            onClick={onHome}
            className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'} transition-all`}
            title="Home"
          >
            🏠
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'contacts' && (
            <ContactsPanel 
              key={`contacts-${refreshKey.contacts}`}
              user={user} 
              darkMode={darkMode} 
              fontSize={fontSize} 
            />
          )}
          {activeTab === 'schedule' && (
            <SchedulePanel 
              key={`schedule-${refreshKey.schedule}`}
              user={user} 
              darkMode={darkMode} 
              fontSize={fontSize} 
            />
          )}
          {activeTab === 'admin' && user.is_admin && <AdminPanel user={user} darkMode={darkMode} fontSize={fontSize} />}
        </div>
      </main>

      {/* Floating Chat Button */}
      <button
        onClick={() => setChatOpen(true)}
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110 ${darkMode ? 'bg-gradient-to-br from-indigo-500 to-purple-600' : 'bg-gradient-to-br from-indigo-400 to-purple-500'}`}
      >
        <span className="text-xl sm:text-2xl">💬</span>
      </button>

      {/* Chat Dialog */}
      {chatOpen && (
        <StreamingChatDialog
          user={user}
          darkMode={darkMode}
          fontSize={fontSize}
          minimized={chatMinimized}
          onMinimize={() => setChatMinimized(!chatMinimized)}
          onClose={() => setChatOpen(false)}
          onDataUpdated={refreshData}
        />
      )}
    </div>
  );
}

// ==================== Chat Dialog ====================
function ChatDialog({ user, darkMode, fontSize, minimized, onMinimize, onClose, onDataUpdated }: { 
  user: User; 
  darkMode: boolean; 
  fontSize: FontSize; 
  minimized: boolean; 
  onMinimize: () => void; 
  onClose: () => void;
  onDataUpdated?: (type: 'contacts' | 'schedule' | 'all') => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false); // 新增：全屏状态
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fs = fontSizeClasses[fontSize];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 加载聊天历史记录
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await api(`/chat/history?username=${user.username}`);
        if (data.success && data.messages) {
          setMessages(data.messages);
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
      } finally {
        setHistoryLoaded(true);
      }
    };
    loadHistory();
  }, [user.username]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 清空聊天记录
  const clearHistory = async () => {
    if (!confirm('确定要清空所有聊天记录吗？')) return;
    try {
      await api(`/chat/history?username=${user.username}`, { method: 'DELETE' });
      setMessages([]);
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  };

  // 切换全屏函数
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const data = await api(`/chat?username=${user.username}`, {
        method: 'POST',
        body: JSON.stringify({ message: userMessage }),
      });
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
      
      // 检查聊天回复是否包含数据库更新操作
      // 如果回复中包含"操作成功"、"更新"、"添加"、"删除"等关键词，刷新相关数据
      const responseText = data.response.toLowerCase();
      const updateKeywords = ['操作成功', '更新', '添加', '删除', '修改', '完成', '成功', '✅', '⚙️'];
      const hasUpdate = updateKeywords.some(keyword => 
        responseText.includes(keyword.toLowerCase())
      );
      
      if (hasUpdate) {
        // 显示刷新提示
        console.log('检测到数据库更新，可能需要刷新页面数据');
        // 在实际应用中，这里可以触发数据刷新
        // 由于组件结构，我们无法直接刷新ContactsPanel和SchedulePanel的数据
        // 所以添加一个提示让用户知道需要刷新
        setTimeout(() => {
          // 添加一个临时消息提示用户刷新
          const refreshMessage = "💡 检测到数据库更新，请手动刷新联系人/日程列表以查看最新数据。";
          if (!messages.some(msg => msg.content.includes(refreshMessage))) {
            setMessages(prev => [...prev, { 
              role: 'assistant', 
              content: refreshMessage 
            }]);
          }
        }, 500);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    "显示今天的任务",
    "这周应该联系谁？",
    "明天下午3点添加与张三的会议",
    "更新李四的联系状态",
  ];

  if (minimized) {
    return (
      <div className="fixed bottom-24 right-6 z-50 w-80 rounded-2xl shadow-2xl overflow-hidden transition-all duration-300">
        <div className={`flex items-center justify-between p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center gap-2">
            <span className="text-xl">💬</span>
            <span className={`font-medium ${fs.sm}`}>AI 助手</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onMinimize}
              className="p-1.5 rounded-lg hover:bg-gray-700"
            >
              ⬆️
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
            >
              ✕
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`fixed ${isFullscreen ? 'inset-0 z-[100]' : 'bottom-24 right-6 z-50 w-80 sm:w-96'} rounded-2xl shadow-2xl overflow-hidden transition-all duration-300`}>
      {/* Header */}
      <div className={`flex items-center justify-between p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex items-center gap-2">
          <span className="text-xl">💬</span>
          <span className={`font-medium ${fs.sm}`}>AI 助手</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={clearHistory}
            className={`p-1.5 rounded-lg ${fs.base} ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
            title="清空记录"
          >
            🗑️
          </button>
          {/* 新增：全屏按钮 */}
          <button
            onClick={toggleFullscreen}
            className={`p-1.5 rounded-lg ${fs.base} ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
            title={isFullscreen ? "退出全屏" : "全屏"}
          >
            {isFullscreen ? '⤢' : '⛶'}
          </button>
          <button
            onClick={onMinimize}
            className={`p-1.5 rounded-lg ${fs.base} ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
            title="最小化"
          >
            ⬇️
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
            title="关闭"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className={`${isFullscreen ? 'h-[calc(100vh-8rem)]' : 'h-96'} overflow-auto p-4 ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-3">
              <span className="text-2xl">🤖</span>
            </div>
            <h2 className={`${fs.sm} font-semibold mb-2`}>今天需要什么帮助？</h2>
            <p className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-4`}>
              试试以下建议：
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => setInput(s)}
                  className={`px-3 py-1.5 rounded-lg border transition-all hover:scale-105 ${fs.base} ${darkMode ? 'border-gray-700 hover:border-indigo-500' : 'border-gray-200 hover:border-indigo-500'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] px-3 py-2 rounded-2xl ${fs.base} ${msg.role === 'user' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className={`px-3 py-2 rounded-2xl ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className={`p-4 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入消息..."
            className={`flex-1 px-3 py-2 rounded-lg border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.base} ${darkMode ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-gray-200'}`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className={`px-4 py-2 rounded-lg font-medium bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50 transition-all ${fs.base}`}
          >
            发送
          </button>
        </div>
      </form>
    </div>
  );
}

// ==================== Chat Panel ====================
function ChatPanel({ user, darkMode, fontSize, onDataUpdated }: { user: User; darkMode: boolean; fontSize: FontSize; onDataUpdated?: (type: 'contacts' | 'schedule' | 'all') => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fs = fontSizeClasses[fontSize];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 加载聊天历史记录
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await api(`/chat/history?username=${user.username}`);
        if (data.success && data.messages) {
          setMessages(data.messages);
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
      } finally {
        setHistoryLoaded(true);
      }
    };
    loadHistory();
  }, [user.username]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 清空聊天记录
  const clearHistory = async () => {
    if (!confirm('确定要清空所有聊天记录吗？')) return;
    try {
      await api(`/chat/history?username=${user.username}`, { method: 'DELETE' });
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

    try {
      const data = await api(`/chat?username=${user.username}`, {
        method: 'POST',
        body: JSON.stringify({ message: userMessage }),
      });
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
      
      // 检查聊天回复是否包含数据库更新操作
      const responseText = data.response.toLowerCase();
      const updateKeywords = ['操作成功', '更新', '添加', '删除', '修改', '完成', '成功', '✅', '⚙️', 'write', 'insert', 'update', 'delete'];
      const hasUpdate = updateKeywords.some(keyword => 
        responseText.includes(keyword.toLowerCase())
      );
      
      if (hasUpdate && onDataUpdated) {
        // 根据回复内容判断更新了哪种数据
        if (responseText.includes('contact') || responseText.includes('联系人')) {
          onDataUpdated('contacts');
        } else if (responseText.includes('schedule') || responseText.includes('日程') || responseText.includes('任务')) {
          onDataUpdated('schedule');
        } else {
          onDataUpdated('all');
        }
        
        // 添加提示消息
        setTimeout(() => {
          setMessages(prev => [...prev, { 
            role: 'assistant', 
            content: "🔄 已自动刷新相关数据，请查看更新后的列表。" 
          }]);
        }, 300);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    "显示今天的任务",
    "这周应该联系谁？",
    "明天下午3点添加与张三的会议",
    "更新李四的联系状态",
  ];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className={`${fs.xl} font-bold mb-1`}>AI 助手</h1>
          <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            用自然语言管理您的人际关系
          </p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            className={`px-3 py-1.5 rounded-lg text-sm transition-all ${darkMode ? 'bg-gray-800 hover:bg-red-900/50 text-gray-400 hover:text-red-400' : 'bg-gray-100 hover:bg-red-100 text-gray-500 hover:text-red-500'}`}
          >
            🗑️ 清空记录
          </button>
        )}
      </div>

      {/* Messages */}
      <div className={`flex-1 overflow-auto rounded-2xl border p-4 mb-4 ${darkMode ? 'bg-gray-900/50 border-gray-800' : 'bg-white border-gray-200'}`}>
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-4">
              <span className="text-3xl">🤖</span>
            </div>
            <h2 className={`${fs.lg} font-semibold mb-2`}>今天需要什么帮助？</h2>
            <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-6`}>
              试试以下建议：
            </p>
            <div className="flex flex-wrap gap-2 justify-center max-w-md">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => setInput(s)}
                  className={`px-4 py-2 rounded-xl border transition-all hover:scale-105 ${fs.sm} ${darkMode ? 'border-gray-700 hover:border-indigo-500' : 'border-gray-200 hover:border-indigo-500'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-4 py-3 rounded-2xl ${fs.sm} ${msg.role === 'user' ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className={`px-4 py-3 rounded-2xl ${darkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入消息..."
          className={`flex-1 px-4 py-3 rounded-xl border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.sm} ${darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200'}`}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className={`px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50 transition-all hover:shadow-lg hover:shadow-indigo-500/25 ${fs.sm}`}
        >
          发送
        </button>
      </form>
    </div>
  );
}

// ==================== Contacts Panel ====================
function ContactsPanel({ user, darkMode, fontSize }: { user: User; darkMode: boolean; fontSize: FontSize }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const fs = fontSizeClasses[fontSize];

  const fetchContacts = async () => {
    try {
      const data = await api(`/contacts?username=${user.username}`);
      setContacts(data.contacts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const filteredContacts = contacts.filter(c => {
    const nameMatch = c.name.toLowerCase().includes(search.toLowerCase());
    const relationMatch = c.relation ? c.relation.toLowerCase().includes(search.toLowerCase()) : false;
    const matchesSearch = nameMatch || relationMatch;
    
    const matchesGroup = selectedGroup === 'all' ||
      (c.relation || '') === selectedGroup ||
      (!c.relation && selectedGroup === '未分组');
    return matchesSearch && matchesGroup;
  });

  const groups = [...new Set(contacts.map(c => c.relation || '未分组').filter(Boolean))];

  const handleSave = async (contact: Contact) => {
    try {
      if (contact.id) {
        await api(`/contacts/${contact.id}?username=${user.username}`, {
          method: 'PUT',
          body: JSON.stringify(contact),
        });
      } else {
        await api(`/contacts?username=${user.username}`, {
          method: 'POST',
          body: JSON.stringify(contact),
        });
      }
      setShowModal(false);
      setEditingContact(null);
      fetchContacts();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    try {
      await api(`/contacts/${id}?username=${user.username}`, { method: 'DELETE' });
      fetchContacts();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className={`${fs.xl} font-bold mb-1`}>联系人</h1>
          <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            共 {contacts.length} 个联系人
          </p>
        </div>
        <button
          onClick={() => { setEditingContact(null); setShowModal(true); }}
          className={`px-4 py-2 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all hover:scale-105 ${fs.sm}`}
        >
          + 添加联系人
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索联系人..."
          className={`flex-1 px-4 py-2.5 rounded-xl border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.sm} ${darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200'}`}
        />
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className={`px-4 py-2.5 rounded-xl border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.sm} ${darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200'}`}
        >
          <option value="all">全部分组</option>
          {groups.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {/* Contacts Grid */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : contacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <span className="text-5xl mb-4">👥</span>
            <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>未找到联系人</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredContacts.map(contact => (
              <div
                key={contact.id}
                className={`p-4 rounded-2xl border transition-all hover:scale-[1.02] cursor-pointer ${darkMode ? 'bg-gray-900/50 border-gray-800 hover:border-indigo-500/50' : 'bg-white border-gray-200 hover:border-indigo-500'}`}
                onClick={() => { setEditingContact(contact); setShowModal(true); }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white text-lg">
                      {contact.name[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className={`font-semibold ${fs.sm}`}>{contact.name}</h3>
                      <p className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{contact.relation || '未分组'}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(contact.id!); }}
                    className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-all"
                  >
                    🗑️
                  </button>
                </div>
                <div className={`${fs.base} space-y-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  {contact.last_contact && contact.last_contact.trim() && <p>上次联系: {contact.last_contact}</p>}
                  {contact.next_contact && typeof contact.next_contact === 'string' && contact.next_contact.trim() && <p>下次联系: {contact.next_contact}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <ContactModal
          contact={editingContact}
          darkMode={darkMode}
          fontSize={fontSize}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditingContact(null); }}
        />
      )}
    </div>
  );
}

// ==================== Contact Modal ====================
function ContactModal({ contact, darkMode, fontSize, onSave, onClose }: { contact: Contact | null; darkMode: boolean; fontSize: FontSize; onSave: (c: Contact) => void; onClose: () => void }) {
  const [form, setForm] = useState<Contact>(contact || {
    name: '', relation: '', last_contact: '', next_contact: '', chat_history: '', notes: ''
  });
  const [showChatHistory, setShowChatHistory] = useState(false);
  const fs = fontSizeClasses[fontSize];

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
        <div className={`w-full max-w-lg rounded-2xl p-4 sm:p-6 my-4 ${darkMode ? 'bg-gray-900' : 'bg-white'} max-h-[90vh] overflow-y-auto`}>
          {/* Header with chat history button */}
          <div className="flex items-center justify-between mb-4">
            <h2 className={`${fs.lg} font-bold`}>{contact ? '编辑联系人' : '添加联系人'}</h2>
            {form.chat_history && (
              <button
                type="button"
                onClick={() => setShowChatHistory(true)}
                className={`px-3 py-1.5 rounded-lg ${fs.sm} flex items-center gap-2 ${darkMode ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30' : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'}`}
              >
                <span>📜</span>
                <span>查看聊天记录</span>
              </button>
            )}
          </div>
          
          <div className="space-y-3 sm:space-y-4">
            {/* Name */}
            <div>
              <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                姓名 *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="输入姓名"
                className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                required
              />
            </div>

            {/* Group/Relation */}
            <div>
              <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                分组 / 关系
              </label>
              <input
                type="text"
                value={form.relation}
                onChange={(e) => setForm({ ...form, relation: e.target.value })}
                placeholder="例如：家人、同事、朋友、投资人"
                className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
              />
            </div>

            {/* Last Contact & Next Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  上次联系
                </label>
                <input
                  type="date"
                  value={form.last_contact}
                  onChange={(e) => setForm({ ...form, last_contact: e.target.value })}
                  className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>
              <div>
                <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  下次联系
                </label>
                <input
                  type="date"
                  value={form.next_contact || ''}
                  onChange={(e) => setForm({ ...form, next_contact: e.target.value || null })}
                  className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>
            </div>

            {/* Chat History Button (if no chat history exists) */}
            {!form.chat_history && (
              <div>
                <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  聊天记录
                </label>
                <button
                  type="button"
                  onClick={() => setShowChatHistory(true)}
                  className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} flex items-center justify-center gap-2 ${darkMode ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'}`}
                >
                  <span>📜</span>
                  <span>添加或查看聊天记录</span>
                </button>
              </div>
            )}

            {/* Notes */}
            <div>
              <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                备注 / 行动计划
              </label>
              <textarea
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value || null })}
                placeholder="附加备注、下一步行动计划、提醒..."
                rows={2}
                className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 mt-4 sm:mt-6">
            <button onClick={onClose} className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
              取消
            </button>
            <button
              onClick={() => {
                // Convert null values to empty strings for backend compatibility
                const dataToSave = {
                  ...form,
                  next_contact: form.next_contact || '',
                  notes: form.notes || ''
                };
                onSave(dataToSave);
              }}
              disabled={!form.name}
              className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50`}
            >
              保存
            </button>
          </div>
        </div>
      </div>

      {/* Chat History Modal */}
      {showChatHistory && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[60] p-4">
          <div className={`w-full max-w-2xl rounded-2xl ${darkMode ? 'bg-gray-900' : 'bg-white'} max-h-[80vh] overflow-hidden flex flex-col`}>
            {/* Header */}
            <div className="p-4 sm:p-6 border-b ${darkMode ? 'border-gray-800' : 'border-gray-200'} flex items-center justify-between">
              <h3 className={`${fs.lg} font-bold`}>
                {form.name ? `${form.name} 的聊天记录` : '聊天记录'}
              </h3>
              <button
                onClick={() => setShowChatHistory(false)}
                className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
              >
                ✕
              </button>
            </div>
            
            {/* Content */}
            <div className="flex-1 overflow-auto p-4 sm:p-6">
              <textarea
                value={form.chat_history}
                onChange={(e) => setForm({ ...form, chat_history: e.target.value })}
                placeholder="在这里记录您的互动、对话、会议笔记..."
                rows={12}
                className={`w-full px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
              />
              <p className={`mt-3 ${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                提示：您可以记录与联系人的重要对话、会议要点、个人喜好等信息。
              </p>
            </div>
            
            {/* Footer */}
            <div className="p-4 sm:p-6 border-t ${darkMode ? 'border-gray-800' : 'border-gray-200'} flex gap-3">
              <button
                onClick={() => setShowChatHistory(false)}
                className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                关闭
              </button>
              <button
                onClick={() => {
                  setShowChatHistory(false);
                }}
                className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white`}
              >
                保存并关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ==================== Schedule Panel ====================
function SchedulePanel({ user, darkMode, fontSize }: { user: User; darkMode: boolean; fontSize: FontSize }) {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filter, setFilter] = useState<'today' | '3days' | '7days' | 'overdue' | 'all'>('today');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const fs = fontSizeClasses[fontSize];

  const fetchContacts = async () => {
    try {
      const data = await api(`/contacts?username=${user.username}`);
      setContacts(data.contacts);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSchedules = async () => {
    try {
      // Fetch all schedules and filter on frontend for better control
      const data = await api(`/schedule?username=${user.username}&days=365`);
      setSchedules(data.schedules);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
    fetchContacts();
  }, []);

  // Helper function to check if a task is finished
  const isTaskFinished = (status: string): boolean => {
    const finishedStatuses = ['Done', 'done', 'completed', 'Completed'];
    return finishedStatuses.includes(status);
  };

  // Helper function to extract date part from date string
  const getDatePart = (dateStr: string): string => {
    // Handle both "YYYY-MM-DD" and "YYYY-MM-DD HH:MM:SS" formats
    return dateStr.split(' ')[0];
  };

  // Filter schedules based on selected filter - non-overlapping ranges
  const getFilteredSchedules = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    
    const day3 = new Date(today);
    day3.setDate(day3.getDate() + 3);
    const day3Str = day3.toISOString().split('T')[0];
    
    const day7 = new Date(today);
    day7.setDate(day7.getDate() + 7);
    const day7Str = day7.toISOString().split('T')[0];

    return schedules.filter(s => {
      const scheduleDate = getDatePart(s.date);
      const isFinished = isTaskFinished(s.status);
      
      switch (filter) {
        case 'today':
          // Only today and not finished
          return scheduleDate === todayStr && !isFinished;
        case '3days':
          // Tomorrow to day 3 (exclusive of today) and not finished
          return scheduleDate > todayStr && scheduleDate <= day3Str && !isFinished;
        case '7days':
          // Day 4 to day 7 (exclusive of 3 days) and not finished
          return scheduleDate > day3Str && scheduleDate <= day7Str && !isFinished;
        case 'overdue':
          // Before today and not finished
          return scheduleDate < todayStr && !isFinished;
        case 'all':
          return true;
        default:
          return true;
      }
    });
  };

  const filteredSchedules = getFilteredSchedules();

  const [interactionModal, setInteractionModal] = useState<{
    show: boolean;
    scheduleId: number | null;
    contactName: string;
    taskContent: string;
  }>({
    show: false,
    scheduleId: null,
    contactName: '',
    taskContent: '',
  });
  const [interactionData, setInteractionData] = useState({
    chatSummary: '',
    nextActionPlan: '',
    nextContactDate: '',
  });

  const handleComplete = async (id: number, content: string) => {
    // Check if the task content contains any contact name
    const contactNames = contacts.map(c => c.name);
    const foundContact = contactNames.find(name => 
      content.toLowerCase().includes(name.toLowerCase())
    );
    
    if (foundContact) {
      // Show interaction modal
      setInteractionModal({
        show: true,
        scheduleId: id,
        contactName: foundContact,
        taskContent: content,
      });
      // Reset interaction data
      setInteractionData({
        chatSummary: '',
        nextActionPlan: '',
        nextContactDate: '',
      });
    } else {
      // Complete normally
      try {
        await api(`/schedule/${id}/complete?username=${user.username}`, { method: 'POST' });
        fetchSchedules();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInteractionConfirm = async () => {
    if (!interactionModal.scheduleId) return;
    
    console.log('🔍 DEBUG: handleInteractionConfirm called', { isSubmitting, interactionData, contactName: interactionModal.contactName });
    
    if (isSubmitting) {
      console.log('⚠️ Already submitting, ignoring click');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Build query parameters - include contact_name
      const params = new URLSearchParams({
        username: user.username,
        chat_content: interactionData.chatSummary,
        next_action_plan: interactionData.nextActionPlan,
        contact_name: interactionModal.contactName,
      });
      // Add next_contact_date if provided
      if (interactionData.nextContactDate) {
        params.append('next_contact_date', interactionData.nextContactDate);
      }
      
      console.log('📤 Sending API request with params:', params.toString());
      
      await api(`/schedule/${interactionModal.scheduleId}/complete?${params.toString()}`, {
        method: 'POST',
      });
      
      console.log('✅ API request successful');
      
      setInteractionModal({ show: false, scheduleId: null, contactName: '', taskContent: '' });
      fetchSchedules();
      // Refresh contacts to show updated information
      fetchContacts();
    } catch (err: any) {
      console.error('❌ Error in handleInteractionConfirm:', err);
      alert(`提交失败: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteWithoutFollowUp = async () => {
    if (!interactionModal.scheduleId) return;
    
    try {
      const params = new URLSearchParams({
        username: user.username,
        chat_content: '',
        next_action_plan: '',
      });
      
      await api(`/schedule/${interactionModal.scheduleId}/complete?${params.toString()}`, { 
        method: 'POST',
      });
      setInteractionModal({ show: false, scheduleId: null, contactName: '', taskContent: '' });
      fetchSchedules();
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuickDate = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    setInteractionData(prev => ({
      ...prev,
      nextContactDate: date.toISOString().split('T')[0],
    }));
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api(`/schedule/${id}?username=${user.username}`, { method: 'DELETE' });
      fetchSchedules();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (schedule: Schedule) => {
    try {
      if (schedule.id) {
        await api(`/schedule/${schedule.id}?username=${user.username}`, {
          method: 'PUT',
          body: JSON.stringify(schedule),
        });
      } else {
        await api(`/schedule?username=${user.username}`, {
          method: 'POST',
          body: JSON.stringify(schedule),
        });
      }
      setShowModal(false);
      setEditingSchedule(null);
      fetchSchedules();
    } catch (err) {
      console.error(err);
    }
  };

  const priorityColors: Record<string, string> = {
    High: 'from-red-500 to-orange-500',
    Medium: 'from-yellow-500 to-amber-500',
    Low: 'from-green-500 to-emerald-500',
    '高': 'from-red-500 to-orange-500',
    '普通': 'from-yellow-500 to-amber-500',
    '低': 'from-green-500 to-emerald-500',
  };

  // Count overdue tasks
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split('T')[0];
  const overdueCount = schedules.filter(s => {
    const scheduleDate = getDatePart(s.date);
    const isFinished = isTaskFinished(s.status);
    return scheduleDate < todayStr && !isFinished;
  }).length;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className={`${fs.xl} font-bold mb-1`}>日程</h1>
          <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {schedules.filter(s => s.status === 'Pending').length} 个待办任务
            {overdueCount > 0 && <span className="text-red-400 ml-2">({overdueCount} 个已逾期)</span>}
          </p>
        </div>
        <button
          onClick={() => { setEditingSchedule(null); setShowModal(true); }}
          className={`px-4 py-2 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all hover:scale-105 ${fs.sm}`}
        >
          + 添加任务
        </button>
      </div>

      {/* Filters */}
      <div className={`flex rounded-xl p-1 mb-6 ${darkMode ? 'bg-gray-900' : 'bg-gray-100'}`}>
        {(['today', '3days', '7days', 'overdue', 'all'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex-1 py-2 rounded-lg font-medium transition-all ${fs.base} ${filter === f ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : ''} ${f === 'overdue' && overdueCount > 0 ? 'text-red-400' : ''}`}
          >
            {f === 'today' ? '今天' : f === '3days' ? '1-3天' : f === '7days' ? '4-7天' : f === 'overdue' ? `逾期${overdueCount > 0 ? ` (${overdueCount})` : ''}` : '全部'}
          </button>
        ))}
      </div>

      {/* Tasks */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : filteredSchedules.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <span className="text-5xl mb-4">📅</span>
            <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>未找到任务</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSchedules.map(schedule => {
              const scheduleDate = getDatePart(schedule.date);
              const isFinished = isTaskFinished(schedule.status);
              const isOverdue = scheduleDate < todayStr && !isFinished;
              return (
                <div
                  key={schedule.id}
                  className={`p-4 rounded-2xl border transition-all ${schedule.status === 'Done' ? 'opacity-50' : ''} ${isOverdue ? 'border-red-500/50' : ''} ${darkMode ? 'bg-gray-900/50 border-gray-800' : 'bg-white border-gray-200'}`}
                >
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => handleComplete(schedule.id!, schedule.content)}
                      disabled={schedule.status === 'Done'}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${schedule.status === 'Done' ? 'bg-green-500 border-green-500' : 'border-gray-400 hover:border-indigo-500'}`}
                    >
                      {schedule.status === 'Done' && <span className="text-white text-sm">✓</span>}
                    </button>
                    <div className="flex-1">
                      <p className={`font-medium ${fs.sm} ${schedule.status === 'Done' ? 'line-through' : ''} ${isOverdue ? 'text-red-400' : ''}`}>{schedule.content}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`${fs.base} ${isOverdue ? 'text-red-400' : darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{schedule.date}</span>
                        <span className={`px-2 py-0.5 rounded-full ${fs.base} text-white bg-gradient-to-r ${priorityColors[schedule.priority] || 'from-gray-500 to-gray-600'}`}>
                          {schedule.priority}
                        </span>
                        {schedule.repeat_type && schedule.repeat_type.toLowerCase() !== 'none' && (
                          <span className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>🔄 {schedule.repeat_type}</span>
                        )}
                        {isOverdue && <span className={`${fs.base} text-red-400`}>⚠️ 逾期</span>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setEditingSchedule(schedule); setShowModal(true); }}
                        className={`p-2 rounded-lg transition-all ${darkMode ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(schedule.id!)}
                        className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-all"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      {showModal && (
        <ScheduleModal
          schedule={editingSchedule}
          darkMode={darkMode}
          fontSize={fontSize}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditingSchedule(null); }}
        />
      )}

      {/* Interaction Modal */}
      {interactionModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4">
          <div className={`w-full max-w-lg rounded-2xl p-4 sm:p-6 ${darkMode ? 'bg-gray-900' : 'bg-white'} max-h-[95vh] sm:max-h-[90vh] overflow-y-auto`}>
            <h2 className={`${fs.lg} font-bold mb-3 sm:mb-4`}>完成任务：与 {interactionModal.contactName} 的互动</h2>
            <p className={`${fs.sm} mb-4 sm:mb-6 ${darkMode ? 'text-gray-400' : 'text-gray-500'} line-clamp-2`}>
              任务: {interactionModal.taskContent}
            </p>
            
            <div className="space-y-3 sm:space-y-4">
              {/* Chat Summary */}
              <div>
                <label className={`block ${fs.base} font-medium mb-1.5 sm:mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  你们聊了什么？
                </label>
                <textarea
                  value={interactionData.chatSummary}
                  onChange={(e) => setInteractionData(prev => ({ ...prev, chatSummary: e.target.value }))}
                  placeholder="输入对话摘要..."
                  rows={2}
                  className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>

              {/* Next Action Plan */}
              <div>
                <label className={`block ${fs.base} font-medium mb-1.5 sm:mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  下一次的行动计划？
                </label>
                <textarea
                  value={interactionData.nextActionPlan}
                  onChange={(e) => setInteractionData(prev => ({ ...prev, nextActionPlan: e.target.value }))}
                  placeholder="输入下一步行动计划..."
                  rows={2}
                  className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>

              {/* Next Contact Date */}
              <div>
                <label className={`block ${fs.base} font-medium mb-1.5 sm:mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  下次什么时候聊？
                </label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                  {[
                    { label: '+1d', days: 1 },
                    { label: '+3d', days: 3 },
                    { label: '+7d', days: 7 },
                    { label: '+1m', days: 30 },
                    { label: '+3m', days: 90 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleQuickDate(btn.days)}
                      className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg ${fs.base} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  value={interactionData.nextContactDate}
                  onChange={(e) => setInteractionData(prev => ({ ...prev, nextContactDate: e.target.value }))}
                  className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>
            </div>

            {/* Buttons - Stack on mobile */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4 sm:mt-6">
              <button
                type="button"
                onClick={() => setInteractionModal({ show: false, scheduleId: null, contactName: '', taskContent: '' })}
                className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                关闭
              </button>
              <button
                type="button"
                onClick={handleCompleteWithoutFollowUp}
                className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                仅标记完成
              </button>
              <button
                type="button"
                onClick={handleInteractionConfirm}
                disabled={isSubmitting}
                className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isSubmitting ? '提交中...' : '确定'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== Schedule Modal ====================
function ScheduleModal({ schedule, darkMode, fontSize, onSave, onClose }: { schedule: Schedule | null; darkMode: boolean; fontSize: FontSize; onSave: (s: Schedule) => void; onClose: () => void }) {
  const [form, setForm] = useState<Schedule>(schedule ? {
    ...schedule,
    repeat_type: schedule.repeat_type || 'none'
  } : {
    date: new Date().toISOString().split('T')[0],
    content: '',
    priority: 'Medium',
    status: 'Pending',
    repeat_type: 'none'
  });
  const fs = fontSizeClasses[fontSize];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`w-full max-w-lg rounded-2xl p-6 ${darkMode ? 'bg-gray-900' : 'bg-white'}`}>
        <h2 className={`${fs.lg} font-bold mb-4`}>{schedule ? '编辑任务' : '添加任务'}</h2>
        <div className="space-y-4">
          <input
            type="text"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="任务描述 *"
            className={`w-full px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className={`w-full px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
          />
          <div className="grid grid-cols-2 gap-4">
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className={`px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            >
              <option value="High">高优先级</option>
              <option value="Medium">中优先级</option>
              <option value="Low">低优先级</option>
            </select>
            <select
              value={form.repeat_type || 'none'}
              onChange={(e) => setForm({ ...form, repeat_type: e.target.value === 'none' ? '' : e.target.value })}
              className={`px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            >
              <option value="none">不重复</option>
              <option value="daily">每天</option>
              <option value="weekly">每周</option>
              <option value="monthly">每月</option>
              <option value="yearly">每年</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
            取消
          </button>
          <button
            onClick={() => {
              // Convert 'none' to empty string for backend compatibility
              const dataToSave = {
                ...form,
                repeat_type: form.repeat_type === 'none' ? '' : form.repeat_type
              };
              onSave(dataToSave);
            }}
            disabled={!form.content}
            className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50`}
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== Admin Panel ====================
function AdminPanel({ user, darkMode, fontSize }: { user: User; darkMode: boolean; fontSize: FontSize }) {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const fs = fontSizeClasses[fontSize];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, usersData] = await Promise.all([
          api(`/admin/stats?username=${user.username}`),
          api(`/admin/users?username=${user.username}`),
        ]);
        setStats(statsData);
        setUsers(usersData.users);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className={`${fs.xl} font-bold mb-6`}>管理面板</h1>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {[
          { label: '总用户数', value: stats?.total_users || 0, icon: '👥' },
          { label: '日活跃用户', value: stats?.dau || 0, icon: '📊' },
          { label: '月活跃用户', value: stats?.mau || 0, icon: '📈' },
        ].map((stat, i) => (
          <div key={i} className={`p-6 rounded-2xl border ${darkMode ? 'bg-gray-900/50 border-gray-800' : 'bg-white border-gray-200'}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl">
                {stat.icon}
              </div>
              <div>
                <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{stat.label}</p>
                <p className={`${fs.xl} font-bold`}>{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <div className={`rounded-2xl border overflow-hidden ${darkMode ? 'bg-gray-900/50 border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className="p-4 border-b border-gray-800">
          <h2 className={`font-semibold ${fs.sm}`}>所有用户</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={darkMode ? 'bg-gray-800' : 'bg-gray-50'}>
              <tr>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>用户名</th>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>角色</th>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>创建时间</th>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>最后登录</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className={`border-t ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
                  <td className={`px-4 py-3 ${fs.sm}`}>{u.username}</td>
                  <td className={`px-4 py-3 ${fs.sm}`}>
                    <span className={`px-2 py-1 rounded-full ${fs.base} ${u.is_admin ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-500/20 text-gray-400'}`}>
                      {u.is_admin ? '管理员' : '用户'}
                    </span>
                  </td>
                  <td className={`px-4 py-3 ${fs.sm}`}>{u.created_at?.split('T')[0]}</td>
                  <td className={`px-4 py-3 ${fs.sm}`}>{u.last_login?.split('T')[0] || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
