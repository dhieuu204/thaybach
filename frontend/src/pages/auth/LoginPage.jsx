import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { authApi } from "@/api/users";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.login(form);
      const token = res.data.access_token || res.data.token;
      if (!token) throw new Error("No token returned");
      localStorage.setItem("token", token);
      const meRes = await authApi.me();
      const user = meRes.data?.data || meRes.data;
      login(user, token);
      toast.success("Đăng nhập thành công!");
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      localStorage.removeItem("token");
      toast.error(err.response?.data?.detail || err.response?.data?.message || "Sai email hoặc mật khẩu");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#fafafa]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-[28px] font-semibold text-[#1d1d1f]">Đăng nhập</h1>
          <p className="mt-1 text-[13px] text-[#6e6e73]">Chào mừng trở lại</p>
        </div>

        <form onSubmit={onSubmit} className="bg-white rounded-2xl border border-black/[0.08] p-8 flex flex-col gap-4">
          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">Email</label>
            <input
              name="email" type="email" value={form.email} onChange={onChange} required
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#c7c7cc] bg-white px-3 py-2.5 text-[14px] text-[#1d1d1f] placeholder-[#8e8e93] outline-none transition-all focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">Mật khẩu</label>
            <input
              name="password" type="password" value={form.password} onChange={onChange} required
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#c7c7cc] bg-white px-3 py-2.5 text-[14px] text-[#1d1d1f] placeholder-[#8e8e93] outline-none transition-all focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20"
            />
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full mt-1 rounded-xl bg-[#0071e3] py-2.5 text-[14px] font-semibold text-white hover:bg-[#0058b0] transition-colors disabled:opacity-50"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <p className="text-center mt-4 text-[13px] text-[#6e6e73]">
          Chưa có tài khoản?{" "}
          <Link to="/register" className="text-[#0071e3] hover:underline font-medium">Đăng ký</Link>
        </p>
      </div>
    </div>
  );
}
