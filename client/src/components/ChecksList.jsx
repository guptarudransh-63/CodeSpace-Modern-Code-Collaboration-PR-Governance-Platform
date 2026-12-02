import React, { useState } from 'react';
import { CheckCircle2, XCircle, Clock, PlayCircle, ChevronDown, ChevronRight, Terminal, RefreshCw } from 'lucide-react';

export default function ChecksList({ checks = [], onTriggerCheck, isRunning }) {
  const [expandedCheckId, setExpandedCheckId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedCheckId(expandedCheckId === id ? null : id);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm text-xs">
      {/* Header */}
      <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-gray-900">
          <Terminal className="w-4 h-4 text-gray-500" />
          <span>Automated Status Checks ({checks.length})</span>
        </div>

        {onTriggerCheck && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onTriggerCheck('success')}
              disabled={isRunning}
              className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-300 rounded text-green-700 font-medium transition shadow-2xs"
            >
              <PlayCircle className="w-3.5 h-3.5 text-green-600" />
              <span>Run checks (Pass)</span>
            </button>
            <button
              onClick={() => onTriggerCheck('failure')}
              disabled={isRunning}
              className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-300 rounded text-red-700 font-medium transition shadow-2xs"
            >
              <PlayCircle className="w-3.5 h-3.5 text-red-600" />
              <span>Simulate Failure</span>
            </button>
          </div>
        )}
      </div>

      {/* Checks list */}
      <div className="divide-y divide-gray-100">
        {checks.length === 0 ? (
          <div className="p-6 text-center text-gray-400">
            No check runs reported for this commit yet.
          </div>
        ) : (
          checks.map((check) => {
            const isCompleted = check.status === 'completed';
            const isSuccess = check.conclusion === 'success';
            const isExpanded = expandedCheckId === check._id;

            return (
              <div key={check._id} className="transition">
                <div
                  onClick={() => toggleExpand(check._id)}
                  className="px-4 py-3 flex items-center justify-between hover:bg-gray-50/80 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {/* Status icon */}
                    {check.status === 'in_progress' ? (
                      <RefreshCw className="w-4 h-4 text-blue-500 animate-spin shrink-0" />
                    ) : check.status === 'queued' ? (
                      <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                    ) : isSuccess ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    )}

                    <div>
                      <div className="font-semibold text-gray-900 font-mono flex items-center gap-2">
                        <span>{check.name}</span>
                        <span
                          className={`text-[10px] font-sans font-medium px-1.5 py-0.2 rounded border ${
                            isSuccess
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : check.status === 'in_progress'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {check.conclusion || check.status}
                        </span>
                      </div>
                      <div className="text-gray-500 text-[11px] mt-0.5">{check.summary}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-gray-400 text-[11px]">
                    {check.completedAt && (
                      <span>{new Date(check.completedAt).toLocaleTimeString()}</span>
                    )}
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                </div>

                {/* Expandable Logs output */}
                {isExpanded && (
                  <div className="bg-[#0d1117] text-gray-200 p-4 font-mono text-[11px] leading-relaxed border-t border-gray-700 overflow-x-auto">
                    <pre className="whitespace-pre-wrap">{check.logs || 'No raw logs recorded.'}</pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
