import { X, BarChart3, Globe, ShieldAlert, Monitor, Laptop, Calendar, Flame, Eye } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "../types";

interface StatsModalProps {
  link: Link | null;
  onClose: () => void;
}

export default function StatsModal({ link, onClose }: StatsModalProps) {
  if (!link) return null;

  const logs = link.stats?.clickLogs || [];
  const clicks = link.clicks || 0;

  // referrers breakdown
  const referrersMap: { [key: string]: number } = {};
  // devices breakdown
  const devicesMap: { [key: string]: number } = { Desktop: 0, Mobile: 0, Tablet: 0 };
  // browsers breakdown
  const browsersMap: { [key: string]: number } = {};

  logs.forEach(log => {
    // Referrer
    let ref = "Direct / Bookmark";
    const refStr = log.referrer.toLowerCase();
    if (refStr.includes("facebook")) ref = "Facebook";
    else if (refStr.includes("twitter") || refStr.includes("t.co")) ref = "Twitter / X";
    else if (refStr.includes("youtube")) ref = "YouTube";
    else if (refStr.includes("google")) ref = "Google Search";
    else if (refStr.includes("linkedin")) ref = "LinkedIn";
    else if (log.referrer && log.referrer !== "Direct") {
      try {
        ref = new URL(log.referrer).hostname.replace("www.", "");
      } catch (_) {
        ref = log.referrer;
      }
    }
    referrersMap[ref] = (referrersMap[ref] || 0) + 1;

    // Device
    const ua = log.userAgent.toLowerCase();
    if (ua.includes("mobi") || ua.includes("iphone") || ua.includes("android")) {
      devicesMap["Mobile"]++;
    } else if (ua.includes("ipad") || ua.includes("tablet")) {
      devicesMap["Tablet"]++;
    } else {
      devicesMap["Desktop"]++;
    }

    // Browser
    let browser = "Others";
    if (ua.includes("chrome") || ua.includes("chromium")) browser = "Chrome";
    else if (ua.includes("firefox")) browser = "Firefox";
    else if (ua.includes("safari") && !ua.includes("chrome")) browser = "Safari";
    else if (ua.includes("edge")) browser = "Edge";
    browsersMap[browser] = (browsersMap[browser] || 0) + 1;
  });

  const parsedReferrers = Object.entries(referrersMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const parsedBrowsers = Object.entries(browsersMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return (
    <AnimatePresence>
      <div id="stats-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        />

        {/* Modal Box */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl p-6 md:p-8"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-6 text-left">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold font-display text-slate-800">Visitor Analytics</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate max-w-md">{link.title || link.longUrl}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition"
              id="stats-close-btn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6 text-left">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-xs text-slate-500 font-medium font-sans">Total Clicks</span>
              <div className="flex items-center space-x-2 mt-2">
                <Flame className="w-5 h-5 text-orange-500 fill-orange-500/10" />
                <span className="text-2xl font-bold font-mono text-slate-800">{clicks.toLocaleString()}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
              <span className="text-xs text-slate-500 font-medium font-sans">Recorded Logs</span>
              <div className="flex items-center space-x-2 mt-2">
                <Eye className="w-5 h-5 text-indigo-600" />
                <span className="text-2xl font-bold font-mono text-slate-800">{logs.length}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 col-span-2 md:col-span-1 flex flex-col justify-between">
              <span className="text-xs text-slate-500 font-medium font-sans">Created At</span>
              <div className="flex items-center space-x-2 mt-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span className="text-sm font-mono font-bold text-emerald-700">
                  {new Date(link.createdAt).toLocaleDateString("en-US", { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-250 rounded-xl">
              <ShieldAlert className="w-12 h-12 text-slate-400 mx-auto stroke-[1.2]" />
              <p className="text-slate-650 text-sm mt-3 font-sans font-semibold">No clicks recorded yet.</p>
              <p className="text-xs text-slate-450 mt-1">Once visitors open your shorten link, referrers, device split, and live logs appear here.</p>
            </div>
          ) : (
            <div className="space-y-6 text-left">
              {/* Referrers & Devices */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Referrers List */}
                <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-xl">
                  <h4 className="text-sm font-semibold text-slate-800 mb-3 flex items-center space-x-1.5">
                    <Globe className="w-4 h-4 text-indigo-600" />
                    <span>Top Referrers</span>
                  </h4>
                  <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
                    {parsedReferrers.map((ref, idx) => {
                      const pct = Math.round((ref.count / logs.length) * 100);
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-700 font-medium font-sans truncate pr-2">{ref.name}</span>
                            <span className="text-slate-500 font-mono">{ref.count} ({pct}%)</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className="bg-indigo-600 h-full rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Devices & Browsers */}
                <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-xl flex flex-col justify-between space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800 mb-3 flex items-center space-x-1.5">
                      <Laptop className="w-4 h-4 text-[#ec4899]" />
                      <span>Device Split</span>
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(devicesMap).map(([device, count]) => {
                        const pct = logs.length > 0 ? Math.round((count / logs.length) * 100) : 0;
                        return (
                          <div key={device} className="bg-white border border-slate-200/65 p-2 rounded-lg text-center shadow-xs">
                            <p className="text-[10px] text-slate-500 font-semibold">{device}</p>
                            <p className="text-[14px] font-bold font-mono text-slate-800 mt-1">{pct}%</p>
                            <p className="text-[9px] text-slate-450 font-mono mt-0.5">{count} clicks</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h5 className="text-xs font-semibold text-slate-700 mb-2 font-sans pl-0.5">Top Browsers</h5>
                    <div className="flex flex-wrap gap-2">
                      {parsedBrowsers.map((b, i) => (
                        <span key={i} className="text-[10px] uppercase font-bold font-mono px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-150">
                          {b.name}: {b.count}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Log Timeline Table */}
              <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-xl">
                <h4 className="text-sm font-semibold text-slate-800 mb-3 flex items-center space-x-1.5">
                  <Monitor className="w-4 h-4 text-emerald-600" />
                  <span>Recent Clicks Log</span>
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-650">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                        <th className="py-2 pl-1">Time</th>
                        <th className="py-2">Referrer</th>
                        <th className="py-2">IP Address</th>
                        <th className="py-2">System / OS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/50">
                      {logs.slice().reverse().slice(0, 8).map((log, index) => {
                        const timeStr = new Date(log.timestamp).toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " | " + new Date(log.timestamp).toLocaleDateString("en-US", { month: 'short', day: 'numeric' });
                        return (
                          <tr key={index} className="hover:bg-slate-100/80 transition-colors">
                            <td className="py-2 pl-1 font-mono text-slate-800 text-[11px] whitespace-nowrap">{timeStr}</td>
                            <td className="py-2 truncate max-w-[120px]" title={log.referrer}>{log.referrer}</td>
                            <td className="py-2 font-mono text-slate-500">{log.ip || "Unknown"}</td>
                            <td className="py-2 text-[10px] text-slate-600 max-w-[150px] truncate" title={log.userAgent}>
                              {log.userAgent.slice(0, 32)}...
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
