import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, Plus, Trash2, ArrowLeft, Check, AlertTriangle, Lock } from 'lucide-react';
import RepoHeader from '../components/RepoHeader';
import { repoApi, governanceApi } from '../services/api';

export default function BranchProtectionSettings() {
  const { owner, repo } = useParams();

  const [repository, setRepository] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Rule Modal
  const [showModal, setShowModal] = useState(false);
  const [pattern, setPattern] = useState('main');
  const [requiredApprovals, setRequiredApprovals] = useState(1);
  const [dismissStale, setDismissStale] = useState(true);
  const [requireUpToDate, setRequireUpToDate] = useState(true);
  const [checksInput, setChecksInput] = useState('build, unit-tests');
  const [allowBypass, setAllowBypass] = useState(true);

  const fetchRules = async () => {
    try {
      const [repoRes, rulesRes] = await Promise.all([
        repoApi.getRepoDetail(owner, repo),
        governanceApi.getRules(owner, repo)
      ]);

      if (repoRes.data.success) {
        setRepository(repoRes.data.repository);
        setUserRole(repoRes.data.userRole);
      }
      if (rulesRes.data.success) {
        setRules(rulesRes.data.rules);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, [owner, repo]);

  const handleCreateRule = async (e) => {
    e.preventDefault();
    try {
      const checksArray = checksInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      await governanceApi.createRule(owner, repo, {
        pattern: pattern.trim(),
        requiredApprovalsCount: parseInt(requiredApprovals, 10),
        dismissStaleReviewsOnPush: dismissStale,
        requireUpToDateBranch: requireUpToDate,
        requiredChecks: checksArray,
        allowAdminBypass: allowBypass
      });

      setShowModal(false);
      fetchRules();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create protection rule');
    }
  };

  const handleDeleteRule = async (ruleId) => {
    if (window.confirm('Are you sure you want to delete this branch protection rule?')) {
      try {
        await governanceApi.deleteRule(ruleId);
        fetchRules();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete rule');
      }
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading branch protection rules...</div>;
  }

  if (!repository) {
    return <div className="p-12 text-center text-xs text-gray-500">Repository not found.</div>;
  }

  return (
    <div>
      <RepoHeader repository={repository} userRole={userRole} />

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 text-xs">
        <Link
          to={`/${owner}/${repo}/settings`}
          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to repository settings
        </Link>

        <div className="flex items-center justify-between pb-4 border-b border-gray-200">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Branch Protection Rules</span>
            </h1>
            <p className="text-gray-500 mt-1">
              Configure strict merge requirements, approvals count, automated status checks, and prevent unauthorized deletions or direct pushes.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md font-semibold transition shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add protection rule
          </button>
        </div>

        {/* Existing Rules List */}
        <div className="space-y-4">
          {rules.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400">
              No branch protection rules configured for this repository yet.
            </div>
          ) : (
            rules.map((rule) => (
              <div
                key={rule._id}
                className="bg-white p-5 rounded-xl border border-gray-200 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-gray-900 bg-gray-100 px-2.5 py-1 rounded border border-gray-200">
                      {rule.pattern}
                    </span>
                    <span className="text-gray-500 text-xs">Protected branch pattern</span>
                  </div>

                  <button
                    onClick={() => handleDeleteRule(rule._id)}
                    className="text-red-500 hover:text-red-700 p-1 rounded"
                    title="Delete rule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-gray-700">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    <span>Requires {rule.requiredApprovalsCount} approving review(s)</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    <span>
                      {rule.dismissStaleReviewsOnPush
                        ? 'Dismiss stale approvals when new commits are pushed'
                        : 'Approvals remain valid on push'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    <span>
                      {rule.requireUpToDateBranch
                        ? 'Require branch to be up to date before merging'
                        : 'Branch does not need to be up to date'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    <span>
                      {rule.allowAdminBypass
                        ? 'Administrative override permitted (logged in audit log)'
                        : 'No administrative override allowed'}
                    </span>
                  </div>
                </div>

                {rule.requiredChecks && rule.requiredChecks.length > 0 && (
                  <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                    <span className="font-semibold text-gray-700">Required status checks:</span>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                      {rule.requiredChecks.map((chk) => (
                        <span
                          key={chk}
                          className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200"
                        >
                          {chk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* New Rule Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-lg w-full p-6 text-xs">
            <h3 className="font-bold text-base text-gray-900 mb-4 pb-2 border-b">
              Add branch protection rule
            </h3>

            <form onSubmit={handleCreateRule} className="space-y-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Branch name pattern
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. main or release/*"
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Required number of approving reviews
                </label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={requiredApprovals}
                  onChange={(e) => setRequiredApprovals(e.target.value)}
                  className="w-24 px-3 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">
                  Required automated status checks (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. build, unit-tests, lint"
                  value={checksInput}
                  onChange={(e) => setChecksInput(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded font-mono text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dismissStale}
                    onChange={(e) => setDismissStale(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Dismiss stale pull request approvals when new commits are pushed</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireUpToDate}
                    onChange={(e) => setRequireUpToDate(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Require branches to be up to date before merging</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowBypass}
                    onChange={(e) => setAllowBypass(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Allow repository owner administrative override (audit logged)</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 border border-gray-300 rounded text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-2xs"
                >
                  Create rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
