import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CircleDot, CheckCircle2, MessageSquare, Tag, Users, Check, ArrowLeft } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import IssueTimeline from '../components/IssueTimeline';
import { repoApi, issueApi } from '../services/api';

export default function IssueDetail() {
  const { owner, repo, id } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [issue, setIssue] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchIssue = async () => {
    try {
      const [repoRes, issueRes] = await Promise.all([
        repoApi.getRepoDetail(owner, repo),
        issueApi.getIssueDetail(id)
      ]);

      if (repoRes.data.success) {
        setRepository(repoRes.data.repository);
        setUserRole(repoRes.data.userRole);
      }
      if (issueRes.data.success) {
        setIssue(issueRes.data.issue);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssue();
  }, [owner, repo, id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      await issueApi.addComment(issue._id, { body: newComment.trim() });
      setNewComment('');
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleState = async () => {
    const nextState = issue.state === 'open' ? 'closed' : 'open';
    try {
      await issueApi.updateIssue(issue._id, { state: nextState });
      fetchIssue();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update issue status');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading issue conversation...</div>;
  }

  if (!repository || !issue) {
    return <div className="p-12 text-center text-xs text-gray-500">Issue not found.</div>;
  }

  const isOpen = issue.state === 'open';

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <Link
          to={`/${owner}/${repo}/issues`}
          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to issues
        </Link>

        {/* Issue Title & Header */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{issue.title}</h1>
            <span className="text-xl sm:text-2xl font-light text-gray-400">#{issue.number}</span>
          </div>

          <div className="flex items-center gap-3 mt-2 text-xs flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold text-white ${
                isOpen ? 'bg-green-600' : 'bg-purple-600'
              }`}
            >
              {isOpen ? <CircleDot className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{isOpen ? 'Open' : 'Closed'}</span>
            </span>

            <span className="text-gray-600">
              <span className="font-semibold text-gray-900">{issue.author?.username}</span> opened this issue on{' '}
              {new Date(issue.createdAt).toLocaleDateString()} &middot; {issue.comments?.length || 0} comments
            </span>
          </div>
        </div>

        {/* 2-column layout: Conversation & Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Conversation stream */}
          <div className="lg:col-span-9 space-y-6">
            {/* Original Issue Description Card */}
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs text-xs">
              <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    src={issue.author?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${issue.author?.username}`}
                    alt={issue.author?.username}
                    className="w-5 h-5 rounded-full"
                  />
                  <span className="font-bold text-gray-900">{issue.author?.username}</span>
                  <span className="text-gray-500">commented on {new Date(issue.createdAt).toLocaleString()}</span>
                </div>
                <span className="px-2 py-0.5 rounded border border-gray-200 text-[10px] text-gray-500 font-medium">
                  Author
                </span>
              </div>
              <div className="p-5 text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-xs">
                {issue.description || 'No description provided.'}
              </div>
            </div>

            {/* Comments Thread */}
            {issue.comments &&
              issue.comments.map((comment) => (
                <div
                  key={comment._id}
                  className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs text-xs"
                >
                  <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={comment.author?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${comment.author?.username}`}
                        alt={comment.author?.username}
                        className="w-5 h-5 rounded-full"
                      />
                      <span className="font-bold text-gray-900">{comment.author?.username}</span>
                      <span className="text-gray-500">commented on {new Date(comment.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="p-5 text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-xs">
                    {comment.body}
                  </div>
                </div>
              ))}

            {/* Timeline Events */}
            <IssueTimeline timeline={issue.timeline} />

            {/* Add Comment Box */}
            <form onSubmit={handleAddComment} className="bg-white border border-gray-200 rounded-lg p-4 shadow-2xs text-xs space-y-3">
              <div className="font-semibold text-gray-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <span>Add a comment</span>
              </div>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Leave a comment..."
                className="w-full h-28 p-3 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 text-xs resize-y"
              />
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleToggleState}
                  className="px-3 py-1.5 border border-gray-300 hover:bg-gray-50 rounded text-gray-700 font-semibold"
                >
                  {isOpen ? 'Close issue' : 'Reopen issue'}
                </button>

                <button
                  type="submit"
                  disabled={submitting || !newComment.trim()}
                  className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded font-semibold shadow-2xs disabled:bg-gray-200 disabled:text-gray-400"
                >
                  {submitting ? 'Submitting...' : 'Comment'}
                </button>
              </div>
            </form>
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-3 space-y-6 text-xs">
            {/* Assignees */}
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs space-y-2">
              <div className="font-bold text-gray-900 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-gray-500" />
                <span>Assignees</span>
              </div>
              {issue.assignees && issue.assignees.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  {issue.assignees.map((u) => (
                    <div key={u._id} className="flex items-center gap-2">
                      <img
                        src={u.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${u.username}`}
                        alt={u.username}
                        className="w-5 h-5 rounded-full"
                      />
                      <span className="font-medium text-gray-800">{u.username}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-400">No one assigned</div>
              )}
            </div>

            {/* Labels */}
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs space-y-2">
              <div className="font-bold text-gray-900 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-gray-500" />
                <span>Labels</span>
              </div>
              {issue.labels && issue.labels.length > 0 ? (
                <div className="flex flex-wrap gap-1 pt-1">
                  {issue.labels.map((l) => (
                    <span
                      key={l}
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200"
                    >
                      {l}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-gray-400">None yet</div>
              )}
            </div>

            {/* Milestone */}
            {issue.milestone && (
              <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs space-y-2">
                <span className="font-bold text-gray-900">Milestone</span>
                <div className="text-gray-700 font-medium">{issue.milestone}</div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
