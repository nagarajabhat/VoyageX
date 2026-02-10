import API from './api';

// Admin login
export const adminLogin = async (email, password, rememberMe = false) => {
  try {
    const response = await API.post('/admin/login', { email, password, rememberMe });
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Admin login failed';
    throw new Error(errorMessage);
  }
};

// Admin logout
export const adminLogout = async () => {
  try {
    const response = await API.post('/admin/logout');
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Logout failed';
    throw new Error(errorMessage);
  }
};

// Get dashboard stats
export const getAdminStats = async () => {
  try {
    const response = await API.get('/admin/stats');
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Failed to fetch stats';
    throw new Error(errorMessage);
  }
};

// Get all users
export const getAllUsers = async () => {
  try {
    const response = await API.get('/admin/users');
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Failed to fetch users';
    throw new Error(errorMessage);
  }
};

// Get all admins
export const getAllAdmins = async () => {
  try {
    const response = await API.get('/admin/admins');
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Failed to fetch admins';
    throw new Error(errorMessage);
  }
};

// Delete user
export const deleteUser = async (userId) => {
  try {
    const response = await API.delete(`/admin/users/${userId}`);
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Failed to delete user';
    throw new Error(errorMessage);
  }
};

// Update user role
export const updateUserRole = async (userId, role) => {
  try {
    const response = await API.put(`/admin/users/${userId}/role`, { role });
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.msg || error.message || 'Failed to update role';
    throw new Error(errorMessage);
  }
};

const adminPanelApi = {
  adminLogin,
  adminLogout,
  getAdminStats,
  getAllUsers,
  getAllAdmins,
  deleteUser,
  updateUserRole
};

export default adminPanelApi;
