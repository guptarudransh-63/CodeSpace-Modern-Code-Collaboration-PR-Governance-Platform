import React, { useState } from 'react';
import { Plus, MessageSquare, CheckCircle, FileDiff, Split, AlignJustify } from 'lucide-react';

export default function DiffViewer({ rawDiff = '', files = [], inlineComments = [], onAddInlineComment, onResolveComment }) {
  const [viewMode, setViewMode] = useState('unified'); // 'unified' or 'split'
  const [activeCommentLine, setActiveCommentLine] = useState(null); // { filePath, line, side }
  const [commentText, setCommentText] = useState('');

  // Helper to parse git diff into files and hunks
  const parseDiff = (diffText) => {
    const fileChunks = diffText.split(/^diff --git /m).filter(Boolean);
    return fileChunks.map((chunk) => {
      const lines = chunk.split('\n');
      const headerLine = lines[0] || '';
      const pathMatch = headerLine.match(/a\/(.+?)\s+b\/(.+)/);
      const filePath = pathMatch ? pathMatch[2] : 'unknown';

      const parsedLines = [];
      let oldLine = 0;
      let newLine = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith('@@')) {
          const match = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
          if (match) {
            oldLine = parseInt(match[1], 10) - 1;
            newLine = parseInt(match[2], 10) - 1;
          }
          parsedLines.push({ type: 'header', text: line });
        } else if (line.startsWith('+')) {
          newLine++;
          parsedLines.push({ type: 'add', text: line.substring(1), newLine, oldLine: null });
        } else if (line.startsWith('-')) {
          oldLine++;
          parsedLines.push({ type: 'del', text: line.substring(1), oldLine, newLine: null });
        } else if (!line.startsWith('\\')) {
          oldLine++;
          newLine++;
          parsedLines.push({ type: 'context', text: line.substring(1), oldLine, newLine });
        }
      }

      return { filePath, lines: parsedLines };
    });
  };

  const parsedDiffFiles = parseDiff(rawDiff);

  const handlePostComment = (filePath, line, side) => {
    if (commentText.trim() && onAddInlineComment) {
      onAddInlineComment({
        filePath,
        line,
        side,
        body: commentText.trim()
      });
      setCommentText('');
      setActiveCommentLine(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* View Mode Toggle Controls */}
      <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-lg border border-gray-200 text-xs">
        <div className="flex items-center gap-2 text-gray-700 font-medium">
          <FileDiff className="w-4 h-4 text-gray-500" />
          <span>Showing {parsedDiffFiles.length} changed file{parsedDiffFiles.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-md border border-gray-200">
          <button
            onClick={() => setViewMode('unified')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition ${
              viewMode === 'unified'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <AlignJustify className="w-3.5 h-3.5" /> Unified
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition ${
              viewMode === 'split'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Split className="w-3.5 h-3.5" /> Split
          </button>
        </div>
      </div>

      {/* Changed Files Diffs */}
      {parsedDiffFiles.length === 0 ? (
        <div className="bg-white p-8 rounded-lg border border-gray-200 text-center text-gray-400 text-xs">
          No file changes detected between source and target branches.
        </div>
      ) : (
        parsedDiffFiles.map((fileDiff) => {
          const fileComments = inlineComments.filter((c) => c.filePath === fileDiff.filePath);

          return (
            <div
              key={fileDiff.filePath}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm"
            >
              {/* File Header */}
              <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-gray-900">{fileDiff.filePath}</span>
                <span className="text-gray-500 text-[11px] font-sans">
                  {fileComments.length} comment{fileComments.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Diff Lines Table */}
              <div className="overflow-x-auto font-mono text-xs">
                <table className="w-full border-collapse">
                  <tbody>
                    {fileDiff.lines.map((lineObj, lineIdx) => {
                      const isHeader = lineObj.type === 'header';
                      const isAdd = lineObj.type === 'add';
                      const isDel = lineObj.type === 'del';
                      const lineNum = isAdd ? lineObj.newLine : (isDel ? lineObj.oldLine : lineObj.newLine);

                      // Comments on this line
                      const commentsOnThisLine = fileComments.filter((c) => c.line === lineNum);
                      const isCommentingHere =
                        activeCommentLine &&
                        activeCommentLine.filePath === fileDiff.filePath &&
                        activeCommentLine.line === lineNum;

                      return (
                        <React.Fragment key={lineIdx}>
                          <tr
                            className={`group border-b border-gray-50/50 ${
                              isHeader
                                ? 'bg-blue-50/40 text-blue-600 font-medium'
                                : isAdd
                                ? 'bg-green-50/70 hover:bg-green-100/60'
                                : isDel
                                ? 'bg-red-50/70 hover:bg-red-100/60'
                                : 'hover:bg-gray-50'
                            }`}
                          >
                            {/* Old line number */}
                            <td className="w-10 text-right pr-2 py-0.5 select-none text-gray-400 border-r border-gray-100 text-[11px]">
                              {lineObj.oldLine || ''}
                            </td>

                            {/* New line number + Add Comment Button */}
                            <td className="w-12 text-right pr-2 py-0.5 select-none text-gray-400 border-r border-gray-100 relative text-[11px]">
                              <span>{lineObj.newLine || ''}</span>
                              {!isHeader && (
                                <button
                                  onClick={() =>
                                    setActiveCommentLine(
                                      isCommentingHere
                                        ? null
                                        : { filePath: fileDiff.filePath, line: lineNum, side: isDel ? 'LEFT' : 'RIGHT' }
                                    )
                                  }
                                  title="Add line comment"
                                  className="absolute right-0 top-0.5 bottom-0.5 px-1 bg-blue-600 hover:bg-blue-700 text-white rounded opacity-0 group-hover:opacity-100 transition flex items-center justify-center shadow-xs"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              )}
                            </td>

                            {/* Prefix indicator */}
                            <td className="w-6 text-center py-0.5 select-none font-bold text-gray-500">
                              {isAdd ? '+' : isDel ? '-' : ' '}
                            </td>

                            {/* Line content */}
                            <td
                              className={`pl-2 pr-4 py-0.5 whitespace-pre ${
                                isAdd ? 'text-green-900 font-medium' : isDel ? 'text-red-900 font-medium' : 'text-gray-800'
                              }`}
                            >
                              {lineObj.text || ' '}
                            </td>
                          </tr>

                          {/* Existing Inline Comments on this line */}
                          {commentsOnThisLine.map((c) => (
                            <tr key={c._id} className="bg-amber-50/40 border-y border-amber-200">
                              <td colSpan={4} className="p-3 pl-16">
                                <div className="bg-white p-3 rounded-md border border-gray-200 shadow-xs max-w-2xl font-sans">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={c.author?.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${c.author?.username}`}
                                        alt={c.author?.username}
                                        className="w-5 h-5 rounded-full"
                                      />
                                      <span className="font-semibold text-gray-900 text-xs">{c.author?.username}</span>
                                      <span className="text-gray-400 text-[11px]">{new Date(c.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    <button
                                      onClick={() => onResolveComment && onResolveComment(c._id)}
                                      className={`text-xs flex items-center gap-1 px-2 py-0.5 rounded border transition ${
                                        c.isResolved
                                          ? 'bg-green-50 border-green-200 text-green-700'
                                          : 'hover:bg-gray-50 text-gray-600 border-gray-200'
                                      }`}
                                    >
                                      <CheckCircle className="w-3 h-3 text-green-600" />
                                      {c.isResolved ? 'Resolved' : 'Resolve thread'}
                                    </button>
                                  </div>
                                  <div className="text-gray-800 text-xs whitespace-pre-wrap">{c.body}</div>
                                </div>
                              </td>
                            </tr>
                          ))}

                          {/* Add Inline Comment Form */}
                          {isCommentingHere && (
                            <tr className="bg-blue-50/50 border-y border-blue-200">
                              <td colSpan={4} className="p-3 pl-16">
                                <div className="bg-white p-3 rounded-md border border-blue-300 shadow-md max-w-xl font-sans">
                                  <div className="text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                                    <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Comment on line {lineNum}</span>
                                  </div>
                                  <textarea
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    placeholder="Leave a comment on this line change..."
                                    className="w-full h-20 p-2 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500 resize-y"
                                    autoFocus
                                  />
                                  <div className="flex items-center justify-end gap-2 mt-2">
                                    <button
                                      onClick={() => setActiveCommentLine(null)}
                                      className="px-2.5 py-1 text-xs text-gray-600 hover:text-gray-800 rounded border border-gray-200"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => handlePostComment(fileDiff.filePath, lineNum, activeCommentLine.side)}
                                      className="px-3 py-1 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded shadow-sm"
                                    >
                                      Add comment
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
