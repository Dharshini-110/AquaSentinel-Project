import React, { useState } from 'react';
import { Bell, Menu, Play, RefreshCw } from 'lucide-react';
import { useAqua } from '../context/AquaContext';
import { NAV_ITEMS } from './Sidebar';

export const TopBar: React.FC = () => {
  const {
    activeModule,
    setMobileMenuOpen,
    isAnalyzing,
    annStatus,
    gaStatus,
    runFullAnalysis,
    notifications,
    markAllNotificationsRead,
    validationErrors,
    theme,
  } = useAqua();

  const [notifOpen, setNotifOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  let simStatusText = 'Simulation Ready';
  let simStatusColor = 'text-[#94A3B8]';
  if (validationErrors.length > 0) {
    simStatusText = 'Input Validation Error';
    simStatusColor = 'text-[#FF5C77]';
  } else if (isAnalyzing) {
    simStatusText = 'Running Hybrid Analysis';
    simStatusColor = 'text-[var(--theme-accent)]';
  } else if (annStatus === 'training') {
    simStatusText = 'Training Neural Network';
    simStatusColor = 'text-[var(--theme-accent-2)]';
  } else if (gaStatus === 'running') {
    simStatusText = 'Optimizing Fuzzy MFs (GA)';
    simStatusColor = 'text-[#FFB020]';
  }

  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[var(--theme-sidebar)]/80 backdrop-blur-xl border-b border-[var(--theme-border)] flex items-center justify-between gap-4">
      {/* Left: Mobile menu + Module Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex items-center gap-2.5 text-sm">
          <span className="font-display font-semibold text-[#F8FAFC] whitespace-nowrap truncate">
            {currentNav.label}
          </span>
          <span className="hidden sm:inline text-white/20" aria-hidden="true">
            /
          </span>
          <span className={`hidden sm:inline text-xs font-medium whitespace-nowrap ${simStatusColor}`}>
            {simStatusText}
          </span>
          <span className="hidden xl:inline text-white/15" aria-hidden="true">
            ·
          </span>
          <span className="hidden xl:inline text-[11px] font-mono text-[#64748B] whitespace-nowrap">
            {theme.name}
          </span>
        </div>
      </div>

      {/* Right: Notifications & Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              if (!notifOpen && unreadCount > 0) markAllNotificationsRead();
            }}
            aria-label="View notifications"
            className="relative p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--theme-accent)] text-[var(--theme-accent-ink)] text-[10px] font-mono font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setNotifOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-80 sm:w-96 z-50 rounded-xl bg-[var(--theme-surface-solid)] border border-[var(--theme-border-strong)] shadow-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--theme-border)] flex items-center justify-between">
                  <span className="text-sm font-display font-semibold text-[#F8FAFC]">
                    Activity & Model Events
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.07]">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-xs text-[#94A3B8] text-center">
                      No model events recorded yet.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              n.type === 'warning'
                                ? 'text-[#FFB020]'
                                : n.type === 'success'
                                ? 'text-[#10E5A5]'
                                : 'text-[var(--theme-accent)]'
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="text-[11px] font-mono text-[#64748B] shrink-0">
                            {new Date(n.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                          {n.detail}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => void runFullAnalysis()}
          disabled={isAnalyzing || validationErrors.length > 0}
          className="aqua-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]"
        >
          {isAnalyzing ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Analyzing
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              Run Analysis
            </>
          )}
        </button>
      </div>
    </header>
  );
};
