import React, { useState } from 'react';
import { Copy, Check, FileCode, Edit3, Save, X } from 'lucide-react';

export default function CodeViewer({ filePath, content, editable = false, onSave }) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(content || '');
  const [commitMsg, setCommitMsg] = useState(`Update ${filePath}`);

  const lines = (content || '').split('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    if (onSave) {
      onSave(editContent, commitMsg);
      setIsEditing(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
      {/* File Header */}
      <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 font-mono font-medium text-gray-700">
          <FileCode className="w-4 h-4 text-gray-500" />
          <span className="font-semibold text-gray-900">{filePath}</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-500 font-sans">{lines.length} lines</span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-500 font-sans">{(new Blob([content || '']).size / 1024).toFixed(1)} KB</span>
        </div>

        <div className="flex items-center gap-2">
          {editable && !isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-300 rounded text-gray-700 font-medium transition"
            >
              <Edit3 className="w-3.5 h-3.5 text-gray-500" />
              <span>Edit</span>
            </button>
          )}

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-300 rounded text-gray-700 font-medium transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span className="text-green-600">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-gray-500" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Editor mode or Code View mode */}
      {isEditing ? (
        <div className="p-4 bg-gray-50/50">
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full h-96 p-3 font-mono text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 resize-y"
          />
          <div className="mt-3 flex items-center justify-between gap-3 bg-white p-3 border border-gray-200 rounded-md">
            <input
              type="text"
              value={commitMsg}
              onChange={(e) => setCommitMsg(e.target.value)}
              placeholder="Commit message"
              className="flex-1 px-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 border border-gray-300 rounded bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Commit changes</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto text-xs font-mono leading-relaxed bg-[#ffffff]">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="hover:bg-blue-50/30">
                  <td className="w-12 text-right pr-4 pl-3 py-0.5 select-none text-gray-400 border-r border-gray-100 bg-gray-50/40 text-[11px]">
                    {idx + 1}
                  </td>
                  <td className="pl-4 pr-3 py-0.5 whitespace-pre font-mono text-gray-800">
                    {line || ' '}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
