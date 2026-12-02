import React, { useState, useRef, useEffect } from 'react';
import { GitBranch, ChevronDown, Check, Search, Plus } from 'lucide-react';

export default function BranchSelector({ branches = [], currentBranch, onSelectBranch, onNewBranch }) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredBranches = branches.filter((b) =>
    b.name.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-gray-50 hover:bg-gray-100 border border-gray-300 text-gray-700 shadow-sm transition"
      >
        <GitBranch className="w-3.5 h-3.5 text-gray-500" />
        <span className="truncate max-w-[140px]">{currentBranch || 'Branch'}</span>
        <ChevronDown className="w-3.5 h-3.5 text-gray-400 ml-0.5" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-72 rounded-lg bg-white shadow-xl border border-gray-200 py-1.5 z-40 text-xs">
          <div className="px-3 py-1.5 border-b border-gray-100">
            <div className="font-semibold text-gray-800 mb-1.5">Switch branches/tags</div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-2" />
              <input
                type="text"
                placeholder="Find or filter branch..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full pl-7 pr-2 py-1 bg-gray-50 border border-gray-200 rounded text-xs focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-gray-50 py-1">
            {filteredBranches.length === 0 ? (
              <div className="p-3 text-center text-gray-400">No branches match filter</div>
            ) : (
              filteredBranches.map((b) => (
                <button
                  key={b.name}
                  onClick={() => {
                    onSelectBranch(b.name);
                    setIsOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-50 transition"
                >
                  <span className={`font-mono truncate ${b.name === currentBranch ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                    {b.name}
                  </span>
                  {b.name === currentBranch && <Check className="w-4 h-4 text-blue-600" />}
                </button>
              ))
            )}
          </div>

          {onNewBranch && (
            <div className="p-2 border-t border-gray-100 bg-gray-50 text-center">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onNewBranch();
                }}
                className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium text-xs"
              >
                <Plus className="w-3 h-3" /> Create new branch
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
