import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { productsApi } from "@/api/products";
import Modal from "@/components/Modal";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

const empty = { name: "", description: "", price: "", category: "", sku: "", image_url: "" };

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await productsApi.list({ page_size: 100 });
      setProducts(res.data.items || res.data);
    } catch { toast.error("Không thể tải sản phẩm"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(empty); setModal(true); };
  const openEdit = (p) => { setEditing(p); setForm({ name: p.name, description: p.description || "", price: p.price, category: p.category || "", sku: p.sku || "", image_url: p.image_url || "" }); setModal(true); };

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = { ...form, price: parseFloat(form.price) };
      if (editing) await productsApi.update(editing.id, data);
      else await productsApi.create(data);
      toast.success(editing ? "Đã cập nhật sản phẩm" : "Đã thêm sản phẩm");
      setModal(false);
      load();
    } catch (err) { toast.error(err.response?.data?.detail || "Lỗi lưu sản phẩm"); }
    finally { setSaving(false); }
  };

  const onDelete = async (id) => {
    if (!confirm("Xóa sản phẩm này?")) return;
    try { await productsApi.remove(id); toast.success("Đã xóa"); load(); }
    catch (err) { toast.error(err.response?.data?.detail || "Không thể xóa"); }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] font-semibold text-[#1d1d1f]">Sản phẩm</h1>
        <button onClick={openCreate} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0071e3] text-white text-[13px] font-semibold hover:bg-[#0058b0] transition-colors">
          <Plus size={15} /> Thêm sản phẩm
        </button>
      </div>

      {loading ? <Spinner /> : (
        <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.06]">
                {["Tên", "Danh mục", "Giá", "SKU", ""].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-medium text-[#8e8e93] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-[13px] text-[#8e8e93]">Chưa có sản phẩm</td></tr>
              )}
              {products.map((p) => (
                <tr key={p.id} className="border-b border-black/[0.04] last:border-0 hover:bg-[#fafafa] transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-[13px] font-medium text-[#1d1d1f]">{p.name}</p>
                    {p.description && <p className="text-[11px] text-[#8e8e93] line-clamp-1 mt-0.5">{p.description}</p>}
                  </td>
                  <td className="px-5 py-3 text-[13px] text-[#6e6e73]">{p.category || "—"}</td>
                  <td className="px-5 py-3 text-[13px] font-medium text-[#1d1d1f]">{p.price?.toLocaleString("vi-VN")}₫</td>
                  <td className="px-5 py-3 text-[13px] text-[#8e8e93]">{p.sku || "—"}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-[#f5f5f7] transition-colors">
                        <Pencil size={14} className="text-[#6e6e73]" />
                      </button>
                      <button onClick={() => onDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors">
                        <Trash2 size={14} className="text-[#e53e3e]" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Sửa sản phẩm" : "Thêm sản phẩm"}>
        <form onSubmit={onSave} className="flex flex-col gap-3">
          {[
            { name: "name", label: "Tên sản phẩm *", type: "text", required: true },
            { name: "price", label: "Giá (VND) *", type: "number", required: true },
            { name: "category", label: "Danh mục", type: "text" },
            { name: "sku", label: "SKU", type: "text" },
            { name: "image_url", label: "URL ảnh", type: "text" },
          ].map(({ name, label, type, required }) => (
            <div key={name}>
              <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1">{label}</label>
              <input
                name={name} type={type} value={form[name]} required={required}
                onChange={(e) => setForm((p) => ({ ...p, [name]: e.target.value }))}
                className="w-full rounded-xl border border-[#c7c7cc] px-3 py-2 text-[13px] outline-none focus:border-[#0071e3]"
              />
            </div>
          ))}
          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1">Mô tả</label>
            <textarea
              value={form.description} rows={3}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-[#c7c7cc] px-3 py-2 text-[13px] outline-none focus:border-[#0071e3] resize-none"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => setModal(false)} className="flex-1 py-2 rounded-xl border border-[#c7c7cc] text-[13px] text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors">Hủy</button>
            <button type="submit" disabled={saving} className="flex-1 py-2 rounded-xl bg-[#0071e3] text-white text-[13px] font-semibold hover:bg-[#0058b0] transition-colors disabled:opacity-50">
              {saving ? "Đang lưu..." : "Lưu"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
