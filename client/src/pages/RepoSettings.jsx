import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Settings, ShieldCheck, Users, Trash2, UserPlus, AlertTriangle } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import { repoApi } from '../services/api';

export default function RepoSettings() {
  const { owner, repo } = useParams();
  const navigate = useNavigate();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [collaborators, setCollaborators] = useState([]);

  // Form states
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [defaultBranch, setDefaultBranch] = useState('main');

  // Add collab
  const [newCollabUsername, setNewCollabUsername] = useState('');
  const [newCollabRole, setNewCollabRole] = useState('contributor');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const [loading, setLoading] = useState(true);

  const fetchRepoData = async () => {
    try {
      const [repoRes, collabRes] = await Promise.all([
        repoApi.getRepoDetail(owner, repo),
        repoApi.getCollaborators(owner, repo)
      ]);

      if (repoRes.data.success) {
        setRepository(repoRes.data.repository);
        setUserRole(repoRes.data.userRole);
        setDescription(repoRes.data.repository.description || '');
        setVisibility(repoRes.data.repository.visibility || 'public');
        setDefaultBranch(repoRes.data.repository.defaultBranch || 'main');
      }
      if (collabRes.data.success) {
        setCollaborators(collabRes.data.collaborators);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepoData();
  }, [owner, repo]);

  const handleUpdateGeneral = async (e) => {
    e.preventDefault();
    try {
      await repoApi.updateRepository(owner, repo, {
        description,
        visibility,
        defaultBranch
      });
      alert('Repository settings updated successfully');
      fetchRepoData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update settings');
    }
  };

  const handleAddCollaborator = async (e) => {
    e.preventDefault();
    if (!newCollabUsername.trim()) return;

    try {
      await repoApi.addCollaborator(owner, repo, {
        username: newCollabUsername.trim(),
        role: newCollabRole
      });
      setNewCollabUsername('');
      fetchRepoData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add collaborator');
    }
  };

  const handleRemoveCollaborator = async (userId) => {
    try {
      await repoApi.removeCollaborator(owner, repo, userId);
      fetchRepoData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove collaborator');
    }
  };

  const handleDeleteRepo = async (e) => {
    e.preventDefault();
    if (deleteConfirm !== repository.name) {
      alert(`Please type "${repository.name}" exactly to confirm deletion.`);
      return;
    }

    try {
      await repoApi.deleteRepository(owner, repo);
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete repository');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading settings...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 text-xs">
        {/* Branch Protection Callout */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-5 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-gray-900 text-sm">Branch Protection & PR Governance</div>
              <div className="text-gray-600 mt-0.5">
                Configure required approvals count, required automated checks, and stale review dismissal.
              </div>
            </div>
          </div>
          <Link
            to={`/${owner}/${repo}/settings/branches`}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold transition shrink-0 shadow-2xs"
          >
            Configure Rules
          </Link>
        </div>

        {/* General Settings */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-2xs space-y-4">
          <h2 className="font-bold text-sm text-gray-900 pb-3 border-b border-gray-100">
            General Settings
          </h2>

          <form onSubmit={handleUpdateGeneral} className="space-y-4">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-20 p-2.5 border border-gray-300 rounded focus:outline-none focus:border-blue-500 resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Default branch</label>
                <input
                  type="text"
                  value={defaultBranch}
                  onChange={(e) => setDefaultBranch(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded bg-white"
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-2xs"
            >
              Save changes
            </button>
          </form>
        </div>

        {/* Collaborators Management */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-2xs space-y-4">
          <h2 className="font-bold text-sm text-gray-900 pb-3 border-b border-gray-100 flex items-center justify-between">
            <span>Collaborators & Roles</span>
            <span className="text-gray-500 font-normal text-xs">{collaborators.length} collaborators</span>
          </h2>

          {/* Add collaborator form */}
          <form onSubmit={handleAddCollaborator} className="flex gap-2">
            <input
              type="text"
              placeholder="Username to invite..."
              value={newCollabUsername}
              onChange={(e) => setNewCollabUsername(e.target.value)}
              className="flex-1 px-3 py-1.5 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
            />
            <select
              value={newCollabRole}
              onChange={(e) => setNewCollabRole(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 rounded bg-white text-xs"
            >
              <option value="maintainer">Maintainer (review & merge)</option>
              <option value="contributor">Contributor (read & write)</option>
              <option value="readonly">Read-only</option>
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded shadow-2xs flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          {/* Collaborator list */}
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-lg overflow-hidden">
            {collaborators.map((c) => (
              <div key={c._id} className="p-3 flex items-center justify-between hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <img
                    src={c.user?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${c.user?.username}`}
                    alt={c.user?.username}
                    className="w-7 h-7 rounded-full border border-gray-200"
                  />
                  <div>
                    <div className="font-bold text-gray-900">{c.user?.name || c.user?.username}</div>
                    <div className="text-gray-500 text-[11px] font-mono">@{c.user?.username}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700 capitalize">
                    {c.role}
                  </span>
                  {c.role !== 'owner' && (
                    <button
                      onClick={() => handleRemoveCollaborator(c.user?._id)}
                      className="text-gray-400 hover:text-red-600"
                      title="Remove collaborator"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-red-50/50 border border-red-200 p-6 rounded-xl shadow-2xs space-y-4">
          <h2 className="font-bold text-sm text-red-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>Danger Zone</span>
          </h2>
          <p className="text-red-700 text-xs">
            Once you delete a repository, there is no going back. The server-side Git repository and all associated issues, pull requests, and commit references will be permanently deleted.
          </p>

          <form onSubmit={handleDeleteRepo} className="pt-2 flex flex-col sm:flex-row gap-3 items-start">
            <input
              type="text"
              placeholder={`Type "${repository.name}" to confirm`}
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              className="px-3 py-1.5 border border-red-300 rounded text-xs bg-white focus:outline-none focus:border-red-600 w-full sm:w-72"
            />
            <button
              type="submit"
              disabled={deleteConfirm !== repository.name}
              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded shadow-2xs disabled:bg-gray-200 disabled:text-gray-400"
            >
              Delete this repository
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
