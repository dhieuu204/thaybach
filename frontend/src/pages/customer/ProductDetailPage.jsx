import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ShoppingCart, ArrowLeft } from "lucide-react";
import { productsApi } from "@/api/products";
import { inventoryApi } from "@/api/inventory";
import { useCart } from "@/context/CartContext";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [stock, setStock] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      productsApi.getById(id),
      inventoryApi.getByProduct(id).catch(() => ({ data: null })),
    ]).then(([pRes, iRes]) => {
      setProduct(pRes.data);
      setStock(iRes.data);
    }).catch(() => toast.error("Không tìm thấy sản phẩm"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;
  if (!product) return <p className="text-center py-16 text-[#6e6e73]">Không tìm thấy sản phẩm.</p>;

  const available = stock ? stock.quantity - stock.reserved : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-[13px] text-[#6e6e73] hover:text-[#1d1d1f] mb-6 transition-colors">
        <ArrowLeft size={15} /> Quay lại
      </button>

      <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden flex flex-col md:flex-row">
        <div className="md:w-2/5 aspect-square bg-[#f5f5f7] flex items-center justify-center">
          {product.image_url
            ? <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
            : <span className="text-[80px]">📦</span>
          }
        </div>

        <div className="flex-1 p-8 flex flex-col gap-4">
          {product.category && (
            <span className="text-[12px] text-[#0071e3] font-medium">{product.category}</span>
          )}
          <h1 className="text-[22px] font-semibold text-[#1d1d1f] leading-tight">{product.name}</h1>
          {product.description && (
            <p className="text-[14px] text-[#6e6e73] leading-relaxed">{product.description}</p>
          )}
          <p className="text-[28px] font-semibold text-[#1d1d1f]">
            {product.price.toLocaleString("vi-VN")}₫
          </p>

          {available !== null && (
            <p className={`text-[13px] ${available > 0 ? "text-green-600" : "text-[#e53e3e]"}`}>
              {available > 0 ? `Còn ${available} sản phẩm` : "Hết hàng"}
            </p>
          )}

          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center border border-[#c7c7cc] rounded-xl overflow-hidden">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-3 py-2 text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors">−</button>
              <span className="px-4 text-[14px] font-medium">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="px-3 py-2 text-[#1d1d1f] hover:bg-[#f5f5f7] transition-colors">+</button>
            </div>
            <button
              onClick={() => { addItem(product, qty); toast.success("Đã thêm vào giỏ!"); }}
              disabled={available === 0}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0071e3] text-white text-[14px] font-semibold hover:bg-[#0058b0] transition-colors disabled:opacity-40"
            >
              <ShoppingCart size={16} /> Thêm vào giỏ
            </button>
          </div>

          {product.sku && <p className="text-[12px] text-[#8e8e93]">SKU: {product.sku}</p>}
        </div>
      </div>
    </div>
  );
}
