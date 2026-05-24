import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { authApi } from "@/api/users";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.register(form);
      toast.success("Đăng ký thành công! Hãy đăng nhập.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Đăng ký thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#fafafa]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-[28px] font-semibold text-[#1d1d1f]">Đăng ký</h1>
          <p className="mt-1 text-[13px] text-[#6e6e73]">Tạo tài khoản mới</p>
        </div>

        <form onSubmit={onSubmit} className="bg-white rounded-2xl border border-black/[0.08] p-8 flex flex-col gap-4">
          {[
            { name: "name", label: "Họ và tên", type: "text", placeholder: "Nguyễn Văn A" },
            { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
            { name: "password", label: "Mật khẩu", type: "password", placeholder: "Tối thiểu 6 ký tự" },
          ].map(({ name, label, type, placeholder }) => (
            <div key={name}>
              <label className="block text-[12px] font-medium text-[#1d1d1f] mb-1.5">{label}</label>
              <input
                name={name} type={type} value={form[name]} onChange={onChange} required
                placeholder={placeholder}
                className="w-full rounded-xl border border-[#c7c7cc] bg-white px-3 py-2.5 text-[14px] text-[#1d1d1f] placeholder-[#8e8e93] outline-none transition-all focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20"
              />
            </div>
          ))}
          <button
            type="submit" disabled={loading}
            className="w-full mt-1 rounded-xl bg-[#0071e3] py-2.5 text-[14px] font-semibold text-white hover:bg-[#0058b0] transition-colors disabled:opacity-50"
          >
            {loading ? "Đang xử lý..." : "Đăng ký"}
          </button>
        </form>

        <p className="text-center mt-4 text-[13px] text-[#6e6e73]">
          Đã có tài khoản?{" "}
          <Link to="/login" className="text-[#0071e3] hover:underline font-medium">Đăng nhập</Link>
        </p>
      </div>
    </div>
  );
}
