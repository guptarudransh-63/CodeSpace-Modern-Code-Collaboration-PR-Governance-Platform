import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Lock, Globe, AlertCircle, Info, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { repoAPI, orgAPI } from '../services/api';

export default function NewRepo() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [owner, setOwner] = useState(user?.username || '');
  const [ownerType, setOwnerType] = useState('User'); // 'User' | 'Organization'
  const [orgs, setOrgs] = useState([]);
  const [initReadme, setInitReadme] = useState(true);
  const [license, setLicense] = useState('MIT');
  const [gitignore, setGitignore] = useState('Node');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.username) {
      setOwner(user.username);
    }
    const fetchOrgs = async () => {
      try {
        const res = await orgAPI.getAll();
        setOrgs(res.data.data.organizations || []);
      } catch (err) {
        console.error('Error fetching orgs:', err);
      }
    };
    fetchOrgs();
  }, [user]);

  const handleOwnerChange = (e) => {
    const val = e.target.value;
    setOwner(val);
    if (val === user?.username) {
      setOwnerType('User');
    } else {
      setOwnerType('Organization');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Repository name is required');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const res = await repoAPI.create({
        name: name.trim(),
        description: description.trim(),
        isPrivate,
        ownerType,
        ownerName: owner,
        initReadme,
        licenseTemplate: license,
        gitignoreTemplate: gitignore
      });

      const repo = res.data.data.repository;
      navigate(`/${repo.ownerName}/${repo.name}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create repository. Name might already be taken.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="border-b border-zinc-800 pb-6 mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-emerald-400" />
          Create a new repository
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          A repository contains all project files, including the revision history and PR governance controls.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-3 text-rose-400 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Owner & Repository Name */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="w-full sm:w-1/3">
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
              Owner
            </label>
            <select
              value={owner}
              onChange={handleOwnerChange}
              className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              {user && <option value={user.username}>{user.username}</option>}
              {orgs.map((org) => (
                <option key={org._id} value={org.login || org.name}>
                  {org.name || org.login} (org)
                </option>
              ))}
            </select>
          </div>

          <div className="text-zinc-600 text-xl font-light hidden sm:block pt-5">/</div>

          <div className="w-full sm:w-2/3">
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
              Repository Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9-_.]/g, '-'))}
              placeholder="e.g. distributed-kv-store"
              className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500 placeholder-zinc-500"
            />
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          Great repository names are short and memorable. Need inspiration? How about{' '}
          <span className="text-emerald-400 font-mono font-medium">super-linter</span> or{' '}
          <span className="text-emerald-400 font-mono font-medium">stellar-orchestrator</span>?
        </p>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Description <span className="text-zinc-500 font-normal normal-case">(optional)</span>
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description of your project..."
            className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-sm focus:outline-none focus:border-emerald-500 placeholder-zinc-500"
          />
        </div>

        <div className="h-px bg-zinc-800 my-6" />

        {/* Visibility */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Visibility
          </label>

          <label
            onClick={() => setIsPrivate(false)}
            className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition ${
              !isPrivate
                ? 'bg-emerald-500/5 border-emerald-500/40 text-white'
                : 'bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <input
              type="radio"
              name="visibility"
              checked={!isPrivate}
              onChange={() => setIsPrivate(false)}
              className="mt-1 text-emerald-600 focus:ring-emerald-500"
            />
            <Globe className={`w-5 h-5 mt-0.5 ${!isPrivate ? 'text-emerald-400' : 'text-zinc-500'}`} />
            <div>
              <div className="text-sm font-semibold text-white">Public</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Anyone on the internet can view this repository. You choose who can commit.
              </div>
            </div>
          </label>

          <label
            onClick={() => setIsPrivate(true)}
            className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition ${
              isPrivate
                ? 'bg-emerald-500/5 border-emerald-500/40 text-white'
                : 'bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <input
              type="radio"
              name="visibility"
              checked={isPrivate}
              onChange={() => setIsPrivate(true)}
              className="mt-1 text-emerald-600 focus:ring-emerald-500"
            />
            <Lock className={`w-5 h-5 mt-0.5 ${isPrivate ? 'text-emerald-400' : 'text-zinc-500'}`} />
            <div>
              <div className="text-sm font-semibold text-white">Private</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                You choose who can see and commit to this repository.
              </div>
            </div>
          </label>
        </div>

        <div className="h-px bg-zinc-800 my-6" />

        {/* Initialization Settings */}
        <div className="space-y-4">
          <div className="text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Initialize this repository with:
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={initReadme}
              onChange={(e) => setInitReadme(e.target.checked)}
              className="mt-1 rounded bg-zinc-900 border-zinc-700 text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="text-sm font-medium text-white">Add a README file</span>
              <p className="text-xs text-zinc-500">
                This is where you can write a long description for your project.
              </p>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Add .gitignore template
              </label>
              <select
                value={gitignore}
                onChange={(e) => setGitignore(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="None">None</option>
                <option value="Node">Node.js</option>
                <option value="Python">Python</option>
                <option value="Go">Go</option>
                <option value="Java">Java</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Choose a license
              </label>
              <select
                value={license}
                onChange={(e) => setLicense(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="None">None</option>
                <option value="MIT">MIT License</option>
                <option value="Apache-2.0">Apache 2.0</option>
                <option value="GPL-3.0">GNU General Public License v3.0</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium rounded-lg transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-lg shadow-emerald-950/40 transition"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Creating repository...' : 'Create repository'}
          </button>
        </div>
      </form>
    </div>
  );
}
