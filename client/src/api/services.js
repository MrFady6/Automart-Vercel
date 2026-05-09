import api from "./client";

export const authApi = {
  login: (payload) => api.post("/auth/login", payload),
  register: (payload) => api.post("/auth/register", payload),
  me: () => api.get("/auth/me"),
  updateProfile: (payload) => api.patch("/auth/profile", payload),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload),
  resetPassword: (payload) => api.post("/auth/reset-password", payload),
};

export const metaApi = {
  options: () => api.get("/meta"),
  stats: () => api.get("/meta/stats"),
};

export const locationApi = {
  nearestCity: (payload) => api.post("/location/nearest-city", payload),
};

export const aiApi = {
  estimatePrice: (payload) => api.post("/ai/estimate-price", payload),
};

export const listingApi = {
  list: (params) => api.get("/listings", { params }),
  mine: () => api.get("/listings/seller/mine"),
  one: (id) => api.get(`/listings/${id}`),
  create: (payload) => api.post("/listings", payload),
  update: (id, payload) => api.patch(`/listings/${id}`, payload),
  remove: (id) => api.delete(`/listings/${id}`),
  verify: (id, payload) => api.post(`/listings/${id}/verify`, payload),
};

export const uploadApi = {
  uploadImages: (formData) =>
    api.post("/uploads", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export const chatApi = {
  users: (params) => api.get("/chat/users", { params }),
  threads: () => api.get("/chat/threads"),
  createThread: (listingId) => api.post("/chat/threads", { listingId }),
  createDirectThread: (recipientId) => api.post("/chat/threads/direct", { recipientId }),
  messages: (threadId) => api.get(`/chat/threads/${threadId}/messages`),
  markSeen: (threadId) => api.post(`/chat/threads/${threadId}/seen`),
  sendMessage: (threadId, text) => api.post(`/chat/threads/${threadId}/messages`, { text }),
};

export const adminApi = {
  overview: () => api.get("/admin/overview"),
  database: () => api.get("/admin/database"),
  users: () => api.get("/admin/users"),
  listings: () => api.get("/admin/listings"),
  chatThreads: () => api.get("/admin/chat/threads"),
  chatMessages: (threadId) => api.get(`/admin/chat/threads/${threadId}/messages`),
  reviewChatThread: (threadId, payload) => api.patch(`/admin/chat/threads/${threadId}/review`, payload),
  createUser: (payload) => api.post("/admin/users", payload),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload),
  setUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, { status }),
  moderateListing: (id, payload) => api.patch(`/admin/listings/${id}/moderate`, payload),
};
