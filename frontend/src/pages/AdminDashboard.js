import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getAdminStats, getAllUsers, getAllAdmins, deleteUser, updateUserRole } from '../api/adminPanel';
import { motion } from 'framer-motion';
import { 
  ArrowRightIcon, 
  UsersIcon, 
  ShieldCheckIcon, 
  ExclamationTriangleIcon,
  TrashIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  ClockIcon,
  LockClosedIcon,
  LockOpenIcon,
  EyeIcon,
  EyeSlashIcon,
  DocumentTextIcon,
  CalendarIcon
} from '@heroicons/react/24/solid';

const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedUser, setSelectedUser] = useState(null);
  const [editingRole, setEditingRole] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [activityHistory, setActivityHistory] = useState([]);
  const [userPermissions, setUserPermissions] = useState({});
  const [editingPermissions, setEditingPermissions] = useState(null);

  useEffect(() => {
    // Check if user is admin
    if (!user || !user.isAdmin) {
      navigate('/admin/login');
      return;
    }

    fetchDashboardData();
  }, [user, navigate]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsData, usersData, adminsData] = await Promise.all([
        getAdminStats(),
        getAllUsers(),
        getAllAdmins()
      ]);

      setStats(statsData);
      setUsers(usersData.users || []);
      setAdmins(adminsData.admins || []);

      // Initialize activity history
      const history = [
        { id: 1, action: 'Dashboard loaded', user: user?.name, timestamp: new Date(), type: 'load' },
        { id: 2, action: 'Data synced', user: 'System', timestamp: new Date(Date.now() - 300000), type: 'sync' }
      ];
      setActivityHistory(history);

      // Initialize permissions for users
      const perms = {};
      (usersData.users || []).forEach((u, idx) => {
        perms[u._id] = {
          canViewProfile: true,
          canEditProfile: u.isAdmin,
          canDelete: u.isAdmin ? false : true,
          canPromote: true,
          canSuspend: false
        };
      });
      setUserPermissions(perms);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      setIsUpdating(true);
      await deleteUser(userId);
      setUsers(users.filter(u => u._id !== userId));
      
      // Log activity
      const newActivity = {
        id: activityHistory.length + 1,
        action: `User deleted`,
        user: user?.name,
        timestamp: new Date(),
        type: 'delete'
      };
      setActivityHistory([newActivity, ...activityHistory.slice(0, 9)]);

      setDeleteConfirm(null);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to delete user');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      setIsUpdating(true);
      const result = await updateUserRole(userId, newRole);
      
      // Update users list
      setUsers(users.map(u => u._id === userId ? { ...u, role: newRole, isAdmin: newRole === 'admin' } : u));
      
      // Update admins list if role changed to admin
      if (newRole === 'admin' && !admins.find(a => a._id === userId)) {
        setAdmins([...admins, { ...result.user, isAdmin: true }]);
      }

      // Log activity
      const newActivity = {
        id: activityHistory.length + 1,
        action: `User ${userId} promoted to admin`,
        user: user?.name,
        timestamp: new Date(),
        type: 'promotion'
      };
      setActivityHistory([newActivity, ...activityHistory.slice(0, 9)]);
      
      setEditingRole(null);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to update role');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header with Logout */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-start mb-8"
        >
          <div>
            <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-slate-400">Welcome back, <span className="text-blue-400">{user?.name}</span></p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded-lg text-red-300 transition-colors"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            Logout
          </button>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ExclamationTriangleIcon className="w-5 h-5" />
                {error}
              </div>
              <button onClick={() => setError(null)} className="hover:text-red-100">
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-4 mb-8 border-b border-white/10 overflow-x-auto">
          {['overview', 'users', 'activity', 'permissions', 'admins'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-medium transition-colors capitalize whitespace-nowrap ${
                activeTab === tab
                  ? 'text-blue-400 border-b-2 border-blue-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && stats && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8"
          >
            {/* Total Users Card */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 backdrop-blur-md border border-blue-500/30 rounded-2xl p-6 hover:border-blue-500/60 transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-300 text-sm mb-1">Total Users</p>
                  <p className="text-4xl font-bold">{stats.totalUsers}</p>
                </div>
                <div className="bg-blue-500/30 p-4 rounded-full">
                  <UsersIcon className="w-8 h-8 text-blue-400" />
                </div>
              </div>
            </motion.div>

            {/* Total Admins Card */}
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 backdrop-blur-md border border-purple-500/30 rounded-2xl p-6 hover:border-purple-500/60 transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-300 text-sm mb-1">Total Admins</p>
                  <p className="text-4xl font-bold">{stats.totalAdmins}</p>
                </div>
                <div className="bg-purple-500/30 p-4 rounded-full">
                  <ShieldCheckIcon className="w-8 h-8 text-purple-400" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Name</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Email</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Joined</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length > 0 ? (
                      users.map((u) => (
                        <tr key={u._id} className="border-b border-white/5 hover:bg-white/5 transition">
                          <td className="px-6 py-4 text-sm">{u.name}</td>
                          <td className="px-6 py-4 text-sm text-slate-300">{u.email}</td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2">
                              <button
                                onClick={() => setEditingRole(u._id)}
                                disabled={isUpdating}
                                className="p-2 hover:bg-yellow-500/20 rounded-lg text-yellow-400 transition-colors disabled:opacity-50"
                                title="Promote to Admin"
                              >
                                <PencilIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(u._id)}
                                disabled={isUpdating}
                                className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors disabled:opacity-50"
                                title="Delete User"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="px-6 py-8 text-center text-slate-400">
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Admins Tab */}
        {activeTab === 'admins' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Name</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Email</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Role</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.length > 0 ? (
                      admins.map((admin) => (
                        <tr key={admin._id} className="border-b border-white/5 hover:bg-white/5 transition">
                          <td className="px-6 py-4 text-sm">{admin.name}</td>
                          <td className="px-6 py-4 text-sm text-slate-300">{admin.email}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs">
                              {admin.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-400">
                            {new Date(admin.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="px-6 py-8 text-center text-slate-400">
                          No admins found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Activity History Tab */}
        {activeTab === 'activity' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <ClockIcon className="w-6 h-6 text-blue-400" />
              Activity History
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {activityHistory.length > 0 ? (
                activityHistory.map((activity) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white/5 backdrop-blur-md border border-white/10 rounded-lg p-4 hover:border-white/20 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${
                            activity.type === 'load' ? 'bg-blue-400' :
                            activity.type === 'sync' ? 'bg-green-400' :
                            activity.type === 'promotion' ? 'bg-purple-400' :
                            'bg-red-400'
                          }`}></div>
                          <p className="font-medium text-white">{activity.action}</p>
                        </div>
                        <p className="text-sm text-slate-400 mt-1 ml-6">
                          By: <span className="text-slate-300">{activity.user}</span>
                        </p>
                      </div>
                      <p className="text-xs text-slate-500 whitespace-nowrap ml-4">
                        {activity.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-center text-slate-400 py-8">
                  No activity recorded yet
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Permissions Manager Tab */}
        {activeTab === 'permissions' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <LockClosedIcon className="w-6 h-6 text-emerald-400" />
              Permission Manager
            </h3>
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">User</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">View Profile</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Edit Profile</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Delete User</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Promote</th>
                      <th className="px-6 py-4 text-left text-slate-300 text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length > 0 ? (
                      users.map((u) => {
                        const perms = userPermissions[u._id] || {};
                        return (
                          <tr key={u._id} className="border-b border-white/5 hover:bg-white/5 transition">
                            <td className="px-6 py-4 text-sm font-medium">{u.name}</td>
                            <td className="px-6 py-4 text-sm">
                              <span className={`px-3 py-1 rounded-full text-xs ${
                                perms.canViewProfile 
                                  ? 'bg-green-500/20 text-green-300' 
                                  : 'bg-gray-500/20 text-gray-300'
                              }`}>
                                {perms.canViewProfile ? 'Allowed' : 'Denied'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm">
                              <span className={`px-3 py-1 rounded-full text-xs ${
                                perms.canEditProfile 
                                  ? 'bg-green-500/20 text-green-300' 
                                  : 'bg-gray-500/20 text-gray-300'
                              }`}>
                                {perms.canEditProfile ? 'Allowed' : 'Denied'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm">
                              <span className={`px-3 py-1 rounded-full text-xs ${
                                perms.canDelete 
                                  ? 'bg-orange-500/20 text-orange-300' 
                                  : 'bg-gray-500/20 text-gray-300'
                              }`}>
                                {perms.canDelete ? 'Allowed' : 'Denied'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm">
                              <span className={`px-3 py-1 rounded-full text-xs ${
                                perms.canPromote 
                                  ? 'bg-purple-500/20 text-purple-300' 
                                  : 'bg-gray-500/20 text-gray-300'
                              }`}>
                                {perms.canPromote ? 'Allowed' : 'Denied'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm">
                              <button
                                onClick={() => setEditingPermissions(u._id)}
                                className="px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 rounded text-blue-300 transition-colors text-xs"
                              >
                                Configure
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="6" className="px-6 py-8 text-center text-slate-400">
                          No users found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Action Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:shadow-lg hover:shadow-blue-500/50 rounded-lg font-semibold transition-all"
          >
            Back to Home
            <ArrowRightIcon className="w-5 h-5" />
          </Link>
        </motion.div>

        {/* Edit Role Modal */}
        {editingRole && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setEditingRole(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full"
            >
              <h3 className="text-xl font-bold mb-4">Promote User to Admin?</h3>
              <p className="text-slate-300 mb-6">
                This will grant admin access to this user. This action can be reversed.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => handleUpdateRole(editingRole, 'admin')}
                  disabled={isUpdating}
                  className="flex-1 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/50 rounded-lg text-green-300 font-medium transition-colors disabled:opacity-50"
                >
                  <CheckIcon className="w-4 h-4 inline mr-2" />
                  Promote
                </button>
                <button
                  onClick={() => setEditingRole(null)}
                  disabled={isUpdating}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 max-w-sm w-full"
            >
              <h3 className="text-xl font-bold mb-2 text-red-400">Delete User?</h3>
              <p className="text-slate-300 mb-6">
                This action cannot be undone. The user and all associated data will be permanently deleted.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => handleDeleteUser(deleteConfirm)}
                  disabled={isUpdating}
                  className="flex-1 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded-lg text-red-300 font-medium transition-colors disabled:opacity-50"
                >
                  <TrashIcon className="w-4 h-4 inline mr-2" />
                  Delete
                </button>
                <button
                  onClick={() => setDeleteConfirm(null)}
                  disabled={isUpdating}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Permission Configuration Modal */}
        {editingPermissions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setEditingPermissions(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-96 overflow-y-auto"
            >
              <h3 className="text-xl font-bold mb-4">Configure User Permissions</h3>
              <p className="text-slate-400 text-sm mb-6">
                User: <span className="text-white font-medium">{users.find(u => u._id === editingPermissions)?.name}</span>
              </p>

              <div className="space-y-4 mb-6">
                {userPermissions[editingPermissions] && Object.entries(userPermissions[editingPermissions]).map(([perm, value]) => (
                  <div key={perm} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10">
                    <label className="flex items-center gap-2 cursor-pointer flex-1">
                      <div className={`w-2 h-2 rounded-full ${value ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                      <span className="capitalize text-sm font-medium">
                        {perm.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                    </label>
                    <button
                      onClick={() => {
                        setUserPermissions({
                          ...userPermissions,
                          [editingPermissions]: {
                            ...userPermissions[editingPermissions],
                            [perm]: !value
                          }
                        });
                      }}
                      className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                        value
                          ? 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
                          : 'bg-gray-500/20 text-gray-300 hover:bg-gray-500/30'
                      }`}
                    >
                      {value ? <LockOpenIcon className="w-4 h-4 inline mr-1" /> : <LockClosedIcon className="w-4 h-4 inline mr-1" />}
                      {value ? 'Allow' : 'Deny'}
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setEditingPermissions(null)}
                  className="flex-1 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/50 rounded-lg text-green-300 font-medium transition-colors"
                >
                  <CheckIcon className="w-4 h-4 inline mr-2" />
                  Save Changes
                </button>
                <button
                  onClick={() => setEditingPermissions(null)}
                  className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
