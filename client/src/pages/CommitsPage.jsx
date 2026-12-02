import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { GitCommit, Clock, ArrowLeft } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import BranchSelector from '../components/BranchSelector';
import { repoApi, gitApi } from '../services/api';

export default function CommitsPage() {
  const { owner, repo, branch = 'main' } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [branches, setBranches] = useState([]);
  const [currentBranch, setCurrentBranch] = useState(branch);
  const [commits, setCommits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [repoRes, branchRes, commitsRes] = await Promise.all([
          repoApi.getRepoDetail(owner, repo),
          gitApi.getBranches(owner, repo),
          gitApi.getCommits(owner, repo, { ref: currentBranch, limit: 50 })
        ]);

        if (repoRes.data.success) {
          setRepository(repoRes.data.repository);
          setUserRole(repoRes.data.userRole);
        }
        if (branchRes.data.success) {
          setBranches(branchRes.data.branches);
        }
        if (commitsRes.data.success) {
          setCommits(commitsRes.data.commits);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [owner, repo, currentBranch]);

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading commit log...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BranchSelector
              branches={branches}
              currentBranch={currentBranch}
              onSelectBranch={(b) => setCurrentBranch(b)}
            />
            <span className="text-xs font-semibold text-gray-900">
              Commit History ({commits.length})
            </span>
          </div>

          <Link
            to={`/${owner}/${repo}/tree/${currentBranch}`}
            className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to code
          </Link>
        </div>

        {/* Commit List Card */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs divide-y divide-gray-100 text-xs">
          {commits.length === 0 ? (
            <div className="p-8 text-center text-gray-400">No commits found for this branch.</div>
          ) : (
            commits.map((commit) => (
              <div
                key={commit.hash}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 transition"
              >
                <div>
                  <Link
                    to={`/${owner}/${repo}/commits/${commit.hash}`}
                    className="font-bold text-gray-900 hover:text-blue-600 text-sm block"
                  >
                    {commit.message}
                  </Link>
                  <div className="text-gray-500 text-xs mt-1 flex items-center gap-2">
                    <span className="font-semibold text-gray-800">{commit.authorName}</span>
                    <span>committed on {new Date(commit.date).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto font-mono text-[11px]">
                  {commit.stats && (
                    <div className="hidden md:flex items-center gap-1.5 text-gray-400 mr-2 text-[10px]">
                      {commit.stats.insertions > 0 && (
                        <span className="text-green-600 font-semibold">+{commit.stats.insertions}</span>
                      )}
                      {commit.stats.deletions > 0 && (
                        <span className="text-red-600 font-semibold">-{commit.stats.deletions}</span>
                      )}
                    </div>
                  )}

                  <Link
                    to={`/${owner}/${repo}/commits/${commit.hash}`}
                    className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded font-semibold text-gray-700 hover:text-blue-600 transition"
                  >
                    {commit.shortHash}
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
