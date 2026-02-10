import API from './api';

export const registerAdmin = async (name, email, password, adminSecret) => {
  try {
    console.log('Attempting admin registration...');
    const response = await API.post('/auth/admin/signup', { name, email, password, adminSecret });
    return response.data;
  } catch (error) {
    console.error('Admin Registration API error:', error);
    const errorMessage = error.response?.data?.msg || error.message || 'Admin registration failed';
    throw new Error(errorMessage);
  }
};

export const loginAdmin = async (email, password, rememberMe) => {
  try {
    console.log('Attempting admin login...');
    const response = await API.post('/auth/admin/login', { email, password, rememberMe });
    return response.data;
  } catch (error) {
    console.error('Admin Login API error:', error);
    const errorMessage = error.response?.data?.msg || error.message || 'Admin login failed';
    throw new Error(errorMessage);
  }
};

const adminAuthApi = { registerAdmin, loginAdmin };
export default adminAuthApi;
