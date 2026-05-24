import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import { productsApi } from "@/api/products";
import { useCart } from "@/context/CartContext";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

export default function ProductsPage() {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState({ search: "", category: "", min_price: "", max_price: "", page: 1, page_size: 12 });
  const [total, setTotal] = useState(0);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const p = { ...params };
      if (!p.search) delete p.search;
      if (!p.category) delete p.category;
      if (!p.min_price) delete p.min_price;
      if (!p.max_price) delete p.max_price;
      const res = await productsApi.list(p);
      setProducts(res.data.items || res.data);
      setTotal(res.data.total || res.data.length);
    } catch { toast.error("Không thể tải sản phẩm"); }
    finally { setLoading(false); }
  }, [params]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    productsApi.categories().then((r) => setCategories(r.data?.categories ?? r.data ?? [])).catch(() => {});
  }, []);

  const setParam = (key, val) => setParams((p) => ({ ...p, [key]: val, page: 1 }));
  const totalPages = Math.ceil(total / params.page_size);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-[22px] font-semibold text-[#1d1d1f] mb-6">Sản phẩm</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8e8e93]" />
          <input
            value={params.search} onChange={(e) => setParam("search", e.target.value)}
            placeholder="Tìm sản phẩm..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#c7c7cc] text-[13px] outline-none focus:border-[#0071e3] bg-white"
          />
        </div>
        <select
          value={params.category} onChange={(e) => setParam("category", e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#c7c7cc] text-[13px] outline-none focus:border-[#0071e3] bg-white"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          type="number" placeholder="Giá từ" value={params.min_price}
          onChange={(e) => setParam("min_price", e.target.value)}
          className="w-28 px-3 py-2 rounded-xl border border-[#c7c7cc] text-[13px] outline-none focus:border-[#0071e3] bg-white"
        />
        <input
          type="number" placeholder="Đến" value={params.max_price}
          onChange={(e) => setParam("max_price", e.target.value)}
          className="w-28 px-3 py-2 rounded-xl border border-[#c7c7cc] text-[13px] outline-none focus:border-[#0071e3] bg-white"
        />
      </div>

      {loading ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden hover:shadow-[0_8px_32px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col cursor-pointer"
                onClick={() => navigate(`/products/${p.id}`)}
              >
                <div className="aspect-square bg-[#f5f5f7] flex items-center justify-center">
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                    : <span className="text-[40px]">📦</span>
                  }
                </div>
                <div className="p-3 flex flex-col gap-1 flex-1">
                  <p className="text-[13px] font-medium text-[#1d1d1f] line-clamp-2">{p.name}</p>
                  {p.category && <p className="text-[11px] text-[#8e8e93]">{p.category}</p>}
                  <p className="text-[14px] font-semibold text-[#1d1d1f] mt-auto">
                    {p.price.toLocaleString("vi-VN")}₫
                  </p>
                  <button
                    onClick={(e) => { e.stopPropagation(); addItem(p); toast.success("Đã thêm vào giỏ!"); }}
                    className="mt-2 w-full py-1.5 rounded-lg bg-[#0071e3] text-white text-[12px] font-medium hover:bg-[#0058b0] transition-colors"
                  >
                    Thêm vào giỏ
                  </button>
                </div>
              </div>
            ))}
          </div>

          {products.length === 0 && (
            <p className="text-center text-[14px] text-[#6e6e73] py-16">Không tìm thấy sản phẩm nào.</p>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setParams((p) => ({ ...p, page }))}
                  className={`w-8 h-8 rounded-full text-[13px] font-medium transition-colors ${
                    params.page === page ? "bg-[#0071e3] text-white" : "bg-white border border-[#c7c7cc] text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
