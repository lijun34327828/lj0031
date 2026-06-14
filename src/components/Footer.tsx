import { Link } from 'react-router-dom';
import { Gem, Phone, Mail, MapPin } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-ink border-t border-warm-gold/20 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Gem className="w-6 h-6 text-warm-gold" />
              <span className="font-display text-2xl font-bold gold-text-animated">臻饰定制</span>
            </div>
            <p className="text-ivory/60 leading-relaxed">
              臻饰定制专注于高端珠宝个性化定制服务，将传统工艺与现代设计完美融合，
              为每一位客户打造独一无二的珍贵饰品。
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-warm-gold">快速链接</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-ivory/60 hover:text-warm-gold transition-colors duration-300">
                  首页
                </Link>
              </li>
              <li>
                <Link to="/customize" className="text-ivory/60 hover:text-warm-gold transition-colors duration-300">
                  定制服务
                </Link>
              </li>
              <li>
                <Link to="/products" className="text-ivory/60 hover:text-warm-gold transition-colors duration-300">
                  商品浏览
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-ivory/60 hover:text-warm-gold transition-colors duration-300">
                  购物车
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-warm-gold">联系我们</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-ivory/60">
                <Phone className="w-4 h-4 text-warm-gold" />
                <span>400-888-9999</span>
              </li>
              <li className="flex items-center gap-3 text-ivory/60">
                <Mail className="w-4 h-4 text-warm-gold" />
                <span>contact@zhenshi.com</span>
              </li>
              <li className="flex items-start gap-3 text-ivory/60">
                <MapPin className="w-4 h-4 text-warm-gold mt-1 flex-shrink-0" />
                <span>上海市静安区南京西路1266号恒隆广场</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="divider-gold my-8" />

        <div className="text-center text-ivory/40 text-sm">
          <p>&copy; {currentYear} 臻饰定制 ZhenShi Custom Jewelry. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
