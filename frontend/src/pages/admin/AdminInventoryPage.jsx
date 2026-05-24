import { useState, useEffect } from "react";
import { Pencil } from "lucide-react";
import { inventoryApi } from "@/api/inventory";
import Modal from "@/components/Modal";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

export default function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ quantity: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try { const r = await inventoryApi.list(); setItems(r.data || []); }
    catch { toast.error("Không thể tải tồn kho"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openEdit = (item) => { setEditing(item); setForm({ quantity: item.quantity }); };

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await inventoryApi.update(editing.product_id, { quantity: parseInt(form.quantity) });
      toast.success("Đã cập nhật tồn kho");
      setEditing(null);
      load();
    } catch (err) { toast.error(err.response?.data?.detail || "Lỗi cập nhật"); }
    finally { setSaving(false); }
  };

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[20px] font-semibold text-[#1d1d1f]">Quản lý tồn kho</h1>

      {loading ? <Spinner /> : (
        <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.06]">
                {["Sản phẩm", "Product ID", "Tồn kho", "Đang giữ", "Khả dụng", ""].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-medium text-[#8e8e93] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-[13px] text-[#8e8e93]">Chưa có dữ liệu tồn kho</td></tr>
              )}
              {items.map((item) => {
                const available = item.quantity - item.reserved;
                return (
                  <tr key={item.id} className="border-b border-black/[0.04] last:border-0 hover:bg-[#fafafa] transition-colors">
                    <td className="px-5 py-3 text-[13px] font-medium text-[#1d1d1f]">{item.product_name}</td>
                    <td className="px-5 py-3 text-[13px] text-[#8e8e93]">#{item.product_id}</td>
                    <td className="px-5 py-3 text-[13px] text-[#1d1d1f] font-medium">{item.quantity}</td>
                    <td className="px-5 py-3 text-[13px] text-[#6e6e73]">{item.reserved}</td>
                    <td className="px-5 py-3">
                      <span className={`text-[13px] font-semibold ${available > 0 ? "text-green-600" : "text-[#e53e3e]"}`}>
                        {available}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <button onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-[#f5f5f7] transition-colors">
                        <Pencil size={14} className="text-[#6e6e73]" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Cập nhật tồn kho: ${editing?.product_name}`}>
        <form onSubmit={onSave} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">Số lượng tồn kho</label>
            <input
              type="number" min={0} value={form.quantity} required
              onChange={(e) => setForm({ quantity: e.target.value })}
              className="w-full rounded-xl border border-[#c7c7cc] px-3 py-2.5 text-[14px] outline-none focus:border-[#0071e3]"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEditing(null)} className="flex-1 py-2 rounded-xl border border-[#c7c7cc] text-[13px] hover:bg-[#f5f5f7] transition-colors">Hủy</button>
            <button type="submit" disabled={saving} className="flex-1 py-2 rounded-xl bg-[#0071e3] text-white text-[13px] font-semibold hover:bg-[#0058b0] transition-colors disabled:opacity-50">
              {saving ? "Đang lưu..." : "Lưu"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
