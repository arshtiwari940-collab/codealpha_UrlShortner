import React, { useState } from 'react';
import { Search, Copy, ExternalLink, Trash2, Calendar, MousePointerClick, Check, SortAsc } from 'lucide-react';
import { UrlMapping } from '../types';

interface UrlListProps {
  urls: UrlMapping[];
  activeCode: string | null;
  onSelect: (mapping: UrlMapping) => void;
  onDelete: (code: string) => void;
  onCopySuccess: () => void;
}

type SortOption = 'newest' | 'clicks' | 'title';

export default function UrlList({ urls, activeCode, onSelect, onDelete, onCopySuccess }: UrlListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Filter links
  const filteredUrls = urls.filter((url) => {
    const search = searchTerm.toLowerCase();
    return (
      url.title.toLowerCase().includes(search) ||
      url.code.toLowerCase().includes(search) ||
      url.originalUrl.toLowerCase().includes(search)
    );
  });

  // Sort links
  const sortedUrls = [...filteredUrls].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === 'clicks') {
      return b.clicks - a.clicks;
    }
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }
    return 0;
  });

  const handleCopy = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const origin = window.location.origin;
    const shortUrl = `${origin}/${code}`;
    
    navigator.clipboard.writeText(shortUrl).then(() => {
      setCopiedCode(code);
      onCopySuccess();
      setTimeout(() => setCopiedCode(null), 2000);
    });
  };

  const handleDelete = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this shortened link? All associated analytics will be lost.')) {
      onDelete(code);
    }
  };

  const getCleanDomain = (originalUrl: string) => {
    try {
      const url = new URL(originalUrl);
      return url.hostname;
    } catch {
      return originalUrl;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Sort Panel */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search links..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 hover:bg-slate-900/80 focus:bg-slate-950 border border-slate-800/80 focus:border-indigo-500/70 text-sm text-white rounded-xl placeholder-slate-600 outline-none transition"
          />
        </div>

        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800/80 px-2 rounded-xl">
          <SortAsc className="w-4 h-4 text-slate-500 ml-2" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-transparent py-2.5 pr-8 pl-1 text-xs font-semibold tracking-wide text-slate-300 border-none outline-none focus:ring-0 cursor-pointer"
          >
            <option value="newest" className="bg-slate-950 text-slate-300">Newest Created</option>
            <option value="clicks" className="bg-slate-950 text-slate-300">Most Clicks</option>
            <option value="title" className="bg-slate-950 text-slate-300">Alphabetical</option>
          </select>
        </div>
      </div>

      {/* List Feed */}
      <div className="space-y-2.5 h-[500px] overflow-y-auto pr-1">
        {sortedUrls.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-slate-800/80 bg-slate-900/10">
            <p className="text-slate-500 text-sm font-medium">No shortened links found.</p>
            {searchTerm && <p className="text-slate-600 text-xs mt-1">Try resetting your search query.</p>}
          </div>
        ) : (
          sortedUrls.map((url) => {
            const isActive = activeCode === url.code;
            const fullShortUrl = `${window.location.origin}/${url.code}`;
            return (
              <div
                key={url.code}
                onClick={() => onSelect(url)}
                className={`group cursor-pointer p-4.5 rounded-xl border transition-all duration-200 text-left relative overflow-hidden ${
                  isActive
                    ? 'bg-slate-800/30 border-indigo-500 shadow-lg shadow-indigo-500/5'
                    : 'bg-slate-900/10 border-slate-800/80 hover:border-slate-800 hover:bg-slate-800/20 shadow-sm'
                }`}
              >
                {/* Visual Active Accent */}
                {isActive && (
                  <div className="absolute top-0 bottom-0 left-0 w-1 bg-indigo-500" />
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    {/* Page Title */}
                    <h3 className="font-semibold text-slate-100 text-sm tracking-tight truncate pr-6">
                      {url.title || getCleanDomain(url.originalUrl)}
                    </h3>

                    {/* Short Link & Original link info */}
                    <div className="flex flex-col gap-1">
                      <span className="text-indigo-400 font-mono text-xs font-semibold truncate">
                        {fullShortUrl.replace(/^https?:\/\//, '')}
                      </span>
                      <span className="text-slate-500 text-[11px] truncate max-w-xs md:max-w-md">
                        {url.originalUrl}
                      </span>
                    </div>

                    {/* Meta stats banner */}
                    <div className="flex items-center gap-3 pt-1 text-[10px] text-slate-500 font-semibold font-mono">
                      <span className="flex items-center gap-1">
                        <MousePointerClick className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        {url.clicks} clicks
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        {new Date(url.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Actions Block */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => handleCopy(url.code, e)}
                      title="Copy short URL to clipboard"
                      className={`p-2 rounded-lg border transition ${
                        copiedCode === url.code
                          ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400'
                          : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      {copiedCode === url.code ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <a
                      href={fullShortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title="Test short link"
                      className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <button
                      onClick={(e) => handleDelete(url.code, e)}
                      title="Delete link"
                      className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 hover:border-rose-950/40 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
