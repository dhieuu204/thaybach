import { useState, useEffect } from "react";
import { Trash2 } from "lucide-react";
import { usersApi } from "@/api/users";
import { useAuth } from "@/context/AuthContext";
import Spinner from "@/components/Spinner";
import { toast } from "react-toastify";

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { const r = await usersApi.list(); setUsers(r.data || []); }
    catch { toast.error("Không thể tải danh sách người dùng"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (id === me?.id) return toast.error("Không thể xóa tài khoản của chính mình");
    if (!confirm("Xóa người dùng này?")) return;
    try { await usersApi.remove(id); toast.success("Đã xóa người dùng"); load(); }
    catch (err) { toast.error(err.response?.data?.detail || "Không thể xóa"); }
  };

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[20px] font-semibold text-[#1d1d1f]">Người dùng</h1>

      {loading ? <Spinner /> : (
        <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.06]">
                {["#", "Tên", "Email", "Vai trò", "Trạng thái", "Ngày tạo", ""].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-medium text-[#8e8e93] uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.length === 0 && (
                <tr><td colSpan={7} className="text-center py-10 text-[13px] text-[#8e8e93]">Không có người dùng</td></tr>
              )}
              {users.map((u) => (
                <tr key={u.id} className="border-b border-black/[0.04] last:border-0 hover:bg-[#fafafa] transition-colors">
                  <td className="px-5 py-3 text-[13px] text-[#8e8e93]">#{u.id}</td>
                  <td className="px-5 py-3 text-[13px] font-medium text-[#1d1d1f]">{u.name}</td>
                  <td className="px-5 py-3 text-[13px] text-[#6e6e73]">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${u.role === "admin" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-600"}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${u.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                      {u.is_active ? "Hoạt động" : "Bị khóa"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-[13px] text-[#8e8e93]">
                    {new Date(u.created_at).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="px-5 py-3">
                    {u.id !== me?.id && (
                      <button onClick={() => handleDelete(u.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors">
                        <Trash2 size={14} className="text-[#e53e3e]" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
