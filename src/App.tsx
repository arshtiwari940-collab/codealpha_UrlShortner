import React, { useState, useEffect } from 'react';
import { Link, Sparkles, BarChart3, Layers, CloudLightning, RefreshCw, Layers2 } from 'lucide-react';
import { UrlMapping } from './types';
import UrlForm from './components/UrlForm';
import UrlList from './components/UrlList';
import AnalyticsView from './components/AnalyticsView';
import Toast, { ToastMessage } from './components/Toast';

export default function App() {
  const [urls, setUrls] = useState<UrlMapping[]>([]);
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load mappings from backend
  const fetchUrls = async (quiet = false) => {
    if (!quiet) setLoading(true);
    else setIsRefreshing(true);
    
    try {
      const response = await fetch('/api/urls');
      if (!response.ok) throw new Error('Unsuccessful response fetching link index.');
      const data = await response.json();
      setUrls(data);
      
      // Keep selected link active or fallback to most recent
      if (data.length > 0) {
        if (!activeCode || !data.some((u: UrlMapping) => u.code === activeCode)) {
          setActiveCode(data[0].code);
        }
      } else {
        setActiveCode(null);
      }
    } catch (err) {
      addToast('Failed to pull existing links from database.', 'error');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUrls();
  }, []);

  // Toast Management
  const addToast = (text: string, type: 'success' | 'error') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => dismissToast(id), 5000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Handlers
  const handleShortenSuccess = (newUrl: UrlMapping) => {
    setUrls((prev) => [newUrl, ...prev]);
    setActiveCode(newUrl.code);
    addToast('Successfully shortened and indexed link!', 'success');
  };

  const handleShortenError = (errMsg: string) => {
    addToast(errMsg, 'error');
  };

  const handleDelete = async (code: string) => {
    try {
      const response = await fetch(`/api/urls/${code}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Could not delete link.');
      
      addToast('Link deleted successfully.', 'success');
      
      // Update local state
      setUrls((prev) => prev.filter((u) => u.code !== code));
      if (activeCode === code) {
        setActiveCode(null);
      }
    } catch (err: any) {
      addToast(err.message || 'Connection failure.', 'error');
    }
  };

  const handleCopySuccess = () => {
    addToast('Short link copied to clipboard!', 'success');
  };

  // Find active entity
  const activeMapping = urls.find((u) => u.code === activeCode) || null;

  // Global aggregate values
  const totalClicksAcrossDb = urls.reduce((acc, u) => acc + (u.clicks || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans transition-colors relative selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* Visual background gradient halos */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-indigo-500/10 blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-violet-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Header Container */}
      <header className="border-b border-slate-800/60 bg-slate-950/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white shrink-0 shadow-md shadow-indigo-500/20">
              <Link className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white font-display leading-none block">
                Short.io
              </span>
              <span className="text-[9px] uppercase tracking-wider font-mono text-slate-500 font-bold block mt-0.5">
                Full-stack shortener
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 text-sm font-medium">
            <div className="hidden md:flex items-center gap-6 text-slate-400 text-xs tracking-wide">
              <a href="#api" className="hover:text-indigo-400 transition-colors">API Documentation</a>
              <a href="#enterprise" className="hover:text-indigo-400 transition-colors">Enterprise</a>
            </div>

            <button
              onClick={() => fetchUrls(true)}
              disabled={isRefreshing || loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
              <span>{isRefreshing ? 'Synchronizing' : 'Sync Live'}</span>
            </button>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online
            </span>
          </div>
        </div>
      </header>

      {/* Primary Dashboard Grid */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 flex-1 w-full space-y-8">
        
        {/* Hero Area */}
        <div className="text-center my-6 md:my-10">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-4 tracking-tight leading-none font-display">
            Make every link <span className="text-indigo-400">memorable.</span>
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto font-sans leading-relaxed">
            The professional URL shortener for creators, brands, and developers. Fast, secure, and permanent.
          </p>
        </div>

        {/* Upper stats banner */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900/40 backdrop-blur-sm border border-slate-800 rounded-2xl p-5 md:divide-x md:divide-slate-800/60 shadow-xl">
          <div className="space-y-0.5 md:px-4">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">Shortened Links</span>
            <p className="text-2xl font-extrabold text-white font-display mt-0.5">{urls.length}</p>
          </div>
          <div className="space-y-0.5 md:px-4">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">Aggregated Traffic</span>
            <p className="text-2xl font-extrabold text-white font-display mt-0.5">{totalClicksAcrossDb} clicks</p>
          </div>
          <div className="col-span-2 space-y-0.5 md:px-4 pt-3 md:pt-0">
            <span className="text-[10px] uppercase tracking-wider text-indigo-400 font-bold font-mono flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Analytics Service Status
            </span>
            <p className="text-xs text-slate-400 leading-relaxed font-medium mt-0.5">
              Mapping resolution profiles, device, operating systems, and referrers actively in real-time.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column (Shortener & URL List) */}
          <div className="lg:col-span-12 xl:col-span-5 space-y-6">
            <UrlForm onSuccess={handleShortenSuccess} onError={handleShortenError} />

            <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800 rounded-2xl p-5 md:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-1">
                <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500 font-display flex items-center gap-1.5">
                  <Layers2 className="w-4.5 h-4.5 text-indigo-400" />
                  Recent Activity Directory
                </h2>
                <span className="text-xs text-slate-500 font-bold font-mono">
                  {urls.length} links
                </span>
              </div>
              
              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                  <span className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-500 text-xs font-mono">Loading data from system registry...</p>
                </div>
              ) : (
                <UrlList
                  urls={urls}
                  activeCode={activeCode}
                  onSelect={(mapping) => setActiveCode(mapping.code)}
                  onDelete={handleDelete}
                  onCopySuccess={handleCopySuccess}
                />
              )}
            </div>
          </div>

          {/* Right Column (Analytics details) */}
          <div className="lg:col-span-12 xl:col-span-7">
            <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl min-h-[500px]">
              {loading ? (
                <div className="h-[430px] flex flex-col items-center justify-center gap-3">
                  <span className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-500 text-xs font-mono">Loading telemetry canvas...</p>
                </div>
              ) : (
                <AnalyticsView mapping={activeMapping} onCopySuccess={handleCopySuccess} />
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Toast Alert Queue Notifications */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Clean elegant footer */}
      <footer className="border-t border-slate-800/60 mt-auto bg-slate-950 flex items-center justify-between px-12 py-6 text-xs text-slate-500 font-sans tracking-tight">
        <div>&copy; 2026 Short.io Inc. Built with Node.js & local database.</div>
        <div className="flex gap-6 uppercase tracking-widest text-[10px]">
          <a href="#privacy" className="hover:text-white transition-colors">Privacy</a>
          <a href="#terms" className="hover:text-white transition-colors">Terms</a>
          <a href="#status" className="hover:text-white transition-colors">Status</a>
        </div>
      </footer>
    </div>
  );
}
