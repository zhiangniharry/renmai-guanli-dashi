import React, { useState, useEffect } from 'react';

interface EmailVerificationPageProps {
  darkMode: boolean;
  fontSize: 'small' | 'medium' | 'large';
  onBack: () => void;
  onHome: () => void;
  username?: string; // 当前登录用户名（老用户绑定邮箱时需要）
}

const fontSizeClasses = {
  small: { base: 'text-xs', sm: 'text-sm', lg: 'text-base', xl: 'text-lg' },
  medium: { base: 'text-sm', sm: 'text-base', lg: 'text-lg', xl: 'text-xl' },
  large: { base: 'text-base', sm: 'text-lg', lg: 'text-xl', xl: 'text-2xl' },
};

export default function EmailVerificationPage({ darkMode, fontSize, onBack, onHome, username }: EmailVerificationPageProps) {
  const [step, setStep] = useState<'input' | 'sent' | 'success'>('input');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [countdown, setCountdown] = useState(0);
  
  const fs = fontSizeClasses[fontSize];

  // 从 localStorage 获取用户名
  const getUsername = () => {
    if (username) return username;
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      return user.username;
    }
    return null;
  };

  // 倒计时效果
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('请输入邮箱地址');
      return;
    }

    const currentUsername = getUsername();
    if (!currentUsername) {
      setError('请先登录后再绑定邮箱');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/auth/update-email?username=${encodeURIComponent(currentUsername)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || '发送失败');
      }
      
      setStep('sent');
      setSuccessMessage(`验证邮件已发送至 ${email}`);
      setCountdown(60);
    } catch (err: any) {
      setError(err.message || '发送失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || '发送失败');
      }
      
      setSuccessMessage(`验证邮件已重新发送至 ${email}`);
      setCountdown(60);
    } catch (err: any) {
      setError(err.message || '发送失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySuccess = () => {
    setStep('success');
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
              <span className="text-4xl">📧</span>
            </div>
            <h1 className={`${fs.xl} font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent`}>
              邮箱验证
            </h1>
            <p className={`mt-2 ${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              保护您的账户安全，启用密码找回功能
            </p>
          </div>

          {step === 'input' && (
            <div className="space-y-6">
              <div className={`p-4 rounded-2xl ${darkMode ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-indigo-50 border border-indigo-100'}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${darkMode ? 'bg-indigo-500/20' : 'bg-indigo-100'}`}>
                    <span className="text-indigo-500">💡</span>
                  </div>
                  <div>
                    <p className={`${fs.sm} ${darkMode ? 'text-indigo-300' : 'text-indigo-700'}`}>
                      绑定邮箱后，您可以：
                    </p>
                    <ul className={`mt-2 space-y-1 ${fs.base} ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      <li>• 找回忘记的密码</li>
                      <li>• 接收重要通知</li>
                      <li>• 增强账户安全性</li>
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
                    placeholder="请输入您的邮箱地址"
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
                    '发送验证邮件'
                  )}
                </button>
              </form>
            </div>
          )}

          {step === 'sent' && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 mb-4">
                  <span className="text-3xl">✉️</span>
                </div>
                <h2 className={`${fs.lg} font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  验证邮件已发送！
                </h2>
                <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  我们已向 <span className="font-semibold text-indigo-400">{email}</span> 发送了验证邮件
                </p>
              </div>

              <div className={`p-4 rounded-2xl ${darkMode ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${darkMode ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                      <span className="text-blue-500">1</span>
                    </div>
                    <p className={`${fs.sm} ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      检查您的邮箱收件箱
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${darkMode ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                      <span className="text-blue-500">2</span>
                    </div>
                    <p className={`${fs.sm} ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      点击邮件中的验证链接
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${darkMode ? 'bg-blue-500/20' : 'bg-blue-100'}`}>
                      <span className="text-blue-500">3</span>
                    </div>
                    <p className={`${fs.sm} ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      完成邮箱验证
                    </p>
                  </div>
                </div>
              </div>

              {successMessage && (
                <div className={`p-3 rounded-xl ${fs.sm} bg-green-500/20 text-green-400`}>
                  {successMessage}
                </div>
              )}

              <div className="space-y-3">
                <button
                  onClick={handleResend}
                  disabled={countdown > 0 || loading}
                  className={`w-full py-3 rounded-xl font-semibold ${fs.sm} ${countdown > 0 ? 'bg-gray-500/20 text-gray-400' : 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white hover:shadow-indigo-500/25'} transition-all duration-300 disabled:opacity-50`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      重新发送中...
                    </span>
                  ) : countdown > 0 ? (
                    `${countdown}秒后可重新发送`
                  ) : (
                    '重新发送验证邮件'
                  )}
                </button>

                <button
                  onClick={handleVerifySuccess}
                  className={`w-full py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'} transition-all duration-300`}
                >
                  我已验证完成
                </button>

                <button
                  onClick={() => setStep('input')}
                  className={`w-full py-3 rounded-xl font-semibold ${fs.sm} ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'} transition-all duration-300`}
                >
                  使用其他邮箱
                </button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="space-y-6 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 mb-4">
                <span className="text-4xl">✅</span>
              </div>
              
              <h2 className={`${fs.xl} font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                邮箱验证成功！
              </h2>
              
              <p className={`${fs.sm} ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-6`}>
                您的邮箱地址已成功验证。现在您可以享受完整的账户安全功能。
              </p>

              <div className={`p-4 rounded-2xl ${darkMode ? 'bg-green-500/10 border border-green-500/20' : 'bg-green-50 border border-green-100'}`}>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl">🎉</span>
                  <p className={`${fs.sm} ${darkMode ? 'text-green-300' : 'text-green-700'}`}>
                    账户安全等级已提升
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={onHome}
                  className={`w-full py-3 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg hover:shadow-indigo-500/25 transition-all duration-300 hover:scale-[1.02] ${fs.sm}`}
                >
                  返回主页
                </button>
              </div>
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
