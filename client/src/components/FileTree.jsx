import React from 'react';
import { Link } from 'react-router-dom';
import { Folder, FileText, Clock, GitCommit } from 'lucide-react';

export default function FileTree({ tree = [], ownerSlug, repoSlug, currentBranch, currentPath = '', latestCommit }) {
  const repoBase = `/${ownerSlug}/${repoSlug}`;

  // Sort: folders first, then files alphabetically
  const sortedTree = [...tree].sort((a, b) => {
    if (a.type === 'tree' && b.type !== 'tree') return -1;
    if (a.type !== 'tree' && b.type === 'tree') return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
      {/* Latest commit banner */}
      {latestCommit && (
        <div className="bg-gray-50 border-b border-gray-200 px-4 py-2.5 flex items-center justify-between text-xs text-gray-700">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold text-gray-900">{latestCommit.authorName}</span>
            <span className="text-gray-600 truncate">{latestCommit.message}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-gray-500 font-mono text-[11px]">
            <Link
              to={`${repoBase}/commits/${latestCommit.hash}`}
              className="hover:text-blue-600 flex items-center gap-1"
            >
              <GitCommit className="w-3 h-3" />
              {latestCommit.shortHash}
            </Link>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(latestCommit.date).toLocaleDateString()}
            </span>
          </div>
        </div>
      )}

      {/* File & Directory table */}
      <div className="divide-y divide-gray-100 text-xs">
        {/* Parent directory row if inside a subfolder */}
        {currentPath && (
          <div className="px-4 py-2 bg-gray-50/50 hover:bg-gray-100/50 transition">
            <Link
              to={`${repoBase}/tree/${currentBranch}/${currentPath.split('/').slice(0, -1).join('/')}`}
              className="text-blue-600 font-semibold flex items-center gap-2"
            >
              <Folder className="w-4 h-4 text-blue-500 fill-blue-500/20" />
              <span>..</span>
            </Link>
          </div>
        )}

        {sortedTree.length === 0 ? (
          <div className="p-6 text-center text-gray-400">This directory is empty.</div>
        ) : (
          sortedTree.map((item) => {
            const isFolder = item.type === 'tree';
            const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;
            const targetUrl = isFolder
              ? `${repoBase}/tree/${currentBranch}/${itemPath}`
              : `${repoBase}/blob/${currentBranch}/${itemPath}`;

            return (
              <div
                key={item.sha || item.name}
                className="px-4 py-2.5 flex items-center justify-between hover:bg-gray-50 transition"
              >
                <div className="flex items-center gap-2.5 min-w-[200px] truncate">
                  {isFolder ? (
                    <Folder className="w-4 h-4 text-blue-500 fill-blue-500/20 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                  )}
                  <Link
                    to={targetUrl}
                    className="font-medium text-gray-800 hover:text-blue-600 hover:underline truncate"
                  >
                    {item.name}
                  </Link>
                </div>

                <div className="text-gray-400 text-[11px] truncate hidden md:block max-w-sm">
                  {item.mode ? `Mode ${item.mode}` : ''}
                </div>

                <div className="text-gray-400 text-[11px] shrink-0 font-mono">
                  {item.size ? `${(item.size / 1024).toFixed(1)} KB` : ''}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
