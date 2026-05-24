import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, User, LogOut, LayoutDashboard, Package } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <header className="w-full bg-white border-b border-black/[0.06] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link to="/" className="text-[#1d1d1f] font-semibold text-[16px] tracking-tight">
          3D<span className="text-[#0071e3]">Shop</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          <Link to="/products" className="text-[13px] text-[#1d1d1f] hover:text-[#0071e3] transition-colors">
            Sản phẩm
          </Link>
          {user && (
            <Link to="/my-orders" className="text-[13px] text-[#1d1d1f] hover:text-[#0071e3] transition-colors">
              Đơn hàng
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className="text-[13px] text-[#0071e3] font-medium flex items-center gap-1">
              <LayoutDashboard size={14} /> Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {!isAdmin && (
            <Link to="/cart" className="relative p-2 rounded-full hover:bg-[#f5f5f7] transition-colors">
              <ShoppingCart size={20} className="text-[#1d1d1f]" />
              {count > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#e53e3e] text-[9px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden md:block text-[12px] text-[#6e6e73]">{user.name}</span>
              <button
                onClick={handleLogout}
                className="p-2 rounded-full hover:bg-[#f5f5f7] transition-colors"
                title="Đăng xuất"
              >
                <LogOut size={18} className="text-[#1d1d1f]" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1d1d1f] text-white text-[13px] hover:bg-[#3d3d3f] transition-colors"
            >
              <User size={14} /> Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
