import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  GitPullRequest,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  GitCommit,
  FileDiff,
  ArrowRight
} from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import DiffViewer from '../components/DiffViewer';
import { repoApi, gitApi, prApi } from '../services/api';

export default function PullRequestCreate() {
  const { owner, repo } = useParams();
  const navigate = useNavigate();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [branches, setBranches] = useState([]);

  const [targetBranch, setTargetBranch] = useState('main');
  const [sourceBranch, setSourceBranch] = useState('');

  // Comparison data
  const [comparison, setComparison] = useState(null);
  const [loadingComp, setLoadingComp] = useState(false);

  // PR Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isDraft, setIsDraft] = useState(false);
  const [selectedReviewers, setSelectedReviewers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRepo = async () => {
      try {
        const [repoRes, branchRes, collabRes] = await Promise.all([
          repoApi.getRepoDetail(owner, repo),
          gitApi.getBranches(owner, repo),
          repoApi.getCollaborators(owner, repo)
        ]);

        if (repoRes.data.success) {
          setRepository(repoRes.data.repository);
          setUserRole(repoRes.data.userRole);
          const defaultBr = repoRes.data.repository.defaultBranch || 'main';
          setTargetBranch(defaultBr);
        }
        if (branchRes.data.success) {
          setBranches(branchRes.data.branches);
          // Set source branch to first non-default branch if available
          const otherBranch = branchRes.data.branches.find((b) => b.name !== (repoRes.data.repository.defaultBranch || 'main'));
          if (otherBranch) {
            setSourceBranch(otherBranch.name);
          }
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

    fetchRepo();
  }, [owner, repo]);

  // When branches change, compare branches
  useEffect(() => {
    const compareBranches = async () => {
      if (!targetBranch || !sourceBranch || targetBranch === sourceBranch) {
        setComparison(null);
        return;
      }

      setLoadingComp(true);
      try {
        const res = await gitApi.compare(owner, repo, { base: targetBranch, head: sourceBranch });
        if (res.data.success) {
          setComparison(res.data.comparison);
          if (res.data.comparison.commits.length > 0 && !title) {
            setTitle(res.data.comparison.commits[0].message);
          }
        }
      } catch (err) {
        setComparison(null);
      } finally {
        setLoadingComp(false);
      }
    };

    compareBranches();
  }, [targetBranch, sourceBranch, owner, repo]);

  const handleSubmitPR = async (e) => {
    e.preventDefault();
    if (!title.trim() || !sourceBranch || !targetBranch) return;

    setSubmitting(true);
    try {
      const res = await prApi.createPullRequest(owner, repo, {
        title: title.trim(),
        description: description.trim(),
        sourceBranch,
        targetBranch,
        isDraft,
        requestedReviewers: selectedReviewers
      });

      if (res.data.success) {
        navigate(`/${owner}/${repo}/pulls/${res.data.pullRequest.number}`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create pull request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading branch comparison...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Link
          to={`/${owner}/${repo}/pulls`}
          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to pull requests
        </Link>

        {/* Branch Selection Bar */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-600">base:</span>
            <select
              value={targetBranch}
              onChange={(e) => setTargetBranch(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-300 rounded font-mono font-medium focus:outline-none focus:border-blue-500"
            >
              {branches.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <ArrowRight className="w-4 h-4 text-gray-400" />

          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-600">compare:</span>
            <select
              value={sourceBranch}
              onChange={(e) => setSourceBranch(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-300 rounded font-mono font-medium focus:outline-none focus:border-blue-500"
            >
              <option value="">Select a branch</option>
              {branches.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {comparison && (
            <div className="ml-auto flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-green-700 bg-green-50 px-2.5 py-1 rounded border border-green-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> Able to merge
              </span>
              <span className="text-gray-500 text-[11px]">
                {comparison.commits?.length || 0} commit{comparison.commits?.length !== 1 ? 's' : ''} &middot;{' '}
                {comparison.totalFiles || 0} file{comparison.totalFiles !== 1 ? 's' : ''} changed
              </span>
            </div>
          )}
        </div>

        {/* PR Form Card */}
        {comparison && (
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-2xs text-xs">
            <h2 className="text-base font-bold text-gray-900 mb-4 pb-3 border-b border-gray-100 flex items-center gap-2">
              <GitPullRequest className="w-5 h-5 text-green-600" />
              <span>Open a pull request</span>
            </h2>

            <form onSubmit={handleSubmitPR} className="space-y-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="Pull request title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Description (Markdown)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your changes..."
                  className="w-full h-36 p-3 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-blue-500 resize-y leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Request Reviewers</label>
                  <select
                    multiple
                    value={selectedReviewers}
                    onChange={(e) =>
                      setSelectedReviewers(
                        Array.from(e.target.selectedOptions, (option) => option.value)
                      )
                    }
                    className="w-full p-2 border border-gray-300 rounded text-xs bg-white focus:outline-none focus:border-blue-500 h-24"
                  >
                    {collaborators.map((c) => (
                      <option key={c.user?._id} value={c.user?.username}>
                        {c.user?.name} (@{c.user?.username})
                      </option>
                    ))}
                  </select>
                  <span className="text-gray-400 text-[10px] block mt-1">
                    Hold Cmd/Ctrl to select multiple reviewers.
                  </span>
                </div>

                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2 cursor-pointer p-3 border border-gray-200 rounded-md hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={isDraft}
                      onChange={(e) => setIsDraft(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <span className="font-semibold text-gray-800">Create as draft</span>
                      <span className="block text-gray-500 text-[11px]">
                        Draft pull requests cannot be merged until marked ready.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <Link
                  to={`/${owner}/${repo}/pulls`}
                  className="px-3 py-1.5 border border-gray-300 rounded text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting || !title.trim()}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-md shadow-2xs disabled:bg-gray-200 disabled:text-gray-400"
                >
                  {submitting ? 'Creating pull request...' : 'Create pull request'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Diff preview */}
        {comparison && (
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <FileDiff className="w-4 h-4 text-gray-500" />
              <span>Diff comparison</span>
            </h3>
            <DiffViewer rawDiff={comparison.diff} />
          </div>
        )}
      </div>
    </div>
  );
}
