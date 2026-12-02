import React, { useState } from 'react';
import { CheckCircle2, AlertOctagon, MessageSquare, X } from 'lucide-react';

export default function ReviewModal({ isOpen, onClose, onSubmit, isSubmitting }) {
  const [reviewState, setReviewState] = useState('commented');
  const [summary, setSummary] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      state: reviewState,
      summary: summary.trim()
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-200 max-w-lg w-full overflow-hidden text-xs">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <span className="font-semibold text-gray-900 text-sm">Submit review</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-gray-700 font-semibold mb-1">
              Summary comment
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Leave a general summary of your review..."
              className="w-full h-28 p-2.5 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 resize-y"
            />
          </div>

          {/* Decision Radio Cards */}
          <div className="space-y-2">
            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${
                reviewState === 'commented'
                  ? 'bg-blue-50/50 border-blue-400'
                  : 'hover:bg-gray-50 border-gray-200'
              }`}
            >
              <input
                type="radio"
                name="review_decision"
                value="commented"
                checked={reviewState === 'commented'}
                onChange={() => setReviewState('commented')}
                className="mt-0.5 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <div className="font-semibold text-gray-900 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-gray-500" />
                  <span>Comment</span>
                </div>
                <div className="text-gray-500 text-[11px] mt-0.5">
                  Submit general feedback without explicit approval.
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${
                reviewState === 'approved'
                  ? 'bg-green-50/50 border-green-400'
                  : 'hover:bg-gray-50 border-gray-200'
              }`}
            >
              <input
                type="radio"
                name="review_decision"
                value="approved"
                checked={reviewState === 'approved'}
                onChange={() => setReviewState('approved')}
                className="mt-0.5 text-green-600 focus:ring-green-500"
              />
              <div>
                <div className="font-semibold text-green-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  <span>Approve</span>
                </div>
                <div className="text-gray-500 text-[11px] mt-0.5">
                  Submit feedback and approve merging these changes.
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${
                reviewState === 'changes_requested'
                  ? 'bg-red-50/50 border-red-400'
                  : 'hover:bg-gray-50 border-gray-200'
              }`}
            >
              <input
                type="radio"
                name="review_decision"
                value="changes_requested"
                checked={reviewState === 'changes_requested'}
                onChange={() => setReviewState('changes_requested')}
                className="mt-0.5 text-red-600 focus:ring-red-500"
              />
              <div>
                <div className="font-semibold text-red-900 flex items-center gap-1.5">
                  <AlertOctagon className="w-3.5 h-3.5 text-red-600" />
                  <span>Request changes</span>
                </div>
                <div className="text-gray-500 text-[11px] mt-0.5">
                  Submit feedback that must be addressed before merging.
                </div>
              </div>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold shadow-sm transition"
            >
              {isSubmitting ? 'Submitting...' : 'Submit review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
