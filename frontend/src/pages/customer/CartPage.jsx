import { useNavigate } from "react-router-dom";
import { Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

export default function CartPage() {
  const { items, removeItem, updateQty, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <ShoppingBag size={48} className="mx-auto text-[#c7c7cc] mb-4" />
        <p className="text-[16px] font-medium text-[#1d1d1f]">Giỏ hàng trống</p>
        <p className="text-[13px] text-[#6e6e73] mt-1">Hãy thêm sản phẩm vào giỏ hàng</p>
        <button
          onClick={() => navigate("/products")}
          className="mt-6 px-6 py-2.5 rounded-xl bg-[#0071e3] text-white text-[13px] font-semibold hover:bg-[#0058b0] transition-colors"
        >
          Xem sản phẩm
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-[22px] font-semibold text-[#1d1d1f] mb-6">Giỏ hàng ({items.length})</h1>

      <div className="flex flex-col gap-3 mb-6">
        {items.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-black/[0.06] p-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-[#f5f5f7] flex items-center justify-center shrink-0">
              {item.image_url ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover rounded-xl" /> : <span className="text-2xl">📦</span>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-[#1d1d1f] truncate">{item.name}</p>
              <p className="text-[13px] text-[#0071e3] font-semibold">{item.price.toLocaleString("vi-VN")}₫</p>
            </div>
            <div className="flex items-center border border-[#c7c7cc] rounded-xl overflow-hidden">
              <button onClick={() => updateQty(item.id, item.quantity - 1)} className="px-2.5 py-1.5 hover:bg-[#f5f5f7] text-[#1d1d1f] transition-colors text-[13px]">−</button>
              <span className="px-3 text-[13px] font-medium">{item.quantity}</span>
              <button onClick={() => updateQty(item.id, item.quantity + 1)} className="px-2.5 py-1.5 hover:bg-[#f5f5f7] text-[#1d1d1f] transition-colors text-[13px]">+</button>
            </div>
            <p className="text-[13px] font-semibold text-[#1d1d1f] w-24 text-right">
              {(item.price * item.quantity).toLocaleString("vi-VN")}₫
            </p>
            <button onClick={() => removeItem(item.id)} className="p-1.5 rounded-full hover:bg-red-50 transition-colors">
              <Trash2 size={15} className="text-[#e53e3e]" />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-black/[0.06] p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-[14px] text-[#6e6e73]">Tạm tính</span>
          <span className="text-[16px] font-semibold text-[#1d1d1f]">{total.toLocaleString("vi-VN")}₫</span>
        </div>
        <button
          onClick={() => user ? navigate("/checkout") : navigate("/login")}
          className="w-full py-3 rounded-xl bg-[#0071e3] text-white text-[14px] font-semibold hover:bg-[#0058b0] transition-colors"
        >
          {user ? "Tiến hành đặt hàng" : "Đăng nhập để đặt hàng"}
        </button>
      </div>
    </div>
  );
}
