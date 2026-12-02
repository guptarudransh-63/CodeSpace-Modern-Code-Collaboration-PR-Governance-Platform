import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { GitBranch, Trash2, Plus, ShieldCheck, ArrowLeft } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import { repoApi, gitApi } from '../services/api';

export default function BranchList() {
  const { owner, repo } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  // New branch modal
  const [showModal, setShowModal] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [fromRef, setFromRef] = useState('main');

  const fetchBranches = async () => {
    try {
      const [repoRes, branchRes] = await Promise.all([
        repoApi.getRepoDetail(owner, repo),
        gitApi.getBranches(owner, repo)
      ]);

      if (repoRes.data.success) {
        setRepository(repoRes.data.repository);
        setUserRole(repoRes.data.userRole);
        setFromRef(repoRes.data.repository.defaultBranch || 'main');
      }
      if (branchRes.data.success) {
        setBranches(branchRes.data.branches);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [owner, repo]);

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    try {
      await gitApi.createBranch(owner, repo, { branchName: newBranchName.trim(), fromRef });
      setShowModal(false);
      setNewBranchName('');
      fetchBranches();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create branch');
    }
  };

  const handleDeleteBranch = async (branchName) => {
    if (window.confirm(`Are you sure you want to delete branch "${branchName}"?`)) {
      try {
        await gitApi.deleteBranch(owner, repo, branchName);
        fetchBranches();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete branch');
      }
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading branches...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              to={`/${owner}/${repo}`}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to repository
            </Link>
            <span className="text-gray-400">/</span>
            <span className="text-xs font-bold text-gray-900">Branches</span>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md text-xs font-semibold shadow-2xs transition"
          >
            <Plus className="w-3.5 h-3.5" /> New branch
          </button>
        </div>

        {/* Branches Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs divide-y divide-gray-100 text-xs">
          {branches.map((b) => {
            const isDefault = b.name === repository.defaultBranch;

            return (
              <div key={b.name} className="p-3.5 flex items-center justify-between hover:bg-gray-50 transition">
                <div className="flex items-center gap-3">
                  <GitBranch className="w-4 h-4 text-gray-400" />
                  <Link
                    to={`/${owner}/${repo}/tree/${b.name}`}
                    className="font-mono font-semibold text-blue-600 hover:underline"
                  >
                    {b.name}
                  </Link>
                  {isDefault && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      default
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-gray-500 font-mono text-[11px]">
                  <span>SHA: {b.commitSha ? b.commitSha.substring(0, 7) : 'head'}</span>
                  <span>{b.date ? new Date(b.date).toLocaleDateString() : ''}</span>

                  {!isDefault && (
                    <button
                      onClick={() => handleDeleteBranch(b.name)}
                      className="text-gray-400 hover:text-red-600 p-1 rounded transition"
                      title="Delete branch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* New Branch Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-sm w-full p-5 text-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-2">Create new branch</h3>
            <form onSubmit={handleCreateBranch} className="space-y-3">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Branch name</label>
                <input
                  type="text"
                  required
                  placeholder="feature/xyz"
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Branch off from</label>
                <select
                  value={fromRef}
                  onChange={(e) => setFromRef(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs bg-white focus:outline-none focus:border-blue-500"
                >
                  {branches.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 border border-gray-300 rounded text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded"
                >
                  Create branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
