import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  Search, 
  BookOpen, 
  CircleDot, 
  GitPullRequest, 
  Users, 
  Star, 
  GitFork, 
  Lock, 
  Globe,
  ArrowRight
} from 'lucide-react';
import { searchAPI } from '../services/api';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const typeParam = searchParams.get('type') || 'repositories';

  const [query, setQuery] = useState(queryParam);
  const [activeTab, setActiveTab] = useState(typeParam);
  const [results, setResults] = useState({
    repositories: [],
    issues: [],
    pullRequests: [],
    users: []
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQuery(queryParam);
    setActiveTab(typeParam);
    if (queryParam) {
      executeSearch(queryParam, typeParam);
    }
  }, [queryParam, typeParam]);

  const executeSearch = async (searchTerm, type) => {
    if (!searchTerm.trim()) return;
    try {
      setLoading(true);
      const res = await searchAPI.search({ q: searchTerm, type });
      setResults(res.data.data.results || {
        repositories: [],
        issues: [],
        pullRequests: [],
        users: []
      });
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchParams({ q: query, type: activeTab });
  };

  const handleTabChange = (type) => {
    setActiveTab(type);
    setSearchParams({ q: query, type });
  };

  const counts = {
    repositories: results.repositories?.length || 0,
    issues: results.issues?.length || 0,
    pullRequests: results.pullRequests?.length || 0,
    users: results.users?.length || 0
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Search Header Form */}
      <div className="max-w-3xl mx-auto mb-8">
        <form onSubmit={handleSearchSubmit} className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search repositories, code, issues, pull requests, users..."
            className="w-full pl-12 pr-28 py-3.5 bg-zinc-900 border border-zinc-700/80 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-sm shadow-lg shadow-black/20"
          />
          <Search className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition"
          >
            Search
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Left Sidebar Filter */}
        <div className="space-y-1">
          <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider px-3 pb-2">
            Filter by
          </div>
          <button
            onClick={() => handleTabChange('repositories')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === 'repositories'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-zinc-400" />
              Repositories
            </div>
            <span className="text-xs bg-zinc-900 border border-zinc-700/50 px-2 py-0.5 rounded-full text-zinc-400">
              {counts.repositories}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('issues')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === 'issues'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CircleDot className="w-4 h-4 text-emerald-400" />
              Issues
            </div>
            <span className="text-xs bg-zinc-900 border border-zinc-700/50 px-2 py-0.5 rounded-full text-zinc-400">
              {counts.issues}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('pullRequests')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === 'pullRequests'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <GitPullRequest className="w-4 h-4 text-purple-400" />
              Pull Requests
            </div>
            <span className="text-xs bg-zinc-900 border border-zinc-700/50 px-2 py-0.5 rounded-full text-zinc-400">
              {counts.pullRequests}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('users')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
              activeTab === 'users'
                ? 'bg-zinc-800 text-white font-semibold'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-blue-400" />
              Users
            </div>
            <span className="text-xs bg-zinc-900 border border-zinc-700/50 px-2 py-0.5 rounded-full text-zinc-400">
              {counts.users}
            </span>
          </button>
        </div>

        {/* Results Stream */}
        <div className="md:col-span-3">
          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 bg-zinc-900/50 border border-zinc-800/80 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : !queryParam ? (
            <div className="text-center py-20 bg-zinc-900/20 border border-zinc-800/60 rounded-xl">
              <Search className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-base font-medium text-white">Find anything on CodeSpace</h3>
              <p className="text-sm text-zinc-500 mt-1">Search for repositories, pull requests, issues, and developers.</p>
            </div>
          ) : (
            <div>
              <div className="text-sm text-zinc-400 mb-4 pb-2 border-b border-zinc-800">
                Showing results for <span className="text-white font-semibold">"{queryParam}"</span>
              </div>

              {/* Repositories Result */}
              {activeTab === 'repositories' && (
                <div className="space-y-3">
                  {results.repositories?.length === 0 ? (
                    <div className="text-center py-12 text-zinc-500">No repositories matched your search.</div>
                  ) : (
                    results.repositories.map((repo) => (
                      <div
                        key={repo._id}
                        className="p-5 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:border-zinc-700 transition"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <Link
                              to={`/${repo.ownerName}/${repo.name}`}
                              className="text-base font-semibold text-emerald-400 hover:text-emerald-300 hover:underline flex items-center gap-2"
                            >
                              <BookOpen className="w-4 h-4 text-zinc-400" />
                              {repo.ownerName} / {repo.name}
                            </Link>
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                              {repo.description || 'No description provided.'}
                            </p>
                          </div>
                          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400">
                            {repo.isPrivate ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                            {repo.isPrivate ? 'Private' : 'Public'}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 mt-4 text-xs text-zinc-500">
                          {repo.primaryLanguage && (
                            <span className="flex items-center gap-1.5 text-zinc-400">
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                              {repo.primaryLanguage}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Star className="w-3.5 h-3.5" /> {repo.starCount || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <GitFork className="w-3.5 h-3.5" /> {repo.forkCount || 0}
                          </span>
                          <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Issues Result */}
              {activeTab === 'issues' && (
                <div className="space-y-3">
                  {results.issues?.length === 0 ? (
                    <div className="text-center py-12 text-zinc-500">No issues matched your search.</div>
                  ) : (
                    results.issues.map((issue) => (
                      <div
                        key={issue._id}
                        className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:border-zinc-700 transition"
                      >
                        <div className="flex items-start gap-3">
                          <CircleDot className={`w-4 h-4 mt-0.5 ${issue.state === 'open' ? 'text-emerald-400' : 'text-purple-400'}`} />
                          <div>
                            <Link
                              to={`/${issue.repository?.ownerName || 'repo'}/${issue.repository?.name || 'repo'}/issues/${issue.number}`}
                              className="text-sm font-semibold text-white hover:text-emerald-400 hover:underline"
                            >
                              {issue.title}
                            </Link>
                            <span className="text-xs text-zinc-500 ml-2">#{issue.number}</span>
                            <div className="text-xs text-zinc-500 mt-1">
                              Opened by {issue.author?.username} • {new Date(issue.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* PRs Result */}
              {activeTab === 'pullRequests' && (
                <div className="space-y-3">
                  {results.pullRequests?.length === 0 ? (
                    <div className="text-center py-12 text-zinc-500">No pull requests matched your search.</div>
                  ) : (
                    results.pullRequests.map((pr) => (
                      <div
                        key={pr._id}
                        className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:border-zinc-700 transition"
                      >
                        <div className="flex items-start gap-3">
                          <GitPullRequest className={`w-4 h-4 mt-0.5 ${
                            pr.state === 'merged' ? 'text-purple-400' : pr.state === 'open' ? 'text-emerald-400' : 'text-rose-400'
                          }`} />
                          <div>
                            <Link
                              to={`/${pr.repository?.ownerName || 'repo'}/${pr.repository?.name || 'repo'}/pulls/${pr.number}`}
                              className="text-sm font-semibold text-white hover:text-emerald-400 hover:underline"
                            >
                              {pr.title}
                            </Link>
                            <span className="text-xs text-zinc-500 ml-2">#{pr.number}</span>
                            <div className="text-xs text-zinc-500 mt-1">
                              {pr.headBranch} → {pr.baseBranch} • opened by {pr.author?.username}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Users Result */}
              {activeTab === 'users' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {results.users?.length === 0 ? (
                    <div className="col-span-2 text-center py-12 text-zinc-500">No users matched your search.</div>
                  ) : (
                    results.users.map((user) => (
                      <Link
                        key={user._id}
                        to={`/${user.username}`}
                        className="flex items-center gap-3.5 p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl hover:border-zinc-700 transition"
                      >
                        <img
                          src={user.avatarUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.username}`}
                          alt={user.username}
                          className="w-11 h-11 rounded-full border border-zinc-700"
                        />
                        <div>
                          <div className="text-sm font-semibold text-white hover:text-emerald-400">
                            {user.name || user.username}
                          </div>
                          <div className="text-xs text-zinc-500">@{user.username}</div>
                          {user.bio && (
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-1">{user.bio}</p>
                          )}
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
