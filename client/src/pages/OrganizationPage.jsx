import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Building2, Users, FolderGit2, Plus, UserPlus, Shield, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userOrgApi } from '../services/api';

export default function OrganizationPage() {
  const { slug } = useParams();
  const { user } = useAuth();

  const [org, setOrg] = useState(null);
  const [members, setMembers] = useState([]);
  const [repositories, setRepositories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add member modal
  const [showAddMember, setShowAddMember] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newRole, setNewRole] = useState('member');
  const [addError, setAddError] = useState('');

  const fetchOrg = async () => {
    try {
      const res = await userOrgApi.getOrg(slug);
      if (res.data.success) {
        setOrg(res.data.organization);
        setMembers(res.data.members);
        setRepositories(res.data.repositories);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrg();
  }, [slug]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddError('');
    try {
      await userOrgApi.addOrgMember(org._id, { username: newUsername, role: newRole });
      setShowAddMember(false);
      setNewUsername('');
      fetchOrg();
    } catch (err) {
      setAddError(err.response?.data?.message || 'Failed to add member');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading organization...</div>;
  }

  if (!org) {
    return <div className="p-12 text-center text-xs text-gray-500">Organization @{slug} not found.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Org Header */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-2xs mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={org.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${org.slug}`}
            alt={org.name}
            className="w-16 h-16 rounded-xl border border-gray-200 object-cover"
          />
          <div>
            <h1 className="text-xl font-bold text-gray-900">{org.name}</h1>
            <div className="text-gray-500 text-xs font-mono">@{org.slug}</div>
            <p className="text-xs text-gray-600 mt-1 max-w-xl">{org.description}</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddMember(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-2xs self-start sm:self-auto transition"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add Member</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Repositories List */}
        <div className="md:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-gray-500" />
              <span>Repositories ({repositories.length})</span>
            </h2>
            <Link
              to="/new"
              className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> New repository
            </Link>
          </div>

          <div className="space-y-3">
            {repositories.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400 text-xs">
                No repositories in this organization yet.
              </div>
            ) : (
              repositories.map((repo) => (
                <div
                  key={repo._id}
                  className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs hover:border-gray-300 transition text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Link
                      to={`/${org.slug}/${repo.slug}`}
                      className="text-sm font-bold text-blue-600 hover:underline"
                    >
                      {repo.name}
                    </Link>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-50 border border-gray-200 text-gray-600">
                      {repo.visibility}
                    </span>
                  </div>
                  <p className="text-gray-600 text-xs mt-1">{repo.description}</p>
                  <div className="mt-3 flex items-center gap-3 text-gray-400 text-[11px] font-mono">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5" /> {repo.starsCount || 0}
                    </span>
                    <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Members Sidebar */}
        <div className="md:col-span-4 space-y-4">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-2xs text-xs">
            <h2 className="text-xs font-bold text-gray-900 flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-gray-500" />
              <span>Members ({members.length})</span>
            </h2>

            <div className="divide-y divide-gray-100">
              {members.map((m) => (
                <div key={m._id} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={m.user?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${m.user?.username}`}
                      alt={m.user?.username}
                      className="w-7 h-7 rounded-full border border-gray-200"
                    />
                    <div>
                      <Link to={`/${m.user?.username}`} className="font-semibold text-gray-800 hover:text-blue-600">
                        {m.user?.name || m.user?.username}
                      </Link>
                      <div className="text-gray-400 text-[10px] font-mono">@{m.user?.username}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 capitalize">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-sm w-full p-5 text-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-3">Add member to {org.name}</h3>
            {addError && (
              <div className="mb-3 p-2 bg-red-50 border border-red-200 text-red-600 rounded">
                {addError}
              </div>
            )}
            <form onSubmit={handleAddMember} className="space-y-3">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. sarah"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:border-blue-500 bg-white"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="px-3 py-1.5 border border-gray-300 rounded text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded"
                >
                  Add member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
