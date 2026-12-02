import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FolderGit2, Star, GitFork, Search, Globe, Tag } from 'lucide-react';
import { repoApi } from '../services/api';

export default function Explore() {
  const [repositories, setRepositories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        const res = await repoApi.getRepositories({ visibility: 'public', search });
        if (res.data.success) {
          setRepositories(res.data.repositories);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchRepos();
  }, [search]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="border-b border-gray-200 pb-6 mb-6">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Explore Repositories</h1>
        <p className="text-xs text-gray-500 mt-1">
          Discover open source repositories, libraries, and microservices across CodeSpace.
        </p>

        <div className="mt-4 max-w-md relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search repositories by name, topic, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Grid of Repositories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {repositories.length === 0 ? (
          <div className="col-span-2 p-12 text-center text-gray-400 text-xs bg-white rounded-xl border border-gray-200">
            No public repositories matched your query.
          </div>
        ) : (
          repositories.map((repo) => {
            const ownerName = repo.ownerType === 'Organization' && repo.organization
              ? repo.organization.slug
              : (repo.owner?.username || 'user');

            return (
              <div
                key={repo._id}
                className="bg-white p-5 rounded-xl border border-gray-200 shadow-2xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className="w-4 h-4 text-gray-400" />
                      <Link
                        to={`/${ownerName}/${repo.slug}`}
                        className="font-semibold text-blue-600 hover:underline text-sm"
                      >
                        {ownerName}/{repo.name}
                      </Link>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-50 text-gray-600 border border-gray-200">
                      Public
                    </span>
                  </div>

                  <p className="text-gray-600 text-xs line-clamp-2 mb-3">
                    {repo.description || 'No description provided.'}
                  </p>

                  {/* Topics */}
                  {repo.topics && repo.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {repo.topics.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500 font-mono">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-gray-400" />
                      <span>{repo.starsCount || 0}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5 text-gray-400" />
                      <span>{repo.forksCount || 0}</span>
                    </span>
                  </div>
                  <span className="font-sans text-[10px] text-gray-400">
                    Updated {new Date(repo.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
