import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Code2,
  Search,
  Bell,
  Plus,
  GitPullRequest,
  CircleDot,
  Compass,
  User,
  LogOut,
  FolderGit2,
  Building2,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { searchAndNotifApi } from '../services/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, setUnreadCount } = useSocket();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [inboxList, setInboxList] = useState([]);

  const userMenuRef = useRef(null);
  const createMenuRef = useRef(null);
  const notifMenuRef = useRef(null);

  useEffect(() => {
    if (user) {
      searchAndNotifApi.getNotifications({ unreadOnly: 'false' }).then((res) => {
        if (res.data.success) {
          setInboxList(res.data.notifications);
          setUnreadCount(res.data.unreadCount);
        }
      }).catch(() => {});
    }
  }, [user]);

  // Sync new real-time socket notifications into inbox
  useEffect(() => {
    if (notifications.length > 0) {
      setInboxList((prev) => [notifications[0], ...prev]);
    }
  }, [notifications]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false);
      if (createMenuRef.current && !createMenuRef.current.contains(e.target)) setShowCreateMenu(false);
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target)) setShowNotifMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleMarkAllRead = async () => {
    await searchAndNotifApi.markAllRead();
    setUnreadCount(0);
    setInboxList((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <header className="bg-[#24292f] text-white text-sm sticky top-0 z-50 border-b border-gray-700">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Left: Brand & Main Navigation */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 font-bold text-base hover:text-gray-300 transition">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
              <Code2 className="w-5 h-5" />
            </div>
            <span className="tracking-tight text-white font-semibold">CodeSpace</span>
          </Link>

          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
            <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Type '/' to search repos, PRs, issues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#161b22] text-gray-200 pl-9 pr-3 py-1.5 rounded-md text-xs border border-gray-600 focus:outline-none focus:border-blue-500 w-64 focus:w-80 transition-all placeholder-gray-400"
            />
          </form>

          {/* Nav links */}
          <nav className="hidden lg:flex items-center gap-4 text-xs font-semibold text-gray-200">
            <Link to="/pulls" className="hover:text-white transition flex items-center gap-1.5 py-1">
              <GitPullRequest className="w-3.5 h-3.5 text-gray-400" /> Pull Requests
            </Link>
            <Link to="/issues" className="hover:text-white transition flex items-center gap-1.5 py-1">
              <CircleDot className="w-3.5 h-3.5 text-gray-400" /> Issues
            </Link>
            <Link to="/explore" className="hover:text-white transition flex items-center gap-1.5 py-1">
              <Compass className="w-3.5 h-3.5 text-gray-400" /> Explore
            </Link>
            <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-white transition flex items-center gap-1 text-gray-400 py-1">
              API Docs <ExternalLink className="w-3 h-3" />
            </a>
          </nav>
        </div>

        {/* Right: Actions & User Avatar */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {/* Create dropdown */}
              <div className="relative" ref={createMenuRef}>
                <button
                  onClick={() => setShowCreateMenu(!showCreateMenu)}
                  className="flex items-center gap-1 px-2.5 py-1 bg-[#21262d] hover:bg-[#30363d] border border-gray-600 rounded-md text-xs font-medium text-gray-200 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">New</span>
                </button>
                {showCreateMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white text-gray-800 rounded-md shadow-lg border border-gray-200 py-1 z-50 text-xs">
                    <Link
                      to="/new"
                      onClick={() => setShowCreateMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 transition"
                    >
                      <FolderGit2 className="w-4 h-4 text-gray-600" /> New repository
                    </Link>
                    <Link
                      to="/organizations/new"
                      onClick={() => setShowCreateMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 transition"
                    >
                      <Building2 className="w-4 h-4 text-gray-600" /> New organization
                    </Link>
                  </div>
                )}
              </div>

              {/* Notification Bell */}
              <div className="relative" ref={notifMenuRef}>
                <button
                  onClick={() => setShowNotifMenu(!showNotifMenu)}
                  className="p-1.5 rounded-md hover:bg-[#30363d] text-gray-300 hover:text-white relative transition"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-blue-500 rounded-full ring-2 ring-[#24292f]" />
                  )}
                </button>
                {showNotifMenu && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-gray-800 rounded-lg shadow-xl border border-gray-200 py-2 z-50 text-xs">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
                      <span className="font-semibold text-gray-900">Notifications ({unreadCount} unread)</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-blue-600 hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                      {inboxList.length === 0 ? (
                        <div className="px-4 py-6 text-center text-gray-400">
                          All caught up! No notifications.
                        </div>
                      ) : (
                        inboxList.slice(0, 8).map((n) => (
                          <div
                            key={n._id}
                            className={`p-3 hover:bg-gray-50 transition cursor-pointer ${!n.isRead ? 'bg-blue-50/50' : ''}`}
                            onClick={() => {
                              setShowNotifMenu(false);
                              if (n.entityType === 'pull_request') navigate(`/pulls/${n.entityId}`);
                              else if (n.entityType === 'issue') navigate(`/issues/${n.entityId}`);
                            }}
                          >
                            <div className="font-medium text-gray-900 truncate">{n.title}</div>
                            <div className="text-gray-500 text-[11px] truncate mt-0.5">{n.message}</div>
                            <div className="text-gray-400 text-[10px] mt-1">{new Date(n.createdAt).toLocaleDateString()}</div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="px-4 py-2 border-t border-gray-100 text-center bg-gray-50">
                      <Link
                        to="/notifications"
                        onClick={() => setShowNotifMenu(false)}
                        className="text-blue-600 hover:underline font-medium text-xs"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-1 focus:outline-none"
                >
                  <img
                    src={user.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${user.username}`}
                    alt={user.username}
                    className="w-7 h-7 rounded-full border border-gray-600 object-cover"
                  />
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white text-gray-800 rounded-md shadow-xl border border-gray-200 py-1.5 z-50 text-xs">
                    <div className="px-3 py-2 border-b border-gray-100">
                      <div className="text-gray-500">Signed in as</div>
                      <div className="font-semibold text-gray-900 truncate">{user.username}</div>
                    </div>
                    <Link
                      to={`/${user.username}`}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 text-gray-700"
                    >
                      <User className="w-4 h-4 text-gray-500" /> Your profile
                    </Link>
                    <Link
                      to="/repositories"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 text-gray-700"
                    >
                      <FolderGit2 className="w-4 h-4 text-gray-500" /> Your repositories
                    </Link>
                    <div className="border-t border-gray-100 my-1"></div>
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-50 text-red-600"
                    >
                      <LogOut className="w-4 h-4 text-red-500" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 text-xs font-medium text-gray-300 hover:text-white transition"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition shadow-sm"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
