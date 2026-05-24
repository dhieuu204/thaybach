import { NavLink } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingBag, Warehouse, Users, ArrowLeft } from "lucide-react";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/products", label: "Sản phẩm", icon: Package },
  { to: "/admin/orders", label: "Đơn hàng", icon: ShoppingBag },
  { to: "/admin/inventory", label: "Tồn kho", icon: Warehouse },
  { to: "/admin/users", label: "Người dùng", icon: Users },
];

export default function AdminSidebar() {
  return (
    <aside className="w-56 shrink-0 bg-white border-r border-black/[0.06] min-h-screen flex flex-col">
      <div className="px-4 py-4 border-b border-black/[0.06]">
        <span className="font-semibold text-[15px] text-[#1d1d1f]">Admin Panel</span>
      </div>
      <nav className="flex-1 py-3 flex flex-col gap-0.5 px-2">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                isActive
                  ? "bg-[#0071e3]/10 text-[#0071e3] font-medium"
                  : "text-[#1d1d1f] hover:bg-[#f5f5f7]"
              }`
            }
          >
            <Icon size={16} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-2 pb-4">
        <NavLink
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[#6e6e73] hover:bg-[#f5f5f7] transition-colors"
        >
          <ArrowLeft size={16} /> Về trang chủ
        </NavLink>
      </div>
    </aside>
  );
}
