import client from "./client";

export const inventoryApi = {
  list: () => client.get("/inventory"),
  getByProduct: (productId) => client.get(`/inventory/${productId}`),
  update: (productId, data) => client.put(`/inventory/${productId}`, data),
};
