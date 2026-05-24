import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { ordersApi } from "@/api/orders";

export default function CheckoutPage() {
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ shipping_address: "", notes: "" });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Giỏ hàng trống");
    setLoading(true);
    try {
      const payload = {
        shipping_address: form.shipping_address,
        notes: form.notes,
        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
      };
      const res = await ordersApi.create(payload);
      clearCart();
      toast.success("Đặt hàng thành công!");
      navigate(`/my-orders`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Đặt hàng thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-[22px] font-semibold text-[#1d1d1f] mb-6">Đặt hàng</h1>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Form */}
        <form onSubmit={onSubmit} className="flex-1 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-black/[0.06] p-6 flex flex-col gap-4">
            <h2 className="font-medium text-[15px] text-[#1d1d1f]">Thông tin giao hàng</h2>
            <div>
              <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">Địa chỉ giao hàng *</label>
              <textarea
                name="shipping_address" value={form.shipping_address} onChange={onChange} required rows={3}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                className="w-full rounded-xl border border-[#c7c7cc] px-3 py-2.5 text-[14px] text-[#1d1d1f] placeholder-[#8e8e93] outline-none focus:border-[#0071e3] resize-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">Ghi chú</label>
              <textarea
                name="notes" value={form.notes} onChange={onChange} rows={2}
                placeholder="Ghi chú thêm cho đơn hàng (tùy chọn)"
                className="w-full rounded-xl border border-[#c7c7cc] px-3 py-2.5 text-[14px] text-[#1d1d1f] placeholder-[#8e8e93] outline-none focus:border-[#0071e3] resize-none"
              />
            </div>
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-[#0071e3] text-white text-[14px] font-semibold hover:bg-[#0058b0] transition-colors disabled:opacity-50"
          >
            {loading ? "Đang đặt hàng..." : "Xác nhận đặt hàng"}
          </button>
        </form>

        {/* Order summary */}
        <div className="lg:w-80">
          <div className="bg-white rounded-2xl border border-black/[0.06] p-6">
            <h2 className="font-medium text-[15px] text-[#1d1d1f] mb-4">Tóm tắt đơn hàng</h2>
            <div className="flex flex-col gap-3 mb-4">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between gap-2">
                  <span className="text-[13px] text-[#1d1d1f] line-clamp-1 flex-1">{i.name} ×{i.quantity}</span>
                  <span className="text-[13px] font-medium text-[#1d1d1f] shrink-0">
                    {(i.price * i.quantity).toLocaleString("vi-VN")}₫
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-black/[0.06] pt-3 flex justify-between">
              <span className="text-[14px] font-medium text-[#1d1d1f]">Tổng cộng</span>
              <span className="text-[16px] font-semibold text-[#0071e3]">{total.toLocaleString("vi-VN")}₫</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
