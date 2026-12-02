import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Bell, 
  CheckCircle2, 
  GitPullRequest, 
  GitCommit, 
  MessageSquare, 
  Check, 
  CheckCheck,
  Filter,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import { notificationsAPI } from '../services/api';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | unread
  const [marking, setMarking] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await notificationsAPI.getAll(filter === 'unread' ? { unreadOnly: true } : {});
      setNotifications(res.data.data.notifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setMarking(true);
      await notificationsAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    } finally {
      setMarking(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'PR_REVIEW_REQUESTED':
      case 'PR_REVIEW_SUBMITTED':
      case 'PR_MERGED':
        return <GitPullRequest className="w-5 h-5 text-purple-400" />;
      case 'CHECK_SUCCEEDED':
        return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'CHECK_FAILED':
        return <ShieldAlert className="w-5 h-5 text-rose-400" />;
      case 'ISSUE_COMMENT':
      case 'PR_COMMENT':
        return <MessageSquare className="w-5 h-5 text-blue-400" />;
      default:
        return <Bell className="w-5 h-5 text-zinc-400" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-zinc-800 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-emerald-400" />
            Notifications
            {unreadCount > 0 && (
              <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-semibold">
                {unreadCount} unread
              </span>
            )}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Stay updated with review requests, CI check results, comments, and PR merge statuses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                filter === 'all' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                filter === 'unread' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Unread
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              disabled={marking}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium rounded-lg border border-zinc-700 transition"
            >
              <CheckCheck className="w-4 h-4 text-emerald-400" />
              Mark all as read
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-zinc-900/40 border border-zinc-800/60 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900/30 border border-zinc-800 rounded-xl">
            <CheckCircle2 className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white">All caught up!</h3>
            <p className="text-sm text-zinc-500 mt-1">No notifications matching your filter.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((notif) => {
              const isUnread = !notif.isRead;
              return (
                <div
                  key={notif._id}
                  className={`flex items-start justify-between p-4 rounded-xl border transition ${
                    isUnread
                      ? 'bg-zinc-900/90 border-emerald-500/30 shadow-sm'
                      : 'bg-zinc-900/30 border-zinc-800/80 hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 p-2 rounded-lg bg-zinc-800/60 border border-zinc-700/50">
                      {getNotificationIcon(notif.type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">
                          {notif.title}
                        </span>
                        {isUnread && (
                          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                        )}
                        <span className="text-xs text-zinc-500">
                          {new Date(notif.createdAt).toLocaleDateString()} at{' '}
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-400 mt-1">
                        {notif.body}
                      </p>
                      {notif.link && (
                        <Link
                          to={notif.link}
                          className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 font-medium mt-2 group"
                        >
                          View details
                          <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition" />
                        </Link>
                      )}
                    </div>
                  </div>

                  {isUnread && (
                    <button
                      onClick={() => handleMarkAsRead(notif._id)}
                      title="Mark as read"
                      className="p-1.5 text-zinc-500 hover:text-emerald-400 hover:bg-zinc-800 rounded-lg transition"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
