import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Explore from './pages/Explore';
import NewRepo from './pages/NewRepo';
import NotificationsPage from './pages/NotificationsPage';
import SearchPage from './pages/SearchPage';
import UserProfile from './pages/UserProfile';
import OrganizationPage from './pages/OrganizationPage';

// Repository Pages
import RepoOverview from './pages/RepoOverview';
import BlobView from './pages/BlobView';
import CommitsPage from './pages/CommitsPage';
import CommitDetail from './pages/CommitDetail';
import BranchList from './pages/BranchList';
import IssueList from './pages/IssueList';
import IssueCreate from './pages/IssueCreate';
import IssueDetail from './pages/IssueDetail';
import PullRequestList from './pages/PullRequestList';
import PullRequestCreate from './pages/PullRequestCreate';
import PullRequestDetail from './pages/PullRequestDetail';
import RepoSettings from './pages/RepoSettings';
import BranchProtectionSettings from './pages/BranchProtectionSettings';
import RepoInsights from './pages/RepoInsights';

// Protected Route Component
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pb-16">
        <Routes>
          {/* Public / Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/search" element={<SearchPage />} />

          {/* Protected Main Views */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/new"
            element={
              <ProtectedRoute>
                <NewRepo />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Organization */}
          <Route path="/orgs/:login" element={<OrganizationPage />} />

          {/* Repository Sub-routes */}
          <Route path="/:owner/:repo" element={<RepoOverview />} />
          <Route path="/:owner/:repo/tree/:branch/*" element={<RepoOverview />} />
          <Route path="/:owner/:repo/blob/:branch/*" element={<BlobView />} />
          <Route path="/:owner/:repo/commits" element={<CommitsPage />} />
          <Route path="/:owner/:repo/commits/:sha" element={<CommitDetail />} />
          <Route path="/:owner/:repo/branches" element={<BranchList />} />
          
          {/* Issues */}
          <Route path="/:owner/:repo/issues" element={<IssueList />} />
          <Route
            path="/:owner/:repo/issues/new"
            element={
              <ProtectedRoute>
                <IssueCreate />
              </ProtectedRoute>
            }
          />
          <Route path="/:owner/:repo/issues/:number" element={<IssueDetail />} />

          {/* Pull Requests */}
          <Route path="/:owner/:repo/pulls" element={<PullRequestList />} />
          <Route
            path="/:owner/:repo/pulls/new"
            element={
              <ProtectedRoute>
                <PullRequestCreate />
              </ProtectedRoute>
            }
          />
          <Route path="/:owner/:repo/pulls/:number" element={<PullRequestDetail />} />

          {/* Settings & Insights */}
          <Route
            path="/:owner/:repo/settings"
            element={
              <ProtectedRoute>
                <RepoSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/:owner/:repo/settings/branches"
            element={
              <ProtectedRoute>
                <BranchProtectionSettings />
              </ProtectedRoute>
            }
          />
          <Route path="/:owner/:repo/insights" element={<RepoInsights />} />
          <Route path="/:owner/:repo/pulse" element={<RepoInsights />} />

          {/* User Profile (Catch-all for single segment paths) */}
          <Route path="/:username" element={<UserProfile />} />

          {/* 404 Fallback */}
          <Route
            path="*"
            element={
              <div className="max-w-md mx-auto text-center py-20 px-4">
                <div className="text-6xl font-black text-gray-200">404</div>
                <h2 className="text-xl font-bold text-gray-900 mt-4">Page not found</h2>
                <p className="text-sm text-gray-500 mt-2">
                  The page you're looking for doesn't exist or has been moved.
                </p>
                <a
                  href="/"
                  className="inline-block mt-6 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
                >
                  Return to Dashboard
                </a>
              </div>
            }
          />
        </Routes>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-700">CodeSpace</span>
            <span>© 2026 CodeSpace Inc. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4 text-gray-500">
            <a href="/explore" className="hover:text-gray-800">Explore</a>
            <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-gray-800">OpenAPI Spec</a>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-gray-800">GitHub Inspiration</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
