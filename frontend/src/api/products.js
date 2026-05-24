import client from "./client";

export const productsApi = {
  list: (params) => client.get("/products", { params }),
  getById: (id) => client.get(`/products/${id}`),
  categories: () => client.get("/products/categories/list"),
  create: (data) => client.post("/products", data),
  update: (id, data) => client.put(`/products/${id}`, data),
  remove: (id) => client.delete(`/products/${id}`),
};
