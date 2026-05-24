import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ordersApi } from "@/api/orders";
import { useAuth } from "@/context/AuthContext";
import StatusBadge from "@/components/StatusBadge";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

export default function MyOrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);

  const load = async () => {
    try {
      const res = await ordersApi.byUser(user.id);
      setOrders(res.data || []);
    } catch { toast.error("Không thể tải đơn hàng"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id) => {
    if (!confirm("Hủy đơn hàng này?")) return;
    setCancelling(id);
    try {
      await ordersApi.cancel(id);
      toast.success("Đã hủy đơn hàng");
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể hủy");
    } finally { setCancelling(null); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-[22px] font-semibold text-[#1d1d1f] mb-6">Đơn hàng của tôi</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-[14px] text-[#6e6e73]">Bạn chưa có đơn hàng nào.</p>
          <button onClick={() => navigate("/products")} className="mt-4 px-5 py-2 rounded-xl bg-[#0071e3] text-white text-[13px] font-semibold hover:bg-[#0058b0] transition-colors">
            Mua sắm ngay
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-2xl border border-black/[0.06] p-5">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="text-[14px] font-semibold text-[#1d1d1f]">Đơn #{order.id}</p>
                  <p className="text-[12px] text-[#8e8e93] mt-0.5">
                    {new Date(order.created_at).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="flex flex-col gap-1 mb-3">
                {(order.items || []).map((item, i) => (
                  <p key={i} className="text-[13px] text-[#6e6e73]">
                    {item.name} ×{item.quantity} — {item.subtotal?.toLocaleString("vi-VN")}₫
                  </p>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-black/[0.06] pt-3">
                <p className="text-[14px] font-semibold text-[#1d1d1f]">
                  Tổng: {order.total_amount?.toLocaleString("vi-VN")}₫
                </p>
                {order.status === "pending" && (
                  <button
                    onClick={() => handleCancel(order.id)}
                    disabled={cancelling === order.id}
                    className="px-4 py-1.5 rounded-xl border border-[#e53e3e] text-[#e53e3e] text-[12px] font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    {cancelling === order.id ? "Đang hủy..." : "Hủy đơn"}
                  </button>
                )}
              </div>

              {order.shipping_address && (
                <p className="text-[12px] text-[#8e8e93] mt-2">📍 {order.shipping_address}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
