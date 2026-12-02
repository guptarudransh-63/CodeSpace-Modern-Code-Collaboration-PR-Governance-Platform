import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CircleDot, CheckCircle2, MessageSquare, Plus, Search, Tag, Filter } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import { repoApi, issueApi } from '../services/api';

export default function IssueList() {
  const { owner, repo } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [issues, setIssues] = useState([]);
  const [openCount, setOpenCount] = useState(0);
  const [closedCount, setClosedCount] = useState(0);
  const [selectedState, setSelectedState] = useState('open');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const [repoRes, issueRes] = await Promise.all([
          repoApi.getRepoDetail(owner, repo),
          issueApi.getIssues(owner, repo, { state: selectedState, search })
        ]);

        if (repoRes.data.success) {
          setRepository(repoRes.data.repository);
          setUserRole(repoRes.data.userRole);
        }
        if (issueRes.data.success) {
          setIssues(issueRes.data.issues);
          setOpenCount(issueRes.data.openCount);
          setClosedCount(issueRes.data.closedCount);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchIssues();
  }, [owner, repo, selectedState, search]);

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading issues...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} issueCount={openCount} />

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
        {/* Search & Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search all issues..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-blue-500 shadow-2xs"
            />
          </div>

          <Link
            to={`/${owner}/${repo}/issues/new`}
            className="flex items-center gap-1.5 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-semibold text-xs transition shadow-2xs self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New issue</span>
          </Link>
        </div>

        {/* Issue List Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-2xs text-xs">
          {/* State Filter Header */}
          <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4 font-medium text-gray-600">
              <button
                onClick={() => setSelectedState('open')}
                className={`flex items-center gap-1.5 transition ${
                  selectedState === 'open' ? 'font-bold text-gray-900' : 'hover:text-gray-900'
                }`}
              >
                <CircleDot className="w-4 h-4 text-green-600" />
                <span>{openCount} Open</span>
              </button>

              <button
                onClick={() => setSelectedState('closed')}
                className={`flex items-center gap-1.5 transition ${
                  selectedState === 'closed' ? 'font-bold text-gray-900' : 'hover:text-gray-900'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-purple-600" />
                <span>{closedCount} Closed</span>
              </button>
            </div>
          </div>

          {/* Issue rows */}
          <div className="divide-y divide-gray-100">
            {issues.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                No {selectedState} issues match your filter.
              </div>
            ) : (
              issues.map((issue) => (
                <div
                  key={issue._id}
                  className="p-3.5 flex items-start justify-between hover:bg-gray-50 transition"
                >
                  <div className="flex items-start gap-3">
                    <CircleDot
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        issue.state === 'open' ? 'text-green-600' : 'text-purple-600'
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/${owner}/${repo}/issues/${issue.number}`}
                          className="font-bold text-gray-900 hover:text-blue-600 text-sm"
                        >
                          {issue.title}
                        </Link>
                        {issue.labels &&
                          issue.labels.map((l) => (
                            <span
                              key={l}
                              className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700 border border-gray-200"
                            >
                              {l}
                            </span>
                          ))}
                      </div>

                      <div className="text-gray-500 text-[11px] mt-1">
                        #{issue.number} opened on {new Date(issue.createdAt).toLocaleDateString()} by{' '}
                        <span className="font-semibold text-gray-700">{issue.author?.username}</span>
                        {issue.milestone && (
                          <span className="ml-2 px-1.5 py-0.2 bg-gray-100 text-gray-600 rounded">
                            {issue.milestone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {issue.comments && issue.comments.length > 0 && (
                    <div className="flex items-center gap-1 text-gray-400 text-xs shrink-0">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{issue.comments.length}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
