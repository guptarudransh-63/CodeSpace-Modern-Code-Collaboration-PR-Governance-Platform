import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Code2,
  CircleDot,
  GitPullRequest,
  BarChart2,
  Settings,
  Star,
  GitFork,
  Eye,
  Lock,
  Globe
} from 'lucide-react';

export default function RepoHeader({ repository, userRole, issueCount = 0, prCount = 0 }) {
  const location = useLocation();
  const [starred, setStarred] = useState(false);
  const [stars, setStars] = useState(repository.starsCount || 0);

  const ownerSlug = repository.ownerType === 'Organization' && repository.organization
    ? repository.organization.slug || 'org'
    : (repository.owner?.username || 'user');

  const repoBaseUrl = `/${ownerSlug}/${repository.slug}`;

  const isActive = (tabPath) => {
    if (tabPath === repoBaseUrl) {
      return location.pathname === repoBaseUrl || location.pathname.startsWith(`${repoBaseUrl}/tree`) || location.pathname.startsWith(`${repoBaseUrl}/blob`);
    }
    return location.pathname.startsWith(tabPath);
  };

  const handleToggleStar = () => {
    if (starred) {
      setStars((s) => s - 1);
      setStarred(false);
    } else {
      setStars((s) => s + 1);
      setStarred(true);
    }
  };

  const isMaintainerOrOwner = userRole === 'owner' || userRole === 'maintainer';

  return (
    <div className="bg-white border-b border-gray-200 pt-5">
      <div className="max-w-7xl mx-auto px-4">
        {/* Top Header: Title, Visibility, Star & Fork Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs border border-blue-200">
              <Code2 className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center text-lg sm:text-xl font-normal text-gray-700">
              <Link to={`/${ownerSlug}`} className="text-blue-600 hover:underline">
                {ownerSlug}
              </Link>
              <span className="mx-1 text-gray-400">/</span>
              <Link to={repoBaseUrl} className="font-semibold text-blue-600 hover:underline">
                {repository.name}
              </Link>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border text-gray-600 bg-gray-50 border-gray-200">
              {repository.visibility === 'private' ? (
                <>
                  <Lock className="w-3 h-3 text-amber-600" /> Private
                </>
              ) : (
                <>
                  <Globe className="w-3 h-3 text-gray-500" /> Public
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleStar}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition ${
                starred
                  ? 'bg-amber-50 border-amber-300 text-amber-700'
                  : 'bg-gray-50 hover:bg-gray-100 border-gray-300 text-gray-700'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${starred ? 'fill-amber-500 text-amber-500' : 'text-gray-500'}`} />
              <span>{starred ? 'Starred' : 'Star'}</span>
              <span className="bg-gray-200/80 px-1.5 py-0.2 rounded-full text-[10px] ml-1">
                {stars}
              </span>
            </button>

            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-gray-50 hover:bg-gray-100 border border-gray-300 text-gray-700 transition">
              <GitFork className="w-3.5 h-3.5 text-gray-500" />
              <span>Fork</span>
              <span className="bg-gray-200/80 px-1.5 py-0.2 rounded-full text-[10px] ml-1">
                {repository.forksCount || 0}
              </span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto text-xs font-medium border-b border-transparent -mb-px">
          <Link
            to={repoBaseUrl}
            className={`flex items-center gap-2 px-3 py-2.5 border-b-2 transition ${
              isActive(repoBaseUrl)
                ? 'border-blue-600 text-gray-900 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <Code2 className="w-4 h-4 text-gray-500" />
            <span>Code</span>
          </Link>

          <Link
            to={`${repoBaseUrl}/issues`}
            className={`flex items-center gap-2 px-3 py-2.5 border-b-2 transition ${
              isActive(`${repoBaseUrl}/issues`)
                ? 'border-blue-600 text-gray-900 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <CircleDot className="w-4 h-4 text-gray-500" />
            <span>Issues</span>
            {issueCount > 0 && (
              <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full text-[10px]">
                {issueCount}
              </span>
            )}
          </Link>

          <Link
            to={`${repoBaseUrl}/pulls`}
            className={`flex items-center gap-2 px-3 py-2.5 border-b-2 transition ${
              isActive(`${repoBaseUrl}/pulls`)
                ? 'border-blue-600 text-gray-900 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <GitPullRequest className="w-4 h-4 text-gray-500" />
            <span>Pull requests</span>
            {prCount > 0 && (
              <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full text-[10px]">
                {prCount}
              </span>
            )}
          </Link>

          <Link
            to={`${repoBaseUrl}/insights`}
            className={`flex items-center gap-2 px-3 py-2.5 border-b-2 transition ${
              isActive(`${repoBaseUrl}/insights`)
                ? 'border-blue-600 text-gray-900 font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <BarChart2 className="w-4 h-4 text-gray-500" />
            <span>Insights</span>
          </Link>

          {isMaintainerOrOwner && (
            <Link
              to={`${repoBaseUrl}/settings`}
              className={`flex items-center gap-2 px-3 py-2.5 border-b-2 transition ${
                isActive(`${repoBaseUrl}/settings`)
                  ? 'border-blue-600 text-gray-900 font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <Settings className="w-4 h-4 text-gray-500" />
              <span>Settings</span>
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
