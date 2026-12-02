import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2, Lock, User, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ login: usernameOrEmail, password });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (uname) => {
    setUsernameOrEmail(uname);
    setPassword('CodeSpace2026!');
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center px-4 py-12">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <Link to="/" className="inline-flex items-center gap-2">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
            <Code2 className="w-7 h-7" />
          </div>
        </Link>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-gray-900">
          Sign in to CodeSpace
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Modern Code Collaboration & PR Governance Platform
        </p>
      </div>

      <div className="w-full sm:max-w-md bg-white py-8 px-6 shadow-md rounded-xl border border-gray-200 text-xs">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-gray-700 font-semibold mb-1">
              Username or email address
            </label>
            <input
              type="text"
              required
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-gray-700 font-semibold">Password</label>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 border border-transparent rounded-md shadow-xs text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {/* Demo Accounts Quick-fill */}
        <div className="mt-6 pt-5 border-t border-gray-100">
          <div className="text-gray-500 text-[11px] font-semibold uppercase tracking-wider mb-2 text-center">
            Demo Accounts (Click to Fill)
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => handleQuickLogin('ashish')}
              className="p-2 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded text-left transition"
            >
              <div className="font-semibold text-gray-800">ashish (Owner)</div>
              <div className="text-gray-500 text-[10px]">Full access</div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('sarah')}
              className="p-2 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded text-left transition"
            >
              <div className="font-semibold text-gray-800">sarah (Reviewer)</div>
              <div className="text-gray-500 text-[10px]">Maintainer role</div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('elena')}
              className="p-2 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded text-left transition"
            >
              <div className="font-semibold text-gray-800">elena (Contributor)</div>
              <div className="text-gray-500 text-[10px]">PR Author</div>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('alex')}
              className="p-2 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded text-left transition"
            >
              <div className="font-semibold text-gray-800">alex (Read-only)</div>
              <div className="text-gray-500 text-[10px]">Viewer only</div>
            </button>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-600">
          New to CodeSpace?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
