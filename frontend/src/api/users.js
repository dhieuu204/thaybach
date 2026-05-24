import client from "./client";

export const authApi = {
  login: (data) => client.post("/users/login", data),
  register: (data) => client.post("/users/register", data),
  me: () => client.get("/users/me"),
};

export const usersApi = {
  list: () => client.get("/users"),
  getById: (id) => client.get(`/users/${id}`),
  update: (id, data) => client.put(`/users/${id}`, data),
  remove: (id) => client.delete(`/users/${id}`),
};
