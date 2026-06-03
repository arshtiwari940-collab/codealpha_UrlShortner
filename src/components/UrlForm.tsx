import React, { useState } from 'react';
import { Link2, Sparkles, HelpCircle } from 'lucide-react';
import { UrlMapping } from '../types';

interface UrlFormProps {
  onSuccess: (newUrl: UrlMapping) => void;
  onError: (errMsg: string) => void;
}

export default function UrlForm({ onSuccess, onError }: UrlFormProps) {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCustom, setShowCustom] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalUrl.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalUrl: originalUrl.trim(),
          customCode: showCustom && customCode.trim() ? customCode.trim() : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong while shortening this link.');
      }

      onSuccess(data);
      setOriginalUrl('');
      setCustomCode('');
      setShowCustom(false);
    } catch (err: any) {
      onError(err.message || 'Connection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
      {/* Glow Effects */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-violet-500/5 blur-[100px] rounded-full pointer-events-none" />

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="url-input" className="block text-sm font-medium text-slate-300">
            Destination URL
          </label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 group-focus-within:text-indigo-400 transition-colors">
              <Link2 className="w-5 h-5" />
            </div>
            <input
              id="url-input"
              type="text"
              placeholder="Paste your long website URL here (e.g. google.com/search?q=cats)..."
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              disabled={loading}
              className="block w-full pl-11 pr-4 py-3.5 bg-slate-950 hover:bg-slate-900/80 focus:bg-slate-950 border border-slate-800/80 focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/10 text-white rounded-xl placeholder-slate-600 outline-none transition font-sans text-sm md:text-base leading-relaxed"
            />
          </div>
        </div>

        {/* Custom Alias Section */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowCustom(!showCustom)}
            className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors focus:outline-none"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {showCustom ? 'Hide custom link path' : 'Configure custom link path'}
          </button>

          {showCustom && (
            <div className="mt-3.5 space-y-2 animate-fadeIn">
              <div className="flex items-center justify-between">
                <label htmlFor="alias-input" className="block text-xs font-medium text-slate-300">
                  Custom Link Path / Alias
                </label>
                <span className="text-[10px] text-slate-500 font-mono">3-20 Alphanumerics</span>
              </div>
              <div className="flex rounded-xl bg-slate-950 border border-slate-800/80 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/10 overflow-hidden transition">
                <span className="px-3.5 py-3 bg-slate-950 border-r border-slate-850 text-xs font-medium text-slate-500 flex items-center font-mono select-none">
                  short.io/
                </span>
                <input
                  id="alias-input"
                  type="text"
                  placeholder="custom-slug"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.replace(/[^a-zA-Z0-9_\-]/g, ''))}
                  disabled={loading}
                  className="flex-1 bg-transparent px-4 py-3 text-sm text-white placeholder-slate-600 outline-none font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || !originalUrl.trim()}
          className="w-full inline-flex items-center justify-center px-6 py-3.5 border border-transparent rounded-xl text-white bg-indigo-500 hover:bg-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-500/25 active:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200 text-sm md:text-base font-bold shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 shrink-0"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 border-2 border-slate-100 border-t-transparent rounded-full animate-spin" />
              <span>Shortening and Fetching Title...</span>
            </div>
          ) : (
            <span>Shorten Link</span>
          )}
        </button>
      </form>
    </div>
  );
}
