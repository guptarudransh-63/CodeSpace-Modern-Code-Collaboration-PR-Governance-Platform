import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  GitPullRequest,
  CheckCircle2,
  XCircle,
  GitMerge,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
  GitCommit,
  FileDiff,
  ShieldCheck,
  Check,
  AlertCircle
} from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import DiffViewer from '../components/DiffViewer';
import MergeEligibilityPanel from '../components/MergeEligibilityPanel';
import ChecksList from '../components/ChecksList';
import ReviewModal from '../components/ReviewModal';
import IssueTimeline from '../components/IssueTimeline';
import { useAuth } from '../context/AuthContext';
import { repoApi, prApi, governanceApi } from '../services/api';

export default function PullRequestDetail() {
  const { owner, repo, id } = useParams();
  const { user } = useAuth();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [pullRequest, setPullRequest] = useState(null);
  const [commits, setCommits] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [inlineComments, setInlineComments] = useState([]);
  const [diffData, setDiffData] = useState(null);
  const [checks, setChecks] = useState([]);

  // Governance eligibility
  const [eligibility, setEligibility] = useState(null);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [isMerging, setIsMerging] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState('conversation'); // 'conversation', 'commits', 'files'

  // Modals
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [loading, setLoading] = useState(true);

  const fetchPRData = async () => {
    try {
      const [repoRes, prRes] = await Promise.all([
        repoApi.getRepoDetail(owner, repo),
        prApi.getPullRequestDetail(id)
      ]);

      if (repoRes.data.success) {
        setRepository(repoRes.data.repository);
        setUserRole(repoRes.data.userRole);
      }
      if (prRes.data.success) {
        setPullRequest(prRes.data.pullRequest);
        setCommits(prRes.data.commits || []);
        setReviews(prRes.data.reviews || []);
        setInlineComments(prRes.data.inlineComments || []);
      }

      // Fetch diff
      const diffRes = await prApi.getDiff(id);
      if (diffRes.data.success) {
        setDiffData(diffRes.data);
      }

      // Fetch checks
      const checksRes = await governanceApi.getChecks(id);
      if (checksRes.data.success) {
        setChecks(checksRes.data.checks || []);
      }

      // Fetch merge eligibility
      fetchEligibility();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEligibility = async () => {
    setLoadingEligibility(true);
    try {
      const eligRes = await prApi.getMergeEligibility(id);
      if (eligRes.data.success) {
        setEligibility(eligRes.data.eligibility);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingEligibility(false);
    }
  };

  useEffect(() => {
    fetchPRData();
  }, [owner, repo, id]);

  const handleMerge = async (mergeOptions) => {
    setIsMerging(true);
    try {
      const res = await prApi.merge(id, mergeOptions);
      if (res.data.success) {
        fetchPRData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Merge failed');
    } finally {
      setIsMerging(false);
    }
  };

  const handleSubmitReview = async (reviewData) => {
    setIsSubmittingReview(true);
    try {
      await prApi.submitReview(id, reviewData);
      setShowReviewModal(false);
      fetchPRData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmittingComment(true);
    try {
      await prApi.addComment(id, { body: newComment.trim() });
      setNewComment('');
      fetchPRData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleAddInlineComment = async (commentData) => {
    try {
      await prApi.addComment(id, commentData);
      fetchPRData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add inline comment');
    }
  };

  const handleResolveComment = async (commentId) => {
    try {
      await prApi.resolveComment(commentId);
      fetchPRData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to resolve comment');
    }
  };

  const handleTriggerChecks = async (conclusion = 'success') => {
    try {
      await governanceApi.triggerChecks(id, { conclusion });
      fetchPRData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to trigger checks');
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading pull request...</div>;
  }

  if (!repository || !pullRequest) {
    return <div className="p-12 text-center text-xs text-gray-500">Pull request not found.</div>;
  }

  const isMerged = pullRequest.state === 'merged';
  const isClosed = pullRequest.state === 'closed';
  const isDraft = pullRequest.state === 'draft' || pullRequest.isDraft;
  const isOpen = pullRequest.state === 'open';

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <Link
          to={`/${owner}/${repo}/pulls`}
          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to pull requests
        </Link>

        {/* PR Header */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{pullRequest.title}</h1>
              <span className="text-xl sm:text-2xl font-light text-gray-400">#{pullRequest.number}</span>
            </div>

            {/* Review Button */}
            {isOpen && (
              <button
                onClick={() => setShowReviewModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-2xs self-start sm:self-auto transition"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Submit review</span>
              </button>
            )}
          </div>

          {/* Badges Bar */}
          <div className="flex items-center gap-3 mt-3 text-xs flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold text-white ${
                isMerged
                  ? 'bg-purple-600'
                  : isDraft
                  ? 'bg-gray-500'
                  : isOpen
                  ? 'bg-green-600'
                  : 'bg-red-600'
              }`}
            >
              {isMerged ? (
                <GitMerge className="w-4 h-4" />
              ) : (
                <GitPullRequest className="w-4 h-4" />
              )}
              <span className="capitalize">{pullRequest.state}</span>
            </span>

            <span className="text-gray-600">
              <span className="font-semibold text-gray-900">{pullRequest.author?.username}</span> wants to merge into{' '}
              <span className="font-mono font-semibold bg-gray-100 px-1.5 py-0.5 rounded text-gray-800">
                {pullRequest.targetBranch}
              </span>{' '}
              from{' '}
              <span className="font-mono font-semibold bg-gray-100 px-1.5 py-0.5 rounded text-gray-800">
                {pullRequest.sourceBranch}
              </span>
            </span>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 border-b border-gray-200 mt-5 -mb-4 text-xs font-medium">
            <button
              onClick={() => setActiveTab('conversation')}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition ${
                activeTab === 'conversation'
                  ? 'border-blue-600 text-gray-900 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-gray-500" />
              <span>Conversation ({pullRequest.comments?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab('commits')}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition ${
                activeTab === 'commits'
                  ? 'border-blue-600 text-gray-900 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <GitCommit className="w-4 h-4 text-gray-500" />
              <span>Commits ({commits.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('files')}
              className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition ${
                activeTab === 'files'
                  ? 'border-blue-600 text-gray-900 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <FileDiff className="w-4 h-4 text-gray-500" />
              <span>Files changed ({diffData?.totalFiles || 0})</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Conversation & Governance Card */}
        {activeTab === 'conversation' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
            <div className="lg:col-span-9 space-y-6">
              {/* Description Card */}
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs text-xs">
                <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src={pullRequest.author?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${pullRequest.author?.username}`}
                      alt={pullRequest.author?.username}
                      className="w-5 h-5 rounded-full"
                    />
                    <span className="font-bold text-gray-900">{pullRequest.author?.username}</span>
                    <span className="text-gray-500">
                      opened this pull request on {new Date(pullRequest.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded border border-gray-200 text-[10px] text-gray-500 font-medium">
                    Author
                  </span>
                </div>
                <div className="p-5 text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-xs">
                  {pullRequest.description || 'No description provided.'}
                </div>
              </div>

              {/* Reviews Summary Section */}
              {reviews.length > 0 && (
                <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs text-xs space-y-2">
                  <span className="font-bold text-gray-900 block">Submitted Reviews</span>
                  <div className="divide-y divide-gray-100">
                    {reviews.map((rev) => (
                      <div key={rev._id} className="py-2.5 flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <img
                            src={rev.reviewer?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${rev.reviewer?.username}`}
                            alt={rev.reviewer?.username}
                            className="w-5 h-5 rounded-full"
                          />
                          <span className="font-bold text-gray-900">{rev.reviewer?.username}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              rev.state === 'approved'
                                ? 'bg-green-100 text-green-800'
                                : rev.state === 'changes_requested'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {rev.state}
                          </span>
                        </div>
                        <span className="text-gray-400 text-[11px] font-mono">
                          Commit: {rev.commitSha?.substring(0, 7)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* General Comments */}
              {pullRequest.comments &&
                pullRequest.comments.map((comment) => (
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
                        <span className="text-gray-500">
                          commented on {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="p-5 text-gray-800 leading-relaxed whitespace-pre-wrap font-sans text-xs">
                      {comment.body}
                    </div>
                  </div>
                ))}

              {/* Activity Timeline */}
              <IssueTimeline timeline={pullRequest.timeline} />

              {/* Automated Checks List */}
              <ChecksList
                checks={checks}
                onTriggerCheck={handleTriggerChecks}
                isRunning={loadingEligibility}
              />

              {/* SIGNATURE GOVERNANCE MERGE CARD */}
              <MergeEligibilityPanel
                pullRequest={pullRequest}
                eligibility={eligibility}
                loadingEligibility={loadingEligibility}
                onRefreshEligibility={fetchEligibility}
                onMerge={handleMerge}
                isMerging={isMerging}
                user={user}
              />

              {/* Add Conversation Comment */}
              <form
                onSubmit={handleAddComment}
                className="bg-white border border-gray-200 rounded-lg p-4 shadow-2xs text-xs space-y-3"
              >
                <div className="font-semibold text-gray-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  <span>Leave a comment</span>
                </div>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Leave general comment on this pull request..."
                  className="w-full h-24 p-3 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 text-xs resize-y"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingComment || !newComment.trim()}
                    className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded font-semibold shadow-2xs disabled:bg-gray-200 disabled:text-gray-400"
                  >
                    {submittingComment ? 'Submitting...' : 'Comment'}
                  </button>
                </div>
              </form>
            </div>

            {/* Sidebar info */}
            <aside className="lg:col-span-3 space-y-6 text-xs">
              <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs space-y-3">
                <span className="font-bold text-gray-900 block">Reviewers</span>
                {pullRequest.requestedReviewers && pullRequest.requestedReviewers.length > 0 ? (
                  <div className="space-y-1.5">
                    {pullRequest.requestedReviewers.map((r) => (
                      <div key={r._id} className="flex items-center gap-2">
                        <img
                          src={r.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${r.username}`}
                          alt={r.username}
                          className="w-5 h-5 rounded-full"
                        />
                        <span className="font-medium text-gray-800">{r.username}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-gray-400">No reviewers requested</div>
                )}
              </div>

              <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-2xs space-y-3">
                <span className="font-bold text-gray-900 block">Branch Details</span>
                <div className="space-y-1 font-mono text-[11px] text-gray-600">
                  <div>
                    Head SHA: <span className="font-semibold text-gray-900">{pullRequest.sourceSha?.substring(0, 7)}</span>
                  </div>
                  <div>
                    Base SHA: <span className="font-semibold text-gray-900">{pullRequest.targetSha?.substring(0, 7)}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Tab 2: Commits List */}
        {activeTab === 'commits' && (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs divide-y divide-gray-100 text-xs">
            {commits.map((c) => (
              <div key={c.hash} className="p-3.5 flex items-center justify-between hover:bg-gray-50">
                <div>
                  <div className="font-bold text-gray-900">{c.message}</div>
                  <div className="text-gray-500 text-[11px] mt-0.5">
                    {c.authorName} committed on {new Date(c.date).toLocaleDateString()}
                  </div>
                </div>
                <span className="font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded">
                  {c.shortHash}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Files Changed & Inline Review Diff */}
        {activeTab === 'files' && (
          <div className="space-y-4">
            <DiffViewer
              rawDiff={diffData?.diff || ''}
              files={diffData?.files || []}
              inlineComments={inlineComments}
              onAddInlineComment={handleAddInlineComment}
              onResolveComment={handleResolveComment}
            />
          </div>
        )}
      </div>

      {/* Review Submission Modal */}
      <ReviewModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        onSubmit={handleSubmitReview}
        isSubmitting={isSubmittingReview}
      />
    </div>
  );
}
