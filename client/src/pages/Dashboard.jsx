import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderGit2,
  Plus,
  GitPullRequest,
  CircleDot,
  Star,
  Activity,
  ShieldCheck,
  Search,
  Building2,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { repoApi, searchAndNotifApi } from '../services/api';

export default function Dashboard() {
  const { user } = useAuth();
  const [repositories, setRepositories] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [repoFilter, setRepoFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [reposRes, activityRes] = await Promise.all([
          repoApi.getRepositories(),
          searchAndNotifApi.getActivity({ limit: 20 })
        ]);

        if (reposRes.data.success) {
          setRepositories(reposRes.data.repositories);
        }
        if (activityRes.data.success) {
          setActivities(activityRes.data.activities);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredRepos = repositories.filter((r) =>
    r.name.toLowerCase().includes(repoFilter.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Repositories List */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-gray-900 text-xs">Top Repositories</span>
              <Link
                to="/new"
                className="flex items-center gap-1 px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded-md text-xs font-semibold shadow-2xs transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </Link>
            </div>

            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Find a repository..."
                value={repoFilter}
                onChange={(e) => setRepoFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1 max-h-96 overflow-y-auto divide-y divide-gray-50">
              {filteredRepos.length === 0 ? (
                <div className="py-6 text-center text-gray-400 text-xs">
                  No repositories found. Create your first!
                </div>
              ) : (
                filteredRepos.map((repo) => {
                  const ownerName = repo.ownerType === 'Organization' && repo.organization
                    ? repo.organization.slug
                    : (repo.owner?.username || 'user');

                  return (
                    <div key={repo._id} className="py-2 flex items-center justify-between text-xs group">
                      <div className="flex items-center gap-2 truncate">
                        <FolderGit2 className="w-4 h-4 text-gray-400 group-hover:text-blue-600 shrink-0" />
                        <Link
                          to={`/${ownerName}/${repo.slug}`}
                          className="font-semibold text-gray-800 hover:text-blue-600 hover:underline truncate"
                        >
                          {ownerName}/{repo.name}
                        </Link>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1 shrink-0">
                        <Star className="w-3 h-3" /> {repo.starsCount || 0}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs text-xs space-y-2">
            <div className="font-semibold text-gray-900 mb-2">Explore CodeSpace</div>
            <Link
              to="/explore"
              className="flex items-center justify-between p-2 rounded hover:bg-gray-50 text-gray-700 transition"
            >
              <span>Explore Public Repositories</span>
              <span className="text-gray-400">&rarr;</span>
            </Link>
            <Link
              to="/organizations/octocorp"
              className="flex items-center justify-between p-2 rounded hover:bg-gray-50 text-gray-700 transition"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>OctoCorp Organization</span>
              </div>
              <span className="text-gray-400">&rarr;</span>
            </Link>
          </div>
        </aside>

        {/* Right Column: Main Activity Feed & Highlighted PRs */}
        <main className="lg:col-span-8 space-y-6">
          {/* Welcome Banner */}
          <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-6 rounded-xl shadow-sm">
            <h1 className="text-lg font-bold">Welcome to CodeSpace</h1>
            <p className="text-xs text-blue-200 mt-1 max-w-xl leading-relaxed">
              Experience modern Git code hosting equipped with our signature <span className="font-semibold text-white">Pull Request Governance Engine</span>, branch protection policies, required checks, and auditable safe merges.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <Link
                to="/ashish/codespace-engine/pulls/1"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md font-semibold transition"
              >
                <GitPullRequest className="w-4 h-4" />
                <span>Inspect PR #1 Governance Card</span>
              </Link>
              <Link
                to="/ashish/codespace-engine"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-md font-medium transition"
              >
                <span>Browse Engine Code</span>
              </Link>
            </div>
          </div>

          {/* Activity Feed Card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden text-xs">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div className="font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                <span>Recent Platform Activity</span>
              </div>
              <span className="text-gray-400 text-[11px]">Real-time audit events</span>
            </div>

            <div className="divide-y divide-gray-100">
              {activities.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  No recent activity logged yet.
                </div>
              ) : (
                activities.map((act) => (
                  <div key={act._id} className="p-4 flex items-start gap-3 hover:bg-gray-50/70 transition">
                    <img
                      src={act.actor?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${act.actor?.username}`}
                      alt={act.actor?.username}
                      className="w-7 h-7 rounded-full border border-gray-200 shrink-0 mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="text-gray-900">
                        <Link to={`/${act.actor?.username}`} className="font-bold hover:text-blue-600">
                          {act.actor?.username}
                        </Link>{' '}
                        <span className="text-gray-600">
                          {act.eventType === 'created' && act.entityType === 'repository' && 'created repository'}
                          {act.eventType === 'created' && act.entityType === 'issue' && 'opened an issue in'}
                          {act.eventType === 'created' && act.entityType === 'pull_request' && 'opened a pull request in'}
                          {act.eventType === 'merged' && 'merged pull request in'}
                        </span>{' '}
                        {act.repository && (
                          <Link
                            to={`/${act.repository.owner?.username || 'user'}/${act.repository.slug}`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {act.repository.name}
                          </Link>
                        )}
                      </div>

                      {act.metadata && act.metadata.title && (
                        <div className="text-gray-700 font-medium text-xs mt-1 bg-gray-50 px-2.5 py-1.5 rounded border border-gray-200/80">
                          {act.metadata.title}
                        </div>
                      )}

                      <div className="text-gray-400 text-[10px] mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(act.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
