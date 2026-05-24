import client from "./client";

export const ordersApi = {
  create: (data) => client.post("/orders", data),
  list: () => client.get("/orders"),
  getById: (id) => client.get(`/orders/${id}`),
  byUser: (userId) => client.get(`/orders/by-user/${userId}`),
  updateStatus: (id, status) => client.patch(`/orders/${id}/status`, { status }),
  cancel: (id) => client.delete(`/orders/${id}`),
};
