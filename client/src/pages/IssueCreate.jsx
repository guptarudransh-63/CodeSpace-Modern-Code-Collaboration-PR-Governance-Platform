import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Tag, Users } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import { repoApi, issueApi } from '../services/api';

export default function IssueCreate() {
  const { owner, repo } = useParams();
  const navigate = useNavigate();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [collaborators, setCollaborators] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [labels, setLabels] = useState('bug');
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRepo = async () => {
      try {
        const [repoRes, collabRes] = await Promise.all([
          repoApi.getRepoDetail(owner, repo),
          repoApi.getCollaborators(owner, repo)
        ]);

        if (repoRes.data.success) {
          setRepository(repoRes.data.repository);
          setUserRole(repoRes.data.userRole);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const labelArray = labels
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);

      const assigneesArray = selectedAssignee ? [selectedAssignee] : [];

      const res = await issueApi.createIssue(owner, repo, {
        title: title.trim(),
        description: description.trim(),
        labels: labelArray,
        assignees: assigneesArray
      });

      if (res.data.success) {
        navigate(`/${owner}/${repo}/issues/${res.data.issue.number}`);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create issue');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading form...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Link
          to={`/${owner}/${repo}/issues`}
          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to issues
        </Link>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-2xs text-xs">
          <h1 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-100">
            Open a new issue
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Title</label>
              <input
                type="text"
                required
                placeholder="Title of the issue"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Description (Markdown)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Leave a description..."
                className="w-full h-44 p-3 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-blue-500 resize-y font-sans leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Labels (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. bug, frontend, critical"
                  value={labels}
                  onChange={(e) => setLabels(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Assignee</label>
                <select
                  value={selectedAssignee}
                  onChange={(e) => setSelectedAssignee(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-xs bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">None</option>
                  {collaborators.map((c) => (
                    <option key={c.user?._id} value={c.user?.username}>
                      {c.user?.name} (@{c.user?.username})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
              <Link
                to={`/${owner}/${repo}/issues`}
                className="px-3 py-1.5 border border-gray-300 rounded text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded shadow-2xs disabled:bg-gray-200 disabled:text-gray-400"
              >
                {submitting ? 'Submitting...' : 'Submit new issue'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
