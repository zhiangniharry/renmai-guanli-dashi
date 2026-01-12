import React, { useState } from 'react';

interface ForgotPasswordPageProps {
  darkMode: boolean;
  fontSize: 'small' | 'medium' | 'large';
  onBack: () => void;
  onHome: () => void;
}

const fontSizeClasses = {
  small: { base: 'text-xs', sm: 'text-sm', lg: 'text-base', xl: 'text-lg' },
  medium: { base: 'text-sm', sm: 'text-base', lg: 'text-lg', xl: 'text-xl' },
  large: { base: 'text-base', sm: 'text-lg', lg: 'text-xl', xl: 'text-2xl' },
};

export default function ForgotPasswordPage({ darkMode, fontSize, onBack, onHome }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const fs = fontSizeClasses[fontSize];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('请输入邮箱地址');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || '发送失败');
      }
      
      setSuccess(true);
      setError('');
    } catch (err: any) {
      setError(err.message || '发送失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col relative overflow-hidden ${darkMode ? 'bg-gray-950' : 'bg-gradient-to-br from-indigo-50 to-purple-50'}`}>
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute w-[600px] h-[600px] rounded-full opacity-20 blur-3xl transition-all duration-1000"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)',
            left: -200,
            top: -200,
          }}
        />
        <div 
          className="absolute w-[400px] h-[400px] rounded-full opacity-20 blur-3xl transition-all duration-1000"
          style={{
            background: 'radial-gradient(circle, rgba(168,85,247,0.4) 0%, transparent 70%)',
            right: -100,
            bottom: -100,
          }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-6">
        <button
          onClick={onBack}
          className={`p-3 rounded-xl cursor-pointer transition-all duration-300 flex items-center gap-2 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className={`${fs.sm}`}>返回</span>
        </button>
        
        <button
          onClick={onHome}
          className={`p-3 rounded-xl cursor-pointer transition-all duration-300 flex items-center gap-2 ${darkMode ? 'bg-gray-800/50 hover:bg-gray-700/50' : 'bg-white/50 hover:bg-white/80 shadow-lg'} backdrop-blur-sm`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span className={`${fs.sm}`}>主页</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6 relative z-10">
        <div className={`w-full max-w-md ${darkMode ? 'bg-gray-900/80' : 'bg-white/80'} backdrop-blur-xl rounded-3xl p-8 shadow-2xl border ${darkMode ? 'border-gray-800' : 'border-gray-200'}`}>
          
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 mb-6 shadow-lg shadow-indigo-500/30">
              <span className="text-4xl">🔐</span>
            </div>
            <h1 className={`${fs.xl} font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent`}>
              重置密码
            </h1>
            <p className={`mt-2 ${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              输入您的邮箱地址以重置密码
            </p>
          </div>

          {success ? (
            <div className="space-y-6 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 mb-4">
                <span className="text-4xl">✅</span>
              </div>
              
              <h2 className={`${fs.xl} font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                邮件已发送！
              </h2>
              
              <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-6`}>
                我们已向 <span className="font-semibold text-indigo-400">{email}</span> 发送了密码重置链接。
              </p>

              <div className={`p-4 rounded-2xl ${darkMode ? 'bg-green-500/10 border border-green-500/20' : 'bg-green-50 border border-green-100'}`}>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl">📧</span>
                  <p className={`${fs.sm} ${darkMode ? 'text-green-300' : 'text-green-700'}`}>
                    请检查您的邮箱收件箱（包括垃圾邮件文件夹）
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={onBack}
                  className={`w-full py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.02] ${fs.sm}`}
                >
                  返回登录
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className={`p-4 rounded-2xl ${darkMode ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-indigo-50 border border-indigo-100'}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${darkMode ? 'bg-indigo-500/20' : 'bg-indigo-100'}`}>
                    <span className="text-indigo-500">💡</span>
                  </div>
                  <div>
                    <p className={`${fs.sm} ${darkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                      重置密码流程：
                    </p>
                    <ul className={`mt-2 space-y-1 ${fs.base} ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      <li>1. 输入您的注册邮箱</li>
                      <li>2. 检查邮箱中的重置链接</li>
                      <li>3. 点击链接设置新密码</li>
                      <li>4. 使用新密码登录</li>
                    </ul>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={`block ${fs.sm} font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    邮箱地址
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${fs.sm} ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200'}`}
                    placeholder="请输入您的注册邮箱地址"
                    required
                  />
                </div>

                {error && (
                  <div className={`p-3 rounded-xl ${fs.sm} bg-red-500/20 text-red-400`}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 ${fs.sm}`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      发送中...
                    </span>
                  ) : (
                    '发送重置链接'
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 p-6 text-center">
        <p className={`${fs.base} ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
          遇到问题？请联系 <span className="text-indigo-400">support@relationshipmaster.top</span>
        </p>
      </footer>
    </div>
  );
}