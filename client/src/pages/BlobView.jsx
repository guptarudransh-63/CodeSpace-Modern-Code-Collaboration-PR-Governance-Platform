import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileCode, ArrowLeft } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import CodeViewer from '../components/CodeViewer';
import { repoApi, gitApi } from '../services/api';

export default function BlobView() {
  const { owner, repo, branch = 'main', '*': filePath } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [blob, setBlob] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchBlob = async () => {
    try {
      const [repoRes, blobRes] = await Promise.all([
        repoApi.getRepoDetail(owner, repo),
        gitApi.getBlob(owner, repo, { ref: branch, path: filePath })
      ]);

      if (repoRes.data.success) {
        setRepository(repoRes.data.repository);
        setUserRole(repoRes.data.userRole);
      }
      if (blobRes.data.success) {
        setBlob(blobRes.data.blob);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlob();
  }, [owner, repo, branch, filePath]);

  const handleSaveFile = async (newContent, message) => {
    try {
      await gitApi.commitFile(owner, repo, {
        branch,
        filePath,
        content: newContent,
        message
      });
      fetchBlob();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save file');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading file content...</div>;
  }

  if (!repository || !blob) {
    return <div className="p-12 text-center text-xs text-gray-500">File not found.</div>;
  }

  const isWritable = userRole === 'owner' || userRole === 'maintainer' || userRole === 'contributor';

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
        {/* Breadcrumb back */}
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <Link
            to={`/${owner}/${repo}/tree/${branch}`}
            className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to tree
          </Link>
          <span className="text-gray-400">/</span>
          <span className="font-mono text-gray-700">{branch}</span>
          <span className="text-gray-400">/</span>
          <span className="font-mono font-bold text-gray-900">{filePath}</span>
        </div>

        <CodeViewer
          filePath={filePath}
          content={blob.content}
          editable={isWritable}
          onSave={handleSaveFile}
        />
      </div>
    </div>
  );
}
