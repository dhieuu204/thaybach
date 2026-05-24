import { useState, useEffect } from "react";
import { ordersApi } from "@/api/orders";
import StatusBadge from "@/components/StatusBadge";
import Modal from "@/components/Modal";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const STATUS_LABELS = { pending: "Chờ xác nhận", confirmed: "Xác nhận", shipped: "Đang giao", delivered: "Đã giao", cancelled: "Hủy" };

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    setLoading(true);
    try { const r = await ordersApi.list(); setOrders(r.data || []); }
    catch { toast.error("Không thể tải đơn hàng"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleStatus = async (id, status) => {
    setUpdating(true);
    try {
      await ordersApi.updateStatus(id, status);
      toast.success("Đã cập nhật trạng thái");
      setSelected(null);
      load();
    } catch (err) { toast.error(err.response?.data?.detail || "Lỗi cập nhật"); }
    finally { setUpdating(false); }
  };

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[20px] font-semibold text-[#1d1d1f]">Quản lý đơn hàng</h1>

      {loading ? <Spinner /> : (
        <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.06]">
                {["#", "User", "Sản phẩm", "Tổng tiền", "Trạng thái", "Ngày tạo", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-medium text-[#8e8e93] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr><td colSpan={7} className="text-center py-10 text-[13px] text-[#8e8e93]">Chưa có đơn hàng</td></tr>
              )}
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-black/[0.04] last:border-0 hover:bg-[#fafafa] transition-colors">
                  <td className="px-4 py-3 text-[13px] font-medium text-[#1d1d1f]">#{o.id}</td>
                  <td className="px-4 py-3 text-[13px] text-[#6e6e73]">#{o.user_id}</td>
                  <td className="px-4 py-3 text-[13px] text-[#6e6e73]">{o.items?.length || 0} sp</td>
                  <td className="px-4 py-3 text-[13px] font-medium">{o.total_amount?.toLocaleString("vi-VN")}₫</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-3 text-[13px] text-[#8e8e93]">{new Date(o.created_at).toLocaleDateString("vi-VN")}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelected(o)}
                      className="px-3 py-1.5 rounded-lg border border-[#c7c7cc] text-[12px] text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors"
                    >
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Đơn hàng #${selected?.id}`}>
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-[13px] text-[#6e6e73]">User ID: <span className="text-[#1d1d1f] font-medium">#{selected.user_id}</span></p>
              <p className="text-[13px] text-[#6e6e73]">Trạng thái: <StatusBadge status={selected.status} /></p>
              {selected.shipping_address && <p className="text-[13px] text-[#6e6e73]">Địa chỉ: {selected.shipping_address}</p>}
              {selected.notes && <p className="text-[13px] text-[#6e6e73]">Ghi chú: {selected.notes}</p>}
            </div>

            <div className="border-t border-black/[0.06] pt-3">
              <p className="text-[12px] font-medium text-[#8e8e93] mb-2">Sản phẩm</p>
              {selected.items?.map((item, i) => (
                <div key={i} className="flex justify-between text-[13px] py-1">
                  <span className="text-[#1d1d1f]">{item.name} ×{item.quantity}</span>
                  <span className="font-medium">{item.subtotal?.toLocaleString("vi-VN")}₫</span>
                </div>
              ))}
              <div className="flex justify-between text-[14px] font-semibold pt-2 border-t border-black/[0.06] mt-2">
                <span>Tổng cộng</span>
                <span className="text-[#0071e3]">{selected.total_amount?.toLocaleString("vi-VN")}₫</span>
              </div>
            </div>

            <div className="border-t border-black/[0.06] pt-3">
              <p className="text-[12px] font-medium text-[#8e8e93] mb-2">Cập nhật trạng thái</p>
              <div className="flex flex-wrap gap-2">
                {STATUSES.filter((s) => s !== selected.status).map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatus(selected.id, s)}
                    disabled={updating}
                    className="px-3 py-1.5 rounded-lg border border-[#c7c7cc] text-[12px] text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors disabled:opacity-50"
                  >
                    → {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
