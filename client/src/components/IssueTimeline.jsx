import React from 'react';
import {
  CircleDot,
  CheckCircle2,
  XCircle,
  GitPullRequest,
  GitMerge,
  UserCheck,
  Tag,
  GitCommit,
  Clock
} from 'lucide-react';

export default function IssueTimeline({ timeline = [] }) {
  if (timeline.length === 0) return null;

  return (
    <div className="relative pl-6 space-y-4 my-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200 text-xs">
      {timeline.map((event, idx) => {
        let icon = <Clock className="w-3.5 h-3.5 text-gray-500" />;
        let text = `${event.actor?.username || 'User'} performed an action`;

        if (event.type === 'created') {
          icon = <CircleDot className="w-3.5 h-3.5 text-green-600" />;
          text = `${event.actor?.username || 'Author'} opened this`;
        } else if (event.type === 'closed') {
          icon = <XCircle className="w-3.5 h-3.5 text-red-600" />;
          text = `${event.actor?.username || 'User'} closed this`;
        } else if (event.type === 'reopened') {
          icon = <CircleDot className="w-3.5 h-3.5 text-green-600" />;
          text = `${event.actor?.username || 'User'} reopened this`;
        } else if (event.type === 'assigned') {
          icon = <UserCheck className="w-3.5 h-3.5 text-blue-600" />;
          text = `${event.actor?.username || 'User'} assigned this`;
        } else if (event.type === 'reviewer_requested') {
          icon = <GitPullRequest className="w-3.5 h-3.5 text-purple-600" />;
          text = `${event.actor?.username || 'User'} requested a review`;
        } else if (event.type === 'review_submitted') {
          icon = <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />;
          text = `${event.actor?.username || 'Reviewer'} submitted review: ${event.metadata?.state || ''}`;
        } else if (event.type === 'head_pushed') {
          icon = <GitCommit className="w-3.5 h-3.5 text-blue-600" />;
          text = `${event.actor?.username || 'User'} pushed new commits`;
        } else if (event.type === 'merged') {
          icon = <GitMerge className="w-3.5 h-3.5 text-purple-600" />;
          text = `${event.actor?.username || 'User'} merged pull request`;
        }

        return (
          <div key={idx} className="relative flex items-center gap-3">
            <div className="absolute -left-6 w-5 h-5 rounded-full bg-white border border-gray-300 flex items-center justify-center shrink-0 z-10">
              {icon}
            </div>
            <div className="text-gray-600">
              <span className="font-semibold text-gray-900">{text}</span>{' '}
              <span className="text-gray-400 text-[11px] ml-1">
                {new Date(event.createdAt || Date.now()).toLocaleString()}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
