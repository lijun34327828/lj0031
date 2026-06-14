import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, User, Menu, X, LogIn, UserCircle, Settings, LogOut } from 'lucide-react';

const navLinks = [
  { name: '首页', path: '/' },
  { name: '定制', path: '/customize' },
  { name: '商品', path: '/products' },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const cartCount = 0;
  const isLoggedIn = false;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-ink/95 backdrop-blur-md border-b border-warm-gold/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/" className="font-display text-2xl font-bold gold-text-animated">
              臻饰定制
            </Link>
            <div className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className="text-warm-gold/80 hover:text-warm-gold transition-colors duration-300 font-medium"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-gold/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索..."
                className="w-48 pl-10 pr-4 py-2 rounded-lg bg-ink-light border border-warm-gold/30 text-ivory placeholder:text-ivory/40 focus:outline-none focus:border-warm-gold transition-colors duration-300"
              />
            </form>

            <Link to="/cart" className="relative p-2 text-warm-gold/80 hover:text-warm-gold transition-colors duration-300">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-gold text-white text-xs flex items-center justify-center rounded-full">
                  {cartCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="p-2 text-warm-gold/80 hover:text-warm-gold transition-colors duration-300"
              >
                <User className="w-5 h-5" />
              </button>
              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 card py-2 animate-scale-in">
                  {isLoggedIn ? (
                    <>
                      <Link
                        to="/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-ivory hover:bg-warm-gold/10 transition-colors duration-200"
                      >
                        <UserCircle className="w-4 h-4" />
                        用户中心
                      </Link>
                      <Link
                        to="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-ivory hover:bg-warm-gold/10 transition-colors duration-200"
                      >
                        <Settings className="w-4 h-4" />
                        后台管理
                      </Link>
                      <div className="my-1 divider-gold" />
                      <button
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 w-full text-left text-red-400 hover:bg-red-500/10 transition-colors duration-200"
                      >
                        <LogOut className="w-4 h-4" />
                        退出
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-ivory hover:bg-warm-gold/10 transition-colors duration-200"
                    >
                      <LogIn className="w-4 h-4" />
                      登录
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 text-warm-gold/80 hover:text-warm-gold transition-colors duration-300"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden border-t border-warm-gold/20 bg-ink/95 animate-fade-in">
          <div className="px-4 py-4 space-y-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-gold/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索..."
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-ink-light border border-warm-gold/30 text-ivory placeholder:text-ivory/40 focus:outline-none focus:border-warm-gold transition-colors duration-300"
              />
            </form>

            <div className="space-y-2">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className="block py-2 text-warm-gold/80 hover:text-warm-gold transition-colors duration-300 font-medium"
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-4 pt-4 border-t border-warm-gold/20">
              <Link
                to="/cart"
                onClick={() => setIsMenuOpen(false)}
                className="relative p-2 text-warm-gold/80 hover:text-warm-gold transition-colors duration-300"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-gold text-white text-xs flex items-center justify-center rounded-full">
                    {cartCount}
                  </span>
                )}
              </Link>
              <Link
                to={isLoggedIn ? '/profile' : '/login'}
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-2 py-2 text-warm-gold/80 hover:text-warm-gold transition-colors duration-300 font-medium"
              >
                <User className="w-5 h-5" />
                {isLoggedIn ? '用户中心' : '登录'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
