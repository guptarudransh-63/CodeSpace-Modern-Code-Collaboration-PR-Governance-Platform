import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { GitCommit, Clock, ArrowLeft, Copy, Check, FileDiff } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import DiffViewer from '../components/DiffViewer';
import { repoApi, gitApi } from '../services/api';

export default function CommitDetail() {
  const { owner, repo, sha } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [commit, setCommit] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCommit = async () => {
      try {
        const [repoRes, commitRes] = await Promise.all([
          repoApi.getRepoDetail(owner, repo),
          gitApi.getCommitDetail(owner, repo, sha)
        ]);

        if (repoRes.data.success) {
          setRepository(repoRes.data.repository);
          setUserRole(repoRes.data.userRole);
        }
        if (commitRes.data.success) {
          setCommit(commitRes.data.commit);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCommit();
  }, [owner, repo, sha]);

  const handleCopySha = () => {
    if (commit?.hash) {
      navigator.clipboard.writeText(commit.hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading commit details...</div>;
  }

  if (!repository || !commit) {
    return <div className="p-12 text-center text-xs text-gray-500">Commit not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <Link
          to={`/${owner}/${repo}/commits`}
          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to commit history
        </Link>

        {/* Commit Header Card */}
        <div className="bg-white p-5 rounded-lg border border-gray-200 shadow-2xs text-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h1 className="text-base font-bold text-gray-900">{commit.message}</h1>
            <div className="flex items-center gap-1.5 font-mono text-[11px] bg-gray-50 px-2 py-1 rounded border border-gray-200">
              <span className="text-gray-500">commit:</span>
              <span className="font-semibold text-gray-800">{commit.shortHash}</span>
              <button onClick={handleCopySha} className="text-gray-400 hover:text-gray-700 ml-1">
                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {commit.body && (
            <p className="text-gray-600 font-sans text-xs whitespace-pre-wrap leading-relaxed">
              {commit.body}
            </p>
          )}

          <div className="pt-3 border-t border-gray-100 flex items-center gap-2 text-gray-500 text-xs">
            <span className="font-bold text-gray-900">{commit.authorName}</span>
            <span>&lt;{commit.authorEmail}&gt;</span>
            <span>authored on {new Date(commit.date).toLocaleString()}</span>
          </div>
        </div>

        {/* Changed Files summary */}
        {commit.changedFiles && commit.changedFiles.length > 0 && (
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs text-xs">
            <div className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <FileDiff className="w-4 h-4 text-gray-500" />
              <span>{commit.changedFiles.length} changed files</span>
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              {commit.changedFiles.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-gray-700">
                  <span
                    className={`font-bold px-1 rounded text-[10px] ${
                      f.status === 'A'
                        ? 'bg-green-100 text-green-800'
                        : f.status === 'D'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {f.status}
                  </span>
                  <span>{f.filePath}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unified / Split Diff Viewer */}
        <DiffViewer rawDiff={commit.diff} />
      </div>
    </div>
  );
}
