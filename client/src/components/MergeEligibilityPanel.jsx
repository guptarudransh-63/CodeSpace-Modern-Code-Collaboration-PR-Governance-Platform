import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  GitMerge,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ChevronDown,
  Info,
  Lock,
  RefreshCw
} from 'lucide-react';

export default function MergeEligibilityPanel({
  pullRequest,
  eligibility,
  loadingEligibility,
  onRefreshEligibility,
  onMerge,
  isMerging,
  user
}) {
  const [mergeMethod, setMergeMethod] = useState('merge_commit');
  const [commitMessage, setCommitMessage] = useState(
    `Merge pull request #${pullRequest.number} from ${pullRequest.sourceBranch}\n\n${pullRequest.title}`
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [adminOverride, setAdminOverride] = useState(false);
  const [adminOverrideReason, setAdminOverrideReason] = useState('');

  if (!eligibility) {
    return (
      <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
        Evaluating branch protection and merge eligibility...
      </div>
    );
  }

  const {
    canMerge,
    reasons = [],
    requiredApprovals = 0,
    currentApprovals = 0,
    requiredChecks = [],
    checkResults = [],
    staleApprovalStatus = false,
    upToDate = true,
    conflicts = false,
    hasProtectionRule = false,
    isAdminBypassAvailable = false
  } = eligibility;

  const isMerged = pullRequest.state === 'merged';
  const isClosed = pullRequest.state === 'closed';

  if (isMerged) {
    return (
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-5 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0">
            <GitMerge className="w-4 h-4" />
          </div>
          <div>
            <div className="font-semibold text-purple-900 text-sm">Pull request successfully merged</div>
            <div className="text-purple-700 text-xs mt-0.5">
              Changes merged into <span className="font-mono font-semibold">{pullRequest.targetBranch}</span>{' '}
              {pullRequest.mergeMetadata?.mergedAt &&
                `on ${new Date(pullRequest.mergeMetadata.mergedAt).toLocaleString()}`}
            </div>
            {pullRequest.mergeMetadata?.mergeCommitSha && (
              <div className="text-purple-600 text-[11px] font-mono mt-1">
                Commit: {pullRequest.mergeMetadata.mergeCommitSha.substring(0, 7)}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isClosed) {
    return (
      <div className="bg-gray-100 border border-gray-200 rounded-lg p-5 text-xs text-gray-700 flex items-center gap-3">
        <XCircle className="w-6 h-6 text-red-500 shrink-0" />
        <div>
          <div className="font-semibold text-gray-900">Pull request closed</div>
          <div className="text-gray-500 mt-0.5">This pull request was closed without merging.</div>
        </div>
      </div>
    );
  }

  const effectiveCanMerge = canMerge || (adminOverride && isAdminBypassAvailable);

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
      {/* Governance Status Header */}
      <div
        className={`px-5 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          effectiveCanMerge
            ? 'bg-green-50/70 border-green-200'
            : 'bg-amber-50/70 border-amber-200'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              effectiveCanMerge ? 'bg-green-600 text-white' : 'bg-amber-500 text-white'
            }`}
          >
            {effectiveCanMerge ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="font-bold text-sm text-gray-900">
              {effectiveCanMerge
                ? 'This branch has no conflicts and is eligible to merge'
                : 'Merge blocked by branch protection requirements'}
            </div>
            <div className="text-xs text-gray-600 mt-0.5 flex items-center gap-2">
              <span className="flex items-center gap-1">
                {hasProtectionRule ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Protected branch:
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5 text-gray-400" /> Unprotected branch:
                  </>
                )}
                <span className="font-mono font-semibold">{pullRequest.targetBranch}</span>
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={onRefreshEligibility}
          disabled={loadingEligibility}
          className="self-start sm:self-auto flex items-center gap-1.5 px-2.5 py-1 text-xs text-gray-600 hover:text-gray-900 bg-white hover:bg-gray-50 border border-gray-200 rounded-md transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingEligibility ? 'animate-spin' : ''}`} />
          <span>Recheck</span>
        </button>
      </div>

      {/* Conditions Breakdown Table */}
      <div className="p-5 divide-y divide-gray-100 text-xs">
        {/* 1. Required Approvals */}
        <div className="py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {currentApprovals >= requiredApprovals ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
            )}
            <span className="font-medium text-gray-800">Review approvals</span>
          </div>
          <span
            className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
              currentApprovals >= requiredApprovals
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {currentApprovals} of {requiredApprovals} required approval{requiredApprovals !== 1 ? 's' : ''}
          </span>
        </div>

        {/* 2. Stale review status */}
        <div className="py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {!staleApprovalStatus ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <span className="font-medium text-gray-800">Approval freshness</span>
          </div>
          <span className="text-gray-500 text-[11px]">
            {staleApprovalStatus ? 'One or more approvals are stale' : 'Up to date with HEAD commit'}
          </span>
        </div>

        {/* 3. Automated Checks */}
        {requiredChecks.length > 0 ? (
          <div className="py-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {checkResults.every((c) => c.passed) ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                )}
                <span className="font-medium text-gray-800">
                  Required checks ({checkResults.filter((c) => c.passed).length}/{requiredChecks.length} passed)
                </span>
              </div>
            </div>

            {/* Individual check pills */}
            <div className="pl-6 flex flex-wrap gap-2 mt-1">
              {checkResults.map((c) => (
                <span
                  key={c.name}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono border ${
                    c.passed
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {c.passed ? (
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                  ) : (
                    <XCircle className="w-3 h-3 text-red-500" />
                  )}
                  {c.name}: {c.conclusion || c.status}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              <span className="font-medium text-gray-800">Automated status checks</span>
            </div>
            <span className="text-gray-400 text-[11px]">No checks required by branch policy</span>
          </div>
        )}

        {/* 4. Branch Up to Date */}
        <div className="py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {upToDate ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
            <span className="font-medium text-gray-800">Branch up to date</span>
          </div>
          <span className="text-gray-500 text-[11px]">
            {upToDate ? 'Source branch includes target HEAD' : 'Source branch is behind target branch'}
          </span>
        </div>

        {/* 5. Merge Conflicts */}
        <div className="py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {!conflicts ? (
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium text-gray-800">Merge conflicts</span>
          </div>
          <span
            className={`font-semibold text-[11px] ${
              !conflicts ? 'text-green-700' : 'text-red-700'
            }`}
          >
            {!conflicts ? 'Clean 3-way merge possible' : 'Conflicts must be resolved before merging'}
          </span>
        </div>
      </div>

      {/* Explanatory Blockers Banner */}
      {reasons.length > 0 && !adminOverride && (
        <div className="bg-red-50 border-t border-red-100 p-4 text-xs text-red-800">
          <div className="font-semibold flex items-center gap-1.5 mb-1.5">
            <XCircle className="w-4 h-4 text-red-600" />
            <span>Why this pull request cannot be merged:</span>
          </div>
          <ul className="list-disc pl-6 space-y-1 text-[11px] text-red-700">
            {reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Admin Override Section (if allowed by branch policy) */}
      {isAdminBypassAvailable && !canMerge && (
        <div className="bg-purple-50/70 border-t border-purple-200 p-4 text-xs">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={adminOverride}
              onChange={(e) => setAdminOverride(e.target.checked)}
              className="mt-0.5 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
            />
            <div>
              <div className="font-semibold text-purple-900 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-purple-600" /> Enable Administrative Override
              </div>
              <div className="text-purple-700 text-[11px] mt-0.5">
                As repository owner, you have permission to bypass branch protection rules. This override is logged to the auditable audit log.
              </div>
            </div>
          </label>

          {adminOverride && (
            <div className="mt-3 pl-6">
              <input
                type="text"
                placeholder="Reason for administrative bypass (required for audit log)..."
                value={adminOverrideReason}
                onChange={(e) => setAdminOverrideReason(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-purple-300 rounded focus:outline-none focus:border-purple-600"
              />
            </div>
          )}
        </div>
      )}

      {/* Merge Action Controls */}
      <div className="bg-gray-50 border-t border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {!showConfirm ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowConfirm(true)}
              disabled={!effectiveCanMerge || isMerging}
              className={`flex items-center gap-2 px-4 py-2 rounded-md font-semibold text-xs transition shadow-sm ${
                effectiveCanMerge && !isMerging
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
              }`}
            >
              <GitMerge className="w-4 h-4" />
              <span>{adminOverride ? 'Admin Override & Merge' : 'Merge pull request'}</span>
            </button>

            <select
              value={mergeMethod}
              onChange={(e) => setMergeMethod(e.target.value)}
              disabled={!effectiveCanMerge || isMerging}
              className="bg-white border border-gray-300 text-gray-700 text-xs rounded-md px-2.5 py-2 font-medium focus:outline-none focus:border-blue-500"
            >
              <option value="merge_commit">Create a merge commit</option>
              <option value="squash">Squash and merge</option>
              <option value="rebase">Rebase and merge</option>
            </select>
          </div>
        ) : (
          <div className="w-full bg-white p-4 rounded-md border border-gray-300 shadow-sm">
            <div className="font-semibold text-xs text-gray-900 mb-2">Confirm Merge</div>
            <textarea
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              className="w-full h-24 p-2 text-xs font-mono border border-gray-300 rounded focus:outline-none focus:border-blue-500"
            />
            <div className="flex items-center justify-end gap-2 mt-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 border border-gray-300 rounded"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onMerge({
                    mergeMethod,
                    commitMessage,
                    adminOverride,
                    adminOverrideReason
                  });
                  setShowConfirm(false);
                }}
                disabled={isMerging}
                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-green-600 hover:bg-green-700 text-white rounded shadow-sm"
              >
                <GitMerge className="w-3.5 h-3.5" />
                <span>{isMerging ? 'Merging in progress...' : 'Confirm merge'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="text-gray-400 text-[11px] font-sans">
          Protected by CodeSpace Governance Engine
        </div>
      </div>
    </div>
  );
}
