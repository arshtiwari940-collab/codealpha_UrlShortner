import React, { useState, useMemo } from 'react';
import { BarChart3, Globe, Laptop, Compass, HeartPulse, Sparkles, Copy, Check, ExternalLink } from 'lucide-react';
import { UrlMapping, ClickRecord, TimeFilter } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AnalyticsViewProps {
  mapping: UrlMapping | null;
  onCopySuccess: () => void;
}

export default function AnalyticsView({ mapping, onCopySuccess }: AnalyticsViewProps) {
  const [filter, setFilter] = useState<TimeFilter>('all');
  const [copied, setCopied] = useState(false);

  // Copy helper
  const handleCopyLink = () => {
    if (!mapping) return;
    const shortUrl = `${window.location.origin}/${mapping.code}`;
    navigator.clipboard.writeText(shortUrl).then(() => {
      setCopied(true);
      onCopySuccess();
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // 1. Filter clicks based on selected time window
  const filteredClicks = useMemo(() => {
    if (!mapping || !mapping.clicksData) return [];
    
    const now = new Date();
    return mapping.clicksData.filter((click) => {
      const clickTime = new Date(click.timestamp);
      const diffMs = now.getTime() - clickTime.getTime();

      if (filter === '24h') {
        const diffHrs = diffMs / (1000 * 60 * 60);
        return diffHrs <= 24;
      }
      if (filter === '7d') {
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        return diffDays <= 7;
      }
      if (filter === '30d') {
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        return diffDays <= 30;
      }
      return true; // Use all
    });
  }, [mapping, filter]);

  // 2. Aggregate clicks for chart over the chosen time range
  const chartData = useMemo(() => {
    if (filteredClicks.length === 0) return [];

    const grouped: { [key: string]: number } = {};

    if (filter === '24h') {
      // Group by hour of the past 24 hours
      for (let i = 23; i >= 0; i--) {
        const d = new Date();
        d.setHours(d.getHours() - i);
        const label = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
        grouped[label] = 0;
      }

      filteredClicks.forEach((click) => {
        const clickHr = new Date(click.timestamp);
        const label = clickHr.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
        
        let nearestKey = Object.keys(grouped)[0];
        let minDiff = Infinity;
        const clickTimeMs = clickHr.getTime();

        Object.keys(grouped).forEach((key) => {
          const keyDate = new Date();
          const match = key.match(/(\d+):?(\d*)\s*(am|pm)/i);
          if (match) {
            let hr = parseInt(match[1]);
            const isPm = match[3].toLowerCase() === 'pm';
            if (isPm && hr !== 12) hr += 12;
            if (!isPm && hr === 12) hr = 0;
            keyDate.setHours(hr, 0, 0, 0);

            const diff = Math.abs(keyDate.getTime() - clickTimeMs);
            if (diff < minDiff) {
              minDiff = diff;
              nearestKey = key;
            }
          }
        });
        
        grouped[nearestKey] = (grouped[nearestKey] || 0) + 1;
      });
    } else {
      // Group by Day (7d, 30d, all)
      const dateCount = filter === '7d' ? 7 : filter === '30d' ? 30 : 10;
      for (let i = dateCount - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        grouped[label] = 0;
      }

      filteredClicks.forEach((click) => {
        const label = new Date(click.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        if (grouped[label] !== undefined) {
          grouped[label]++;
        } else {
          grouped[label] = 1;
        }
      });
    }

    return Object.entries(grouped)
      .map(([name, clicks]) => ({ name, clicks }))
      .slice(-30); // limit to a manageable size
  }, [filteredClicks, filter]);

  // 3. Metric breakdown helper
  const getBreakdown = (key: keyof Pick<ClickRecord, 'referrer' | 'browser' | 'device' | 'os'>) => {
    const counts: { [key: string]: number } = {};
    filteredClicks.forEach((c) => {
      const val = c[key] || 'Other';
      counts[val] = (counts[val] || 0) + 1;
    });

    const total = filteredClicks.length;
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  };

  const referrers = useMemo(() => getBreakdown('referrer'), [filteredClicks]);
  const browsers = useMemo(() => getBreakdown('browser'), [filteredClicks]);
  const devices = useMemo(() => getBreakdown('device'), [filteredClicks]);
  const osList = useMemo(() => getBreakdown('os'), [filteredClicks]);

  if (!mapping) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-900/10 rounded-2xl border border-slate-850">
        <BarChart3 className="w-12 h-12 text-slate-700 mb-4 stroke-[1.5]" />
        <h3 className="font-semibold text-slate-300 text-base">Select a link to view analytics</h3>
        <p className="text-slate-500 text-xs max-w-xs mt-1 leading-normal">
          Pick design elements from the link feed left to review real-time tracker activity and visitor profiles.
        </p>
      </div>
    );
  }

  const shortLinkText = `${window.location.origin}/${mapping.code}`;

  return (
    <div className="space-y-6">
      {/* Active Link Header card */}
      <div className="bg-slate-950/40 border border-slate-800/80 p-5 rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 blur-[80px] rounded-full pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-indigo-950/40 border border-indigo-500/20 text-indigo-400 font-mono uppercase mb-1">
              Active Link Analytics
            </span>
            <h2 className="text-lg md:text-xl font-bold text-white tracking-tight truncate font-display">
              {mapping.title || 'Page'}
            </h2>
            <p className="text-slate-400 text-xs truncate max-w-sm md:max-w-xl">
              {mapping.originalUrl}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="bg-slate-950 border border-slate-800/85 py-2.5 px-3.5 rounded-xl text-xs font-mono text-indigo-400 font-bold tracking-tight">
              /{mapping.code}
            </span>

            <button
              onClick={handleCopyLink}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 border rounded-xl text-xs font-semibold transition ${
                copied
                  ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400'
                  : 'bg-indigo-500 hover:bg-indigo-600 border-indigo-500 text-white shadow-md'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <a
              href={shortLinkText}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center px-3.5 py-2.5 bg-slate-950 border border-slate-800/85 hover:text-white rounded-xl text-slate-400 hover:bg-slate-900 transition"
              title="Test redirect link"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Top Level Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-4.5 bg-slate-950/40 border border-slate-800/60 rounded-xl">
          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 font-mono">Total Click Volume</span>
          <p className="text-2xl md:text-3xl font-extrabold text-white mt-1.5 font-display flex items-baseline gap-1">
            {filteredClicks.length}
            {mapping.clicks > filteredClicks.length && (
              <span className="text-xs text-slate-500 font-normal font-mono">
                / {mapping.clicks} total
              </span>
            )}
          </p>
        </div>

        <div className="p-4.5 bg-slate-950/40 border border-slate-800/60 rounded-xl">
          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 font-mono">Latest visit activity</span>
          <p className="text-sm md:text-base font-semibold text-slate-200 mt-2.5 truncate font-mono">
            {filteredClicks.length > 0
              ? new Date(filteredClicks[0].timestamp).toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true
                })
              : 'No visits yet'}
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4.5 bg-gradient-to-br from-indigo-950/20 to-violet-950/20 border border-indigo-900/20 rounded-xl flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-400 font-mono flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Quick Test Recommendation
            </span>
            <p className="text-[11px] text-slate-300 leading-normal pt-1.5">
              Open the shortened link in a new tab to capture stats!
            </p>
          </div>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="bg-slate-950/20 border border-slate-800/80 p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm tracking-tight text-slate-300 font-display flex items-center gap-1.5">
            <HeartPulse className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
            Click Volume Trends
          </h3>

          {/* Time Filters */}
          <div className="flex gap-1.5 p-1 bg-slate-950 border border-slate-850 rounded-lg">
            {(['24h', '7d', '30d', 'all'] as TimeFilter[]).map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition ${
                  filter === t
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-500 hover:text-slate-300 focus:outline-none'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Recharts Canvas */}
        <div className="h-56 w-full pt-1">
          {filteredClicks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <p className="text-xs text-slate-500 font-mono">No data captured for this time frame</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3347" strokeOpacity={0.2} vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#475569"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis
                  stroke="#475569"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-lg shadow-lg">
                          <p className="text-[10px] font-bold text-slate-500 font-mono uppercase">{payload[0].payload.name}</p>
                          <p className="text-xs font-extrabold text-white mt-1">
                            {payload[0].value} clicks
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorClicks)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Grid Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Referrer traffic */}
        <div className="p-5 bg-slate-950/40 border border-slate-800/60 rounded-2xl space-y-4">
          <h4 className="text-xs font-bold tracking-tight text-slate-400 font-display flex items-center gap-1.5 pb-1 border-b border-slate-800/60 uppercase">
            <Globe className="w-4 h-4 text-indigo-400 shrink-0" />
            Referrers / Traffic Sources
          </h4>

          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {referrers.length === 0 ? (
              <p className="text-[11px] text-slate-600 font-mono text-center py-4">Waiting for referral logs...</p>
            ) : (
              referrers.map((ref) => (
                <div key={ref.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 font-mono">{ref.name}</span>
                    <span className="text-indigo-400 font-mono">{ref.count} ({ref.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-1.5">
                    <div
                      className="bg-indigo-500 h-1.5 rounded-full"
                      style={{ width: `${ref.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Operating systems */}
        <div className="p-5 bg-slate-950/40 border border-slate-800/60 rounded-2xl space-y-4">
          <h4 className="text-xs font-bold tracking-tight text-slate-400 font-display flex items-center gap-1.5 pb-1 border-b border-slate-800/60 uppercase">
            <Laptop className="w-4 h-4 text-indigo-400 shrink-0" />
            Operating Systems
          </h4>

          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {osList.length === 0 ? (
              <p className="text-[11px] text-slate-600 font-mono text-center py-4">Waiting for OS logs...</p>
            ) : (
              osList.map((os) => (
                <div key={os.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 font-mono">{os.name}</span>
                    <span className="text-indigo-400 font-mono">{os.count} ({os.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-1.5">
                    <div
                      className="bg-indigo-400 h-1.5 rounded-full"
                      style={{ width: `${os.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Devices */}
        <div className="p-5 bg-slate-950/40 border border-slate-800/60 rounded-2xl space-y-4">
          <h4 className="text-xs font-bold tracking-tight text-slate-400 font-display flex items-center gap-1.5 pb-1 border-b border-slate-800/60 uppercase">
            <Laptop className="w-4 h-4 text-indigo-400 shrink-0" />
            Device Classes
          </h4>

          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {devices.length === 0 ? (
              <p className="text-[11px] text-slate-600 font-mono text-center py-4">Waiting for device profiling...</p>
            ) : (
              devices.map((dev) => (
                <div key={dev.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 font-mono">{dev.name}</span>
                    <span className="text-indigo-400 font-mono">{dev.count} ({dev.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-1.5">
                    <div
                      className="bg-indigo-400 h-1.5 rounded-full"
                      style={{ width: `${dev.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Browsers */}
        <div className="p-5 bg-slate-950/40 border border-slate-800/60 rounded-2xl space-y-4">
          <h4 className="text-xs font-bold tracking-tight text-slate-400 font-display flex items-center gap-1.5 pb-1 border-b border-slate-800/60 uppercase">
            <Compass className="w-4 h-4 text-indigo-400 shrink-0" />
            Browser Engines
          </h4>

          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {browsers.length === 0 ? (
              <p className="text-[11px] text-slate-600 font-mono text-center py-4">Waiting for browser profile logs...</p>
            ) : (
              browsers.map((b) => (
                <div key={b.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 font-mono">{b.name}</span>
                    <span className="text-indigo-400 font-mono">{b.count} ({b.percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-1.5">
                    <div
                      className="bg-indigo-400 h-1.5 rounded-full"
                      style={{ width: `${b.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
