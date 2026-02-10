import API from './api';

export const registerUser = async (name, email, password) => {
  try {
    console.log('Attempting registration...');
    const response = await API.post('/auth/signup', { name, email, password });
    return response.data;
  } catch (error) {
    console.error('Registration API error:', error);
    const errorMessage = error.response?.data?.msg || error.message || 'Registration failed';
    throw new Error(errorMessage);
  }
};

export const loginUser = async (email, password, rememberMe) => {
  try {
    console.log('Attempting login...');
    const response = await API.post('/auth/login', { email, password, rememberMe });
    return response.data;
  } catch (error) {
    console.error('Login API error:', error);
    const errorMessage = error.response?.data?.msg || error.message || 'Login failed';
    throw new Error(errorMessage);
  }
};

export const changePassword = async ({ currentPassword, newPassword }) => {
  try {
    console.log('Attempting to change password...');
    const response = await API.put('/auth/change-password', { currentPassword, newPassword });
    return response.data;
  } catch (error) {
    console.error('Change Password API error:', error);
    const errorMessage = error.response?.data?.msg || error.message || 'Password change failed';
    throw new Error(errorMessage);
  }
};

export const testAuthAPI = async () => {
  try {
    const response = await API.get('/auth/test');
    return response.data;
  } catch (error) {
    console.error('Auth API test failed:', error);
    throw new Error('Auth API connection failed');
  }
};

const authApi = { registerUser, loginUser, changePassword, testAuthAPI };
export default authApi;