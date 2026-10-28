import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/api`
  : '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Interceptor to inject JWT Authorization token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor to handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateTripUserId: (trip_user_id) => api.put('/auth/me/trip-user-id', { trip_user_id }),
  logout: () => api.post('/auth/logout'),
};

export const expenseAPI = {
  list: (params) => api.get('/expenses', { params }),
  get: (id) => api.get(`/expenses/${id}`),
  create: (data) => api.post('/expenses', data),
  update: (id, data) => api.put(`/expenses/${id}`, data),
  delete: (id) => api.delete(`/expenses/${id}`),
  exportCSV: async () => {
    const response = await api.get('/expenses/export/csv', { responseType: 'blob' });
    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `expenses_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const analyticsAPI = {
  get: (params) => api.get('/analytics', { params }),
  chat: (message, history = []) => api.post('/analytics/chat', { message, history }),
};

export const budgetAPI = {
  list: () => api.get('/budgets'),
  set: (month, amount, category = 'All categories') => api.put(`/budgets/${month}`, { month, category, amount }),
  delete: (month, category = 'All categories') => api.delete(`/budgets/${month}`, { params: { category } }),
};

export const subscriptionAPI = {
  list: () => api.get('/subscriptions'),
  create: (data) => api.post('/subscriptions', data),
  update: (id, data) => api.put(`/subscriptions/${id}`, data),
  pay: (id, due_on) => api.post(`/subscriptions/${id}/pay`, { due_on }),
  delete: (id) => api.delete(`/subscriptions/${id}`),
};

export const goalAPI = {
  list: () => api.get('/goals'),
  create: (data) => api.post('/goals', data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  contribute: (id, amount) => api.post(`/goals/${id}/contributions`, { amount }),
  delete: (id) => api.delete(`/goals/${id}`),
};

export const investmentAPI = {
  list: () => api.get('/investments'),
  create: (data) => api.post('/investments', data),
  update: (id, data) => api.put(`/investments/${id}`, data),
  delete: (id) => api.delete(`/investments/${id}`),
};

export const tripAPI = {
  list: () => api.get('/trips'),
  create: (data) => api.post('/trips', data),
  get: (id) => api.get(`/trips/${id}`),
  searchMember: (id, trip_user_id) => api.get(`/trips/${id}/members/search`, { params: { trip_user_id } }),
  addMember: (id, trip_user_id) => api.post(`/trips/${id}/members`, { trip_user_id }),
  removeMember: (id, user_id) => api.delete(`/trips/${id}/members/${user_id}`),
  listExpenses: (id) => api.get(`/trips/${id}/expenses`),
  createExpense: (id, data) => api.post(`/trips/${id}/expenses`, data),
  deleteExpense: (tripId, expenseId) => api.delete(`/trips/${tripId}/expenses/${expenseId}`),
  delete: (id) => api.delete(`/trips/${id}`),
};

export default api;
