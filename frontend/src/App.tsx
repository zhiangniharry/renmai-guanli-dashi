import React, { useState, useEffect, useRef } from 'react';

// ==================== Types ====================
interface User {
  username: string;
  token: string;
  is_admin: boolean;
}

interface Contact {
  id?: number;
  name: string;
  relation: string;
  last_contact: string;
  next_contact: string;
  chat_history: string;
  notes: string;
}

interface Schedule {
  id?: number;
  date: string;
  content: string;
  priority: string;
  status: string;
  repeat_type: string;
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
const API_BASE = '';

async function api(endpoint: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'API Error');
  }
  return response.json();
}

// ==================== Main App ====================
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [showLanding, setShowLanding] = useState(true);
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

  const handleLogin = (userData: User) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
    setShowLanding(false);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
    setShowLanding(true);
  };

  const handleHome = () => {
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
      {showLanding ? (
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
        />
      ) : (
        <AuthPage 
          onLogin={handleLogin} 
          darkMode={darkMode} 
          setDarkMode={setDarkMode} 
          fontSize={fontSize} 
          onBack={() => setShowLanding(true)} 
          onHome={handleHome} 
        />
      )}
    </div>
  );
}

// ==================== Landing Page ====================
function LandingPage({ onGetStarted, darkMode, setDarkMode }: { onGetStarted: () => void; darkMode: boolean; setDarkMode: (v: boolean) => void }) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [showChineseManual, setShowChineseManual] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const features = [
    { icon: '🤖', title: 'AI 智能助手', desc: '用自然语言管理你的人脉，AI帮你记录、提醒、分析' },
    { icon: '👥', title: '人脉管理', desc: '系统化管理联系人，记录每次互动，永不遗忘重要关系' },
    { icon: '📅', title: '智能日程', desc: '自动提醒联系时间，让你的人脉维护永不断档' },
    { icon: '💡', title: '关系洞察', desc: '分析你的社交网络，发现潜在机会和需要关注的关系' },
  ];

  return (
    <div className="min-h-screen overflow-hidden relative">
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {/* Gradient Orbs */}
        <div 
          className="absolute w-[800px] h-[800px] rounded-full opacity-30 blur-3xl transition-all duration-1000"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)',
            left: mousePosition.x * 0.02 - 400,
            top: mousePosition.y * 0.02 - 400,
          }}
        />
        <div 
          className="absolute w-[600px] h-[600px] rounded-full opacity-20 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(168,85,247,0.4) 0%, transparent 70%)',
            right: -200,
            top: '20%',
          }}
        />
        <div 
          className="absolute w-[500px] h-[500px] rounded-full opacity-20 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(236,72,153,0.3) 0%, transparent 70%)',
            left: '10%',
            bottom: -200,
          }}
        />
        {/* Grid Pattern */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '50px 50px',
          }}
        />
        {/* Floating Particles */}
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-indigo-400 rounded-full opacity-40 animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-6 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 animate-pulse">
            <span className="text-2xl">🤝</span>
          </div>
          <span className="font-bold text-xl bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Relationship Master
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowChineseManual(true)}
            className={`px-5 py-3 rounded-xl font-medium transition-all duration-300 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-200' : 'bg-white/50 hover:bg-white/80 text-gray-800'} backdrop-blur-sm`}
          >
            用户手册
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-3 rounded-xl transition-all duration-300 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80'} backdrop-blur-sm`}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
          <button
            onClick={onGetStarted}
            className="px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all duration-300 hover:scale-105"
          >
            登录
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center justify-center px-6 pt-12 lg:pt-20">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 mb-8 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
          <span className="text-sm text-indigo-300">AI驱动的下一代人脉管理</span>
        </div>

        {/* Main Title */}
        <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black text-center mb-6 leading-tight">
          <span className="block bg-gradient-to-r from-white via-indigo-200 to-white bg-clip-text text-transparent">
            你的人脉
          </span>
          <span className="block bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-gradient">
            价值千万
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-lg sm:text-xl text-gray-400 text-center max-w-2xl mb-12 leading-relaxed">
          用 <span className="text-indigo-400 font-semibold">AI</span> 管理你的社交网络，
          <span className="text-purple-400 font-semibold">自动提醒</span>联系时间，
          <span className="text-pink-400 font-semibold">深度分析</span>关系价值。
          <br />
          <span className="text-white font-semibold">让每一段关系都不被遗忘。</span>
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <button
            onClick={onGetStarted}
            className="group relative px-8 py-4 rounded-2xl font-bold text-lg bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-2xl shadow-indigo-500/30 hover:shadow-indigo-500/50 transition-all duration-300 hover:scale-105 overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-2">
              开始使用
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
          <button 
            onClick={() => setShowChineseManual(true)}
            className="px-8 py-4 rounded-2xl font-bold text-lg border-2 border-gray-700 hover:border-indigo-500 text-gray-300 hover:text-white transition-all duration-300 hover:scale-105 backdrop-blur-sm"
          >
            了解更多 ↓
          </button>
        </div>

        {/* Stats */}
        <div className="flex flex-wrap justify-center gap-8 lg:gap-16 mb-20">
          {[
            { value: '10,000+', label: '活跃用户' },
            { value: '500万+', label: '管理的联系人' },
            { value: '98%', label: '用户满意度' },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-3xl lg:text-4xl font-black bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                {stat.value}
              </div>
              <div className="text-gray-500 text-sm mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Features Grid */}
        <div className="w-full max-w-5xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {features.map((feature, i) => (
            <div
              key={i}
              className="group p-6 rounded-3xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-800 hover:border-indigo-500/50 backdrop-blur-sm transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-indigo-500/10"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center text-3xl mb-4 group-hover:scale-110 transition-transform duration-300">
                {feature.icon}
              </div>
              <h3 className="font-bold text-lg mb-2 text-white group-hover:text-indigo-300 transition-colors">
                {feature.title}
              </h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="w-full max-w-3xl p-8 lg:p-12 rounded-3xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 text-center mb-20">
          <h2 className="text-2xl lg:text-3xl font-bold mb-4">
            准备好<span className="text-indigo-400">升级</span>你的人脉管理了吗？
          </h2>
          <p className="text-gray-400 mb-6">
            免费开始，无需信用卡。AI助手24小时为你服务。
          </p>
          <button
            onClick={onGetStarted}
            className="px-8 py-4 rounded-2xl font-bold bg-white text-gray-900 hover:bg-indigo-100 transition-all duration-300 hover:scale-105 shadow-lg"
          >
            立即免费注册 →
          </button>
        </div>
      </main>


      {/* Chinese User Manual Modal */}
      {showChineseManual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl ${darkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
            {/* Close button */}
            <button
              onClick={() => setShowChineseManual(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-gray-800/50 hover:bg-gray-700/50 transition-colors"
            >
              ✕
            </button>
            
            {/* Header */}
            <div className="sticky top-0 p-6 border-b bg-gradient-to-r from-blue-500/10 to-cyan-500/10 backdrop-blur-sm rounded-t-3xl">
              <h2 className="text-3xl font-bold mb-2">📖 用户手册</h2>
              <p className="text-lg opacity-80">Relationship Master 中文使用指南</p>
            </div>
            
            {/* Content */}
            <div className="p-6 space-y-6">
              <section>
                <h3 className="text-2xl font-bold mb-3 text-blue-400">🌟 快速开始</h3>
                <ul className="space-y-4 ml-4">
                  <li className="flex items-start">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="font-bold">1</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1">登录</h4>
                      <p className="text-gray-400">使用您的账号登录系统。</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="font-bold">2</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1">关系管理</h4>
                      <p className="text-gray-400">您可以添加、编辑和删除您的社交关系。</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="font-bold">3</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1">智能分析</h4>
                      <p className="text-gray-400">系统会根据您的互动记录提供建议。</p>
                    </div>
                  </li>
                  <li className="flex items-start">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center mr-3 flex-shrink-0">
                      <span className="font-bold">4</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-lg mb-1">提醒功能</h4>
                      <p className="text-gray-400">重要日子不再错过。</p>
                    </div>
                  </li>
                </ul>
              </section>

              <section className={`p-4 rounded-2xl ${darkMode ? 'bg-gray-800/50' : 'bg-gray-100'}`}>
                <h3 className="text-2xl font-bold mb-3 text-cyan-400">💡 使用提示</h3>
                <ul className="space-y-2 ml-4">
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>定期更新联系人信息，保持记录准确</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>利用AI助手智能安排联系时间</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>设置合理的提醒间隔，维护重要关系</span>
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>使用导出功能备份您的数据</span>
                  </li>
                </ul>
              </section>

              <div className="text-center pt-4 border-t">
                <p className="text-lg font-semibold mb-2">需要更多帮助？</p>
                <p className="opacity-80">联系支持：support@relationshipmaster.ai</p>
              </div>
            </div>
            
            {/* Footer */}
            <div className="p-4 border-t text-center">
              <button
                onClick={() => setShowChineseManual(false)}
                className="px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-blue-500 to-cyan-500 text-white hover:shadow-lg transition-all"
              >
                明白了，开始使用
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 border-t border-gray-800 py-8 px-6 text-center text-gray-500 text-sm">
        <p>© 2026 Relationship Master. 用AI重新定义人脉管理。</p>
      </footer>

      {/* CSS for gradient animation */}
      <style>{`
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
      `}</style>
      {/* Note: All references to showManual have been removed */}

    </div>
  );
}

// ==================== Auth Page ====================
function AuthPage({ onLogin, darkMode, setDarkMode, fontSize, onBack, onHome }: { onLogin: (user: User) => void; darkMode: boolean; setDarkMode: (v: boolean) => void; fontSize: FontSize; onBack: () => void; onHome: () => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fs = fontSizeClasses[fontSize];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const data = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        onLogin({ username: data.username, token: data.token, is_admin: data.is_admin });
      } else {
        await api('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        setIsLogin(true);
        setError('Registration successful! Please login.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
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
      <div className="absolute top-6 left-6 z-10 flex gap-3">
        <button
          onClick={onBack}
          className={`p-3 rounded-xl transition-all duration-300 flex items-center gap-2 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-sm">返回</span>
        </button>
        <button
          onClick={onHome}
          className={`p-3 rounded-xl transition-all duration-300 flex items-center gap-2 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span className="text-sm">主页</span>
        </button>
      </div>
      <div className="absolute top-6 right-6 z-10 flex gap-3">
        <button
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
              Relationship Master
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

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={`block ${fs.sm} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                placeholder="请输入用户名"
                required
              />
            </div>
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

            {error && (
              <div className={`p-3 rounded-xl ${fs.sm} ${error.includes('successful') ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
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
          </form>
        </div>
      </div>
    </div>
  );
}

// ==================== Dashboard ====================
function Dashboard({ user, onLogout, onHome, darkMode, setDarkMode, fontSize, setFontSize }: { user: User; onLogout: () => void; onHome: () => void; darkMode: boolean; setDarkMode: (v: boolean) => void; fontSize: FontSize; setFontSize: (v: FontSize) => void }) {
  const [activeTab, setActiveTab] = useState<'chat' | 'contacts' | 'schedule' | 'admin'>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fs = fontSizeClasses[fontSize];

  const tabs = [
    { id: 'chat', label: 'AI Chat', icon: '💬' },
    { id: 'contacts', label: 'Contacts', icon: '👥' },
    { id: 'schedule', label: 'Schedule', icon: '📅' },
    ...(user.is_admin ? [{ id: 'admin', label: 'Admin', icon: '⚙️' }] : []),
  ];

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
            <span className={`font-bold ${fs.lg}`}>Relationship Master</span>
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
                🏠 Home
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`py-2 rounded-lg ${fs.base} transition-all ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white hover:bg-gray-50'}`}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
            </div>
            <button
              onClick={onLogout}
              className={`w-full py-2 rounded-lg ${fs.base} bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all`}
            >
              Logout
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
          {activeTab === 'chat' && <ChatPanel user={user} darkMode={darkMode} fontSize={fontSize} />}
          {activeTab === 'contacts' && <ContactsPanel user={user} darkMode={darkMode} fontSize={fontSize} />}
          {activeTab === 'schedule' && <SchedulePanel user={user} darkMode={darkMode} fontSize={fontSize} />}
          {activeTab === 'admin' && user.is_admin && <AdminPanel user={user} darkMode={darkMode} fontSize={fontSize} />}
        </div>
      </main>
    </div>
  );
}

// ==================== Chat Panel ====================
function ChatPanel({ user, darkMode, fontSize }: { user: User; darkMode: boolean; fontSize: FontSize }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fs = fontSizeClasses[fontSize];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const data = await api(`/api/chat?username=${user.username}`, {
        method: 'POST',
        body: JSON.stringify({ message: userMessage }),
      });
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    "Show me today's tasks",
    "Who should I contact this week?",
    "Add a meeting with John tomorrow at 3pm",
    "Update contact status for Sarah",
  ];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <h1 className={`${fs.xl} font-bold mb-1`}>AI Assistant</h1>
        <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Manage your relationships with natural language
        </p>
      </div>

      {/* Messages */}
      <div className={`flex-1 overflow-auto rounded-2xl border p-4 mb-4 ${darkMode ? 'bg-gray-900/50 border-gray-800' : 'bg-white border-gray-200'}`}>
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-4">
              <span className="text-3xl">🤖</span>
            </div>
            <h2 className={`${fs.lg} font-semibold mb-2`}>How can I help you today?</h2>
            <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-6`}>
              Try one of these suggestions:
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
          placeholder="Type your message..."
          className={`flex-1 px-4 py-3 rounded-xl border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.sm} ${darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200'}`}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className={`px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50 transition-all hover:shadow-lg hover:shadow-indigo-500/25 ${fs.sm}`}
        >
          Send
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
      const data = await api(`/api/contacts?username=${user.username}`);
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
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.relation && c.relation.toLowerCase().includes(search.toLowerCase()));
    const matchesGroup = selectedGroup === 'all' || c.relation === selectedGroup;
    return matchesSearch && matchesGroup;
  });

  const groups = [...new Set(contacts.map(c => c.relation).filter(Boolean))];

  const handleSave = async (contact: Contact) => {
    try {
      if (contact.id) {
        await api(`/api/contacts/${contact.id}?username=${user.username}`, {
          method: 'PUT',
          body: JSON.stringify(contact),
        });
      } else {
        await api(`/api/contacts?username=${user.username}`, {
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
      await api(`/api/contacts/${id}?username=${user.username}`, { method: 'DELETE' });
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
          <h1 className={`${fs.xl} font-bold mb-1`}>Contacts</h1>
          <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {contacts.length} contacts total
          </p>
        </div>
        <button
          onClick={() => { setEditingContact(null); setShowModal(true); }}
          className={`px-4 py-2 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all hover:scale-105 ${fs.sm}`}
        >
          + Add Contact
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts..."
          className={`flex-1 px-4 py-2.5 rounded-xl border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.sm} ${darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200'}`}
        />
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className={`px-4 py-2.5 rounded-xl border transition-all focus:ring-2 focus:ring-indigo-500 ${fs.sm} ${darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200'}`}
        >
          <option value="all">All Groups</option>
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
            <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>No contacts found</p>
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
                      <p className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{contact.relation || 'No group'}</p>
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
                  {contact.last_contact && <p>Last: {contact.last_contact}</p>}
                  {contact.next_contact && <p>Next: {contact.next_contact}</p>}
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
  const fs = fontSizeClasses[fontSize];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className={`w-full max-w-lg rounded-2xl p-4 sm:p-6 my-4 ${darkMode ? 'bg-gray-900' : 'bg-white'} max-h-[90vh] overflow-y-auto`}>
        <h2 className={`${fs.lg} font-bold mb-4`}>{contact ? 'Edit Contact' : 'Add Contact'}</h2>
        <div className="space-y-3 sm:space-y-4">
          {/* Name */}
          <div>
            <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Enter name"
              className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
              required
            />
          </div>

          {/* Group/Relation */}
          <div>
            <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Group / Relation
            </label>
            <input
              type="text"
              value={form.relation}
              onChange={(e) => setForm({ ...form, relation: e.target.value })}
              placeholder="e.g., Family, Work, Friend, Investor"
              className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            />
          </div>

          {/* Last Contact & Next Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Last Contact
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
                Next Contact
              </label>
              <input
                type="date"
                value={form.next_contact}
                onChange={(e) => setForm({ ...form, next_contact: e.target.value })}
                className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
              />
            </div>
          </div>

          {/* Chat History */}
          <div>
            <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Chat History / Interaction Log
            </label>
            <textarea
              value={form.chat_history}
              onChange={(e) => setForm({ ...form, chat_history: e.target.value })}
              placeholder="Record your interactions, conversations, meeting notes..."
              rows={3}
              className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            />
          </div>

          {/* Notes */}
          <div>
            <label className={`block ${fs.base} font-medium mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Notes / Action Plan
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Additional notes, next action plan, reminders..."
              rows={2}
              className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 mt-4 sm:mt-6">
          <button onClick={onClose} className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.name}
            className={`flex-1 py-2.5 sm:py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50`}
          >
            Save
          </button>
        </div>
      </div>
    </div>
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
      const data = await api(`/api/contacts?username=${user.username}`);
      setContacts(data.contacts);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSchedules = async () => {
    try {
      // Fetch all schedules and filter on frontend for better control
      const data = await api(`/api/schedule?username=${user.username}&days=365`);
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
        await api(`/api/schedule/${id}/complete?username=${user.username}`, { method: 'POST' });
        fetchSchedules();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleInteractionConfirm = async () => {
    if (!interactionModal.scheduleId) return;
    
    try {
      // Build query parameters
      const params = new URLSearchParams({
        username: user.username,
        chat_content: interactionData.chatSummary,
        next_action_plan: interactionData.nextActionPlan,
      });
      // Add next_contact_date if provided
      if (interactionData.nextContactDate) {
        params.append('next_contact_date', interactionData.nextContactDate);
      }
      
      await api(`/api/schedule/${interactionModal.scheduleId}/complete?${params.toString()}`, {
        method: 'POST',
      });
      setInteractionModal({ show: false, scheduleId: null, contactName: '', taskContent: '' });
      fetchSchedules();
      // Refresh contacts to show updated information
      fetchContacts();
    } catch (err) {
      console.error(err);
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
      
      await api(`/api/schedule/${interactionModal.scheduleId}/complete?${params.toString()}`, { 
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
      await api(`/api/schedule/${id}?username=${user.username}`, { method: 'DELETE' });
      fetchSchedules();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (schedule: Schedule) => {
    try {
      if (schedule.id) {
        await api(`/api/schedule/${schedule.id}?username=${user.username}`, {
          method: 'PUT',
          body: JSON.stringify(schedule),
        });
      } else {
        await api(`/api/schedule?username=${user.username}`, {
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
          <h1 className={`${fs.xl} font-bold mb-1`}>Schedule</h1>
          <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {schedules.filter(s => s.status === 'Pending').length} pending tasks
            {overdueCount > 0 && <span className="text-red-400 ml-2">({overdueCount} overdue)</span>}
          </p>
        </div>
        <button
          onClick={() => { setEditingSchedule(null); setShowModal(true); }}
          className={`px-4 py-2 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all hover:scale-105 ${fs.sm}`}
        >
          + Add Task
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
            {f === 'today' ? 'Today' : f === '3days' ? '1-3D' : f === '7days' ? '4-7D' : f === 'overdue' ? `Overdue${overdueCount > 0 ? ` (${overdueCount})` : ''}` : 'All'}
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
            <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>No tasks found</p>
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
                        {schedule.repeat_type !== 'none' && (
                          <span className={`${fs.base} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>🔄 {schedule.repeat_type}</span>
                        )}
                        {isOverdue && <span className={`${fs.base} text-red-400`}>⚠️ Overdue</span>}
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`w-full max-w-lg rounded-2xl p-6 ${darkMode ? 'bg-gray-900' : 'bg-white'} max-h-[90vh] overflow-y-auto`}>
            <h2 className={`${fs.lg} font-bold mb-4`}>Complete Task with {interactionModal.contactName}</h2>
            <p className={`${fs.sm} mb-6 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              Task: {interactionModal.taskContent}
            </p>
            
            <div className="space-y-4">
              {/* Chat Summary */}
              <div>
                <label className={`block ${fs.base} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  你们聊了什么？ (What did you talk about?)
                </label>
                <textarea
                  value={interactionData.chatSummary}
                  onChange={(e) => setInteractionData(prev => ({ ...prev, chatSummary: e.target.value }))}
                  placeholder="Enter conversation summary..."
                  rows={3}
                  className={`w-full px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>

              {/* Next Action Plan */}
              <div>
                <label className={`block ${fs.base} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  下一次的行动计划是什么？ (Next action plan?)
                </label>
                <textarea
                  value={interactionData.nextActionPlan}
                  onChange={(e) => setInteractionData(prev => ({ ...prev, nextActionPlan: e.target.value }))}
                  placeholder="Enter next action plan..."
                  rows={2}
                  className={`w-full px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>

              {/* Next Contact Date */}
              <div>
                <label className={`block ${fs.base} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                  下一次计划什么时候聊？ (Next contact date?)
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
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
                      className={`px-3 py-1.5 rounded-lg ${fs.base} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  value={interactionData.nextContactDate}
                  onChange={(e) => setInteractionData(prev => ({ ...prev, nextContactDate: e.target.value }))}
                  className={`w-full px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setInteractionModal({ show: false, scheduleId: null, contactName: '', taskContent: '' })}
                className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                关闭 (Close)
              </button>
              <button
                onClick={handleCompleteWithoutFollowUp}
                className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}
              >
                标注完成不设置待办 (Complete without follow-up)
              </button>
              <button
                onClick={handleInteractionConfirm}
                className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white`}
              >
                确定 (Confirm)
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
  const [form, setForm] = useState<Schedule>(schedule || {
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
        <h2 className={`${fs.lg} font-bold mb-4`}>{schedule ? 'Edit Task' : 'Add Task'}</h2>
        <div className="space-y-4">
          <input
            type="text"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Task description *"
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
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <select
              value={form.repeat_type}
              onChange={(e) => setForm({ ...form, repeat_type: e.target.value })}
              className={`px-4 py-3 rounded-xl border ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
            >
              <option value="none">No Repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.content}
            className={`flex-1 py-3 rounded-xl font-semibold ${fs.sm} bg-gradient-to-r from-indigo-500 to-purple-500 text-white disabled:opacity-50`}
          >
            Save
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
          api(`/api/admin/stats?username=${user.username}`),
          api(`/api/admin/users?username=${user.username}`),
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
      <h1 className={`${fs.xl} font-bold mb-6`}>Admin Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {[
          { label: 'Total Users', value: stats?.total_users || 0, icon: '👥' },
          { label: 'DAU', value: stats?.dau || 0, icon: '📊' },
          { label: 'MAU', value: stats?.mau || 0, icon: '📈' },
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
          <h2 className={`font-semibold ${fs.sm}`}>All Users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={darkMode ? 'bg-gray-800' : 'bg-gray-50'}>
              <tr>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>Username</th>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>Role</th>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>Created</th>
                <th className={`px-4 py-3 text-left ${fs.sm} font-medium`}>Last Login</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className={`border-t ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
                  <td className={`px-4 py-3 ${fs.sm}`}>{u.username}</td>
                  <td className={`px-4 py-3 ${fs.sm}`}>
                    <span className={`px-2 py-1 rounded-full ${fs.base} ${u.is_admin ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-500/20 text-gray-400'}`}>
                      {u.is_admin ? 'Admin' : 'User'}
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
