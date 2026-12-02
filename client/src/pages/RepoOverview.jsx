import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  GitCommit,
  GitBranch,
  Copy,
  Check,
  BookOpen,
  Tag,
  Star,
  GitFork,
  Scale,
  Plus
} from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import BranchSelector from '../components/BranchSelector';
import FileTree from '../components/FileTree';
import { repoApi, gitApi } from '../services/api';

export default function RepoOverview() {
  const { owner, repo, branch: branchParam, '*': subPathParam } = useParams();
  const navigate = useNavigate();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [branches, setBranches] = useState([]);
  const [currentBranch, setCurrentBranch] = useState('main');
  const [tree, setTree] = useState([]);
  const [latestCommit, setLatestCommit] = useState(null);
  const [commitsCount, setCommitsCount] = useState(0);
  const [readmeContent, setReadmeContent] = useState('');
  const [copiedClone, setCopiedClone] = useState(false);
  const [loading, setLoading] = useState(true);

  // New branch modal
  const [showNewBranchModal, setShowNewBranchModal] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');

  const currentPath = subPathParam || '';

  useEffect(() => {
    const fetchRepo = async () => {
      try {
        const repoRes = await repoApi.getRepoDetail(owner, repo);
        if (repoRes.data.success) {
          setRepository(repoRes.data.repository);
          setUserRole(repoRes.data.userRole);

          const defaultBr = branchParam || repoRes.data.repository.defaultBranch || 'main';
          setCurrentBranch(defaultBr);

          // Fetch branches
          const branchesRes = await gitApi.getBranches(owner, repo);
          if (branchesRes.data.success) {
            setBranches(branchesRes.data.branches);
          }

          // Fetch tree
          const treeRes = await gitApi.getTree(owner, repo, { ref: defaultBr, path: currentPath });
          if (treeRes.data.success) {
            setTree(treeRes.data.tree);
          }

          // Fetch commits
          const commitsRes = await gitApi.getCommits(owner, repo, { ref: defaultBr, limit: 1 });
          if (commitsRes.data.success && commitsRes.data.commits.length > 0) {
            setLatestCommit(commitsRes.data.commits[0]);
          }

          // Fetch README if in root
          if (!currentPath) {
            try {
              const blobRes = await gitApi.getBlob(owner, repo, { ref: defaultBr, path: 'README.md' });
              if (blobRes.data.success) {
                setReadmeContent(blobRes.data.blob.content);
              }
            } catch (e) {
              setReadmeContent('');
            }
          }
        }
      } catch (err) {
        console.error('Error fetching repo overview:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRepo();
  }, [owner, repo, branchParam, subPathParam]);

  const handleSelectBranch = (br) => {
    setCurrentBranch(br);
    navigate(`/${owner}/${repo}/tree/${br}`);
  };

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    if (newBranchName.trim()) {
      try {
        await gitApi.createBranch(owner, repo, {
          branchName: newBranchName.trim(),
          fromRef: currentBranch
        });
        setShowNewBranchModal(false);
        setNewBranchName('');
        // Refresh branches
        const bRes = await gitApi.getBranches(owner, repo);
        setBranches(bRes.data.branches);
        handleSelectBranch(newBranchName.trim());
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to create branch');
      }
    }
  };

  const cloneUrl = `${window.location.origin}/data/git-storage/${owner}/${repo}.git`;

  const handleCopyClone = () => {
    navigator.clipboard.writeText(cloneUrl);
    setCopiedClone(true);
    setTimeout(() => setCopiedClone(false), 2000);
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading repository code...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Code View Area */}
          <div className="lg:col-span-9 space-y-4">
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <BranchSelector
                  branches={branches}
                  currentBranch={currentBranch}
                  onSelectBranch={handleSelectBranch}
                  onNewBranch={() => setShowNewBranchModal(true)}
                />

                <Link
                  to={`/${owner}/${repo}/commits/${currentBranch}`}
                  className="flex items-center gap-1.5 text-gray-700 hover:text-blue-600 font-semibold transition"
                >
                  <GitCommit className="w-4 h-4 text-gray-500" />
                  <span>Commits history</span>
                </Link>

                <Link
                  to={`/${owner}/${repo}/branches`}
                  className="flex items-center gap-1.5 text-gray-700 hover:text-blue-600 font-semibold transition"
                >
                  <GitBranch className="w-4 h-4 text-gray-500" />
                  <span>{branches.length} branches</span>
                </Link>
              </div>

              {/* Clone URL Box */}
              <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-md border border-gray-300 shadow-2xs">
                <span className="font-mono text-[11px] text-gray-500 truncate max-w-xs">
                  git clone {cloneUrl}
                </span>
                <button
                  onClick={handleCopyClone}
                  className="text-gray-500 hover:text-blue-600 shrink-0"
                  title="Copy clone command"
                >
                  {copiedClone ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* File Tree */}
            <FileTree
              tree={tree}
              ownerSlug={owner}
              repoSlug={repo}
              currentBranch={currentBranch}
              currentPath={currentPath}
              latestCommit={latestCommit}
            />

            {/* README Rendering Card */}
            {readmeContent && (
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs mt-6">
                <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center gap-2 font-semibold text-xs text-gray-900">
                  <BookOpen className="w-4 h-4 text-gray-500" />
                  <span>README.md</span>
                </div>
                <div className="p-6 prose prose-sm max-w-none text-xs leading-relaxed text-gray-800 whitespace-pre-wrap font-sans">
                  {readmeContent}
                </div>
              </div>
            )}
          </div>

          {/* About / Metadata Sidebar */}
          <div className="lg:col-span-3 space-y-4 text-xs">
            <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-2xs space-y-4">
              <h3 className="font-bold text-gray-900 text-xs">About</h3>
              <p className="text-gray-600 leading-relaxed">
                {repository.description || 'No description or website provided.'}
              </p>

              {/* Topics */}
              {repository.topics && repository.topics.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-semibold text-gray-700 text-[11px]">Topics</span>
                  <div className="flex flex-wrap gap-1">
                    {repository.topics.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* License */}
              <div className="pt-3 border-t border-gray-100 flex items-center gap-2 text-gray-600">
                <Scale className="w-4 h-4 text-gray-400 shrink-0" />
                <span>{repository.license || 'MIT'} license</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* New Branch Modal */}
      {showNewBranchModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-sm w-full p-5 text-xs">
            <h3 className="font-bold text-sm text-gray-900 mb-2">Create a new branch</h3>
            <p className="text-gray-500 text-[11px] mb-3">
              Branch will be branched off <span className="font-mono font-semibold">{currentBranch}</span>.
            </p>
            <form onSubmit={handleCreateBranch} className="space-y-3">
              <input
                type="text"
                required
                placeholder="branch-name"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                autoFocus
              />
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewBranchModal(false)}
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
