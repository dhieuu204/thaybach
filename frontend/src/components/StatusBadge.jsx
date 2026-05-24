const styles = {
  pending:   "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  shipped:   "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  active:    "bg-green-100 text-green-700",
  inactive:  "bg-gray-100 text-gray-500",
};

const labels = {
  pending: "Chờ xác nhận", confirmed: "Đã xác nhận",
  shipped: "Đang giao", delivered: "Đã giao", cancelled: "Đã hủy",
  active: "Hoạt động", inactive: "Ẩn",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${styles[status] || "bg-gray-100 text-gray-600"}`}>
      {labels[status] || status}
    </span>
  );
}
