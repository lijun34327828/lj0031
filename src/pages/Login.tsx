import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gem, User, LogIn, Info } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import LoadingSpinner from '@/components/LoadingSpinner';

type LoginTab = 'user' | 'admin';

export default function Login() {
  const navigate = useNavigate();
  const { login, adminLogin } = useUserStore();
  const [activeTab, setActiveTab] = useState<LoginTab>('user');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('请输入用户名');
      return;
    }

    setLoading(true);
    try {
      if (activeTab === 'user') {
        await login(username.trim());
        navigate('/');
      } else {
        await adminLogin(username.trim());
        navigate('/admin');
      }
    } catch (err) {
      setError((err as Error).message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (tab: LoginTab) => {
    setActiveTab(tab);
    setError('');
    setUsername('');
  };

  return (
    <div className="min-h-[calc(100vh-128px)] flex items-center justify-center px-6 py-12 relative overflow-hidden">
      <div className="absolute inset-0 spotlight" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-warm-gold/5 blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-rose-gold/5 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="card p-8 md:p-10 animate-scale-in">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-warm-gold/20 to-rose-gold/20 flex items-center justify-center">
              <Gem className="w-8 h-8 text-warm-gold" />
            </div>
            <h1 className="font-display text-4xl md:text-5xl font-bold gold-text-animated mb-2">
              臻饰定制
            </h1>
            <p className="text-ivory/60">匠心独运 · 东方美学</p>
          </div>

          <div className="flex mb-6 p-1 rounded-lg bg-ink-light border border-warm-gold/20">
            <button
              onClick={() => switchTab('user')}
              className={`flex-1 py-2.5 px-4 rounded-md font-medium transition-all duration-300 ${
                activeTab === 'user'
                  ? 'tab-active shadow-lg'
                  : 'text-ivory/60 hover:text-ivory'
              }`}
            >
              <User className="w-4 h-4 inline mr-2" />
              用户登录
            </button>
            <button
              onClick={() => switchTab('admin')}
              className={`flex-1 py-2.5 px-4 rounded-md font-medium transition-all duration-300 ${
                activeTab === 'admin'
                  ? 'tab-active shadow-lg'
                  : 'text-ivory/60 hover:text-ivory'
              }`}
            >
              <LogIn className="w-4 h-4 inline mr-2" />
              管理员登录
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-ivory/80 text-sm mb-2">
                用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={
                  activeTab === 'user'
                    ? '请输入用户名（提示：user1 / user2）'
                    : '请输入管理员用户名（提示：admin）'
                }
                className={`input-field ${error ? 'border-rose-gold' : ''}`}
                autoFocus
              />
            </div>

            {error && (
              <div className="px-4 py-3 rounded-lg bg-rose-gold/10 border border-rose-gold/30 text-rose-gold text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full btn-gold text-lg py-4 flex items-center justify-center gap-2 ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              {loading ? (
                <>
                  <LoadingSpinner size="sm" />
                  登录中...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  {activeTab === 'user' ? '立即登录' : '登录管理后台'}
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-warm-gold/20">
            <div className="flex items-start gap-2 text-sm text-ivory/50">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-warm-gold/60" />
              <div>
                <p className="mb-1">演示账号：</p>
                <p>
                  <span className="text-warm-gold/80">普通用户：</span>
                  user1 / user2
                </p>
                <p>
                  <span className="text-warm-gold/80">管理员：</span>
                  admin
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-ivory/30 text-sm mt-6">
          © 2026 臻饰定制 · 传承东方美学
        </p>
      </div>
    </div>
  );
}
