import { useState, useEffect } from "react";
import { Package, ShoppingBag, Users, Warehouse } from "lucide-react";
import { productsApi } from "@/api/products";
import { ordersApi } from "@/api/orders";
import { usersApi } from "@/api/users";
import { inventoryApi } from "@/api/inventory";
import Spinner from "@/components/Spinner";

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-2xl border border-black/[0.06] p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-[12px] text-[#8e8e93]">{label}</p>
        <p className="text-[22px] font-semibold text-[#1d1d1f]">{value ?? "—"}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      productsApi.list({ page_size: 1 }),
      ordersApi.list(),
      usersApi.list(),
      inventoryApi.list(),
    ]).then(([p, o, u, i]) => {
      const orderData = o.status === "fulfilled" ? (o.value.data || []) : [];
      setOrders(orderData.slice(0, 5));
      setStats({
        products: p.status === "fulfilled" ? (p.value.data.total || p.value.data.length) : "—",
        orders: orderData.length,
        users: u.status === "fulfilled" ? (u.value.data?.length || 0) : "—",
        inventory: i.status === "fulfilled" ? (i.value.data?.length || 0) : "—",
      });
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[20px] font-semibold text-[#1d1d1f]">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Package} label="Sản phẩm" value={stats.products} color="bg-[#0071e3]" />
        <StatCard icon={ShoppingBag} label="Đơn hàng" value={stats.orders} color="bg-purple-500" />
        <StatCard icon={Users} label="Người dùng" value={stats.users} color="bg-emerald-500" />
        <StatCard icon={Warehouse} label="Mặt hàng tồn kho" value={stats.inventory} color="bg-amber-500" />
      </div>

      <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
        <div className="px-5 py-4 border-b border-black/[0.06]">
          <h2 className="font-medium text-[14px] text-[#1d1d1f]">Đơn hàng gần đây</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-black/[0.04]">
              {["#", "Người dùng", "Tổng tiền", "Trạng thái", "Ngày tạo"].map((h) => (
                <th key={h} className="px-5 py-3 text-left text-[11px] font-medium text-[#8e8e93] uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr><td colSpan={5} className="text-center py-8 text-[13px] text-[#8e8e93]">Chưa có đơn hàng</td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-black/[0.04] last:border-0 hover:bg-[#fafafa] transition-colors">
                <td className="px-5 py-3 text-[13px] font-medium text-[#1d1d1f]">#{o.id}</td>
                <td className="px-5 py-3 text-[13px] text-[#6e6e73]">User #{o.user_id}</td>
                <td className="px-5 py-3 text-[13px] text-[#1d1d1f]">{o.total_amount?.toLocaleString("vi-VN")}₫</td>
                <td className="px-5 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    { pending: "bg-amber-100 text-amber-700", confirmed: "bg-blue-100 text-blue-700", shipped: "bg-purple-100 text-purple-700", delivered: "bg-green-100 text-green-700", cancelled: "bg-red-100 text-red-700" }[o.status] || "bg-gray-100 text-gray-600"
                  }`}>{o.status}</span>
                </td>
                <td className="px-5 py-3 text-[13px] text-[#8e8e93]">
                  {new Date(o.created_at).toLocaleDateString("vi-VN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
