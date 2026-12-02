import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { User, FolderGit2, Activity, Star, Clock, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userOrgApi } from '../services/api';

export default function UserProfile() {
  const { username } = useParams();
  const { user: currentUser } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [repositories, setRepositories] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activeTab, setActiveTab] = useState('repositories');
  const [loading, setLoading] = useState(true);

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');

  const isOwnProfile = currentUser && currentUser.username === username;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await userOrgApi.getUserProfile(username);
        if (res.data.success) {
          setProfileUser(res.data.user);
          setRepositories(res.data.repositories);
          setActivities(res.data.activities);
          setEditName(res.data.user.name);
          setEditBio(res.data.user.biography || '');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [username]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await userOrgApi.updateMe({ name: editName, biography: editBio });
      if (res.data.success) {
        setProfileUser(res.data.user);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading user profile...</div>;
  }

  if (!profileUser) {
    return <div className="p-12 text-center text-xs text-gray-500">User @{username} not found.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left Column: User Card */}
        <aside className="md:col-span-4 space-y-4">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-2xs text-center md:text-left">
            <img
              src={profileUser.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${profileUser.username}`}
              alt={profileUser.username}
              className="w-40 h-40 rounded-full border-4 border-gray-100 mx-auto md:mx-0 shadow-sm object-cover mb-4"
            />
            <h1 className="text-xl font-bold text-gray-900">{profileUser.name}</h1>
            <div className="text-gray-500 text-xs font-mono">@{profileUser.username}</div>

            <div className="mt-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                {profileUser.role}
              </span>
            </div>

            {profileUser.biography && (
              <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                {profileUser.biography}
              </p>
            )}

            {isOwnProfile && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="w-full mt-4 flex items-center justify-center gap-1.5 py-1.5 px-3 bg-gray-50 hover:bg-gray-100 border border-gray-300 rounded-md text-xs font-medium text-gray-700 transition"
              >
                <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                <span>Edit profile</span>
              </button>
            )}

            {isEditing && (
              <form onSubmit={handleSaveProfile} className="mt-4 pt-4 border-t border-gray-100 space-y-3 text-left text-xs">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Biography</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full h-20 px-2.5 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 py-1 px-2 border border-gray-300 rounded text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-1 px-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}
          </div>
        </aside>

        {/* Right Column: Tabbed Content */}
        <main className="md:col-span-8 space-y-4">
          {/* Tabs */}
          <div className="flex items-center gap-2 border-b border-gray-200 text-xs font-medium">
            <button
              onClick={() => setActiveTab('repositories')}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition ${
                activeTab === 'repositories'
                  ? 'border-blue-600 text-gray-900 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <FolderGit2 className="w-4 h-4" />
              <span>Repositories ({repositories.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition ${
                activeTab === 'activity'
                  ? 'border-blue-600 text-gray-900 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Public Activity ({activities.length})</span>
            </button>
          </div>

          {/* Repositories tab */}
          {activeTab === 'repositories' && (
            <div className="space-y-3">
              {repositories.length === 0 ? (
                <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400 text-xs">
                  No public repositories hosted yet.
                </div>
              ) : (
                repositories.map((repo) => (
                  <div
                    key={repo._id}
                    className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs hover:border-gray-300 transition text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/${profileUser.username}/${repo.slug}`}
                        className="text-sm font-bold text-blue-600 hover:underline"
                      >
                        {repo.name}
                      </Link>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-50 border border-gray-200 text-gray-600">
                        {repo.visibility}
                      </span>
                    </div>
                    <p className="text-gray-600 text-xs mt-1.5">{repo.description || 'No description provided.'}</p>
                    <div className="mt-3 flex items-center gap-4 text-gray-400 text-[11px] font-mono">
                      <span className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-gray-400" />
                        <span>{repo.starsCount || 0}</span>
                      </span>
                      <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Activity tab */}
          {activeTab === 'activity' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-2xs divide-y divide-gray-100 text-xs">
              {activities.length === 0 ? (
                <div className="p-8 text-center text-gray-400">No public activity recorded.</div>
              ) : (
                activities.map((act) => (
                  <div key={act._id} className="p-4 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-gray-900">{act.eventType}</span>{' '}
                      <span className="text-gray-600">{act.entityType}</span>{' '}
                      {act.repository && (
                        <Link
                          to={`/${profileUser.username}/${act.repository.slug}`}
                          className="font-semibold text-blue-600 hover:underline"
                        >
                          {act.repository.name}
                        </Link>
                      )}
                    </div>
                    <span className="text-gray-400 text-[11px]">
                      {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
