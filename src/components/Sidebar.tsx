import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Dna,
  GitMerge,
  LayoutDashboard,
  Map,
  Palette,
  Sliders,
  X,
} from 'lucide-react';
import { useAqua } from '../context/AquaContext';
import { THEME_LIST } from '../engine/themes';
import { ModuleId } from '../engine/types';

export interface NavItem {
  id: ModuleId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'command', label: 'Command Center', shortDesc: 'Overview & telemetry', icon: LayoutDashboard },
  { id: 'simulator', label: 'Water Simulator', shortDesc: 'Inputs & presets', icon: Sliders },
  { id: 'fuzzy', label: 'Fuzzy Logic Lab', shortDesc: 'Mamdani inference', icon: Activity },
  { id: 'neural', label: 'Neural Network Lab', shortDesc: '5-8-1 ANN & training', icon: Cpu },
  { id: 'genetic', label: 'Genetic Studio', shortDesc: 'MF optimization', icon: Dna },
  { id: 'hybrid', label: 'Hybrid Intelligence', shortDesc: 'Weighted fusion', icon: GitMerge },
  { id: 'analytics', label: 'Analytics', shortDesc: 'Trends & CSV export', icon: BarChart3 },
  { id: 'map', label: 'Monitoring Map', shortDesc: 'Demo basin stations', icon: Map },
  { id: 'learning', label: 'Learning Center', shortDesc: 'Theory & formulas', icon: BookOpen },
];

function AquaLogoMark() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="aquaLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--theme-accent)" />
          <stop offset="100%" stopColor="var(--theme-accent-2)" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill="var(--theme-bg-deep)"
        stroke="url(#aquaLogoGrad)"
        strokeOpacity="0.65"
        strokeWidth="1.5"
      />
      <path
        d="M18 7.5C18 7.5 10.5 16.2 10.5 21.3C10.5 25.4421 13.8579 28.8 18 28.8C22.1421 28.8 25.5 25.4421 25.5 21.3C25.5 16.2 18 7.5 18 7.5Z"
        stroke="url(#aquaLogoGrad)"
        strokeWidth="1.8"
        fill="url(#aquaLogoGrad)"
        fillOpacity="0.16"
      />
      <path
        d="M12.8 21.8C14.5 20.3 16.2 23.2 18 21.8C19.8 20.4 21.5 22.8 23.2 21.4"
        stroke="var(--theme-accent)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="18" cy="17.2" r="1.7" fill="#F8FAFC" />
    </svg>
  );
}

export const Sidebar: React.FC = () => {
  const {
    activeModule,
    setActiveModule,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    hybridResult,
    themeId,
    setThemeId,
  } = useAqua();

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  const navList = (isCollapsed: boolean) => (
    <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1" aria-label="Primary modules">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeModule === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            title={isCollapsed ? item.label : undefined}
            aria-current={active ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)] ${
              active
                ? 'bg-[linear-gradient(120deg,color-mix(in_srgb,var(--theme-accent)_16%,transparent),color-mix(in_srgb,var(--theme-accent-2)_14%,transparent))] text-[#F8FAFC] border border-[var(--theme-border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 transition-colors ${
                active ? 'text-[var(--theme-accent)]' : 'text-[#64748B]'
              }`}
            />
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium leading-tight truncate">{item.label}</div>
                <div className="text-[11px] text-[#64748B] truncate mt-0.5">{item.shortDesc}</div>
              </div>
            )}
          </button>
        );
      })}
    </nav>
  );

  const themePicker = (isCollapsed: boolean) => (
    <div className="p-3 border-t border-[var(--theme-border)] space-y-2.5">
      {!isCollapsed ? (
        <>
          <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Palette className="w-3.5 h-3.5 text-[var(--theme-accent-2)]" />
              Atmosphere Theme
            </span>
            <span className="font-mono font-semibold text-[var(--theme-accent)] tabular-nums">
              WQI {hybridResult.hybridScore.toFixed(1)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_LIST.map((t) => {
              const selected = themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  title={t.tagline}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all border ${
                    selected
                      ? 'bg-white/[0.08] text-[#F8FAFC] border-[var(--theme-border-strong)]'
                      : 'bg-black/20 text-[#94A3B8] border-transparent hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                    style={{
                      background: `linear-gradient(135deg, ${t.swatches[0]} 0%, ${t.swatches[1]} 100%)`,
                    }}
                  />
                  <span className="truncate">{t.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          {THEME_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              title={`Theme: ${t.name}`}
              aria-label={`Switch to ${t.name} theme`}
              className={`w-5 h-5 rounded-full border transition-transform ${
                themeId === t.id
                  ? 'scale-110 border-white'
                  : 'border-white/25 opacity-65 hover:opacity-100'
              }`}
              style={{
                background: `linear-gradient(135deg, ${t.swatches[0]} 0%, ${t.swatches[1]} 100%)`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 h-screen sticky top-0 bg-[var(--theme-sidebar)]/92 backdrop-blur-xl border-r border-[var(--theme-border)] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[258px]'
        }`}
      >
        <div className="h-16 px-3.5 flex items-center justify-between border-b border-[var(--theme-border)]">
          <button
            type="button"
            onClick={() => handleSelect('command')}
            className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none"
          >
            <AquaLogoMark />
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-base tracking-tight aqua-title-gradient whitespace-nowrap truncate">
                AquaSentinel
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {navList(sidebarCollapsed)}
        {themePicker(sidebarCollapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#030510]/80 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[276px] max-w-[85vw] h-full bg-[var(--theme-sidebar)] border-r border-[var(--theme-border)] flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--theme-border)]">
              <div className="flex items-center gap-2.5">
                <AquaLogoMark />
                <span className="font-display font-bold text-base aqua-title-gradient">
                  AquaSentinel
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navList(false)}
            {themePicker(false)}
          </aside>
        </div>
      )}
    </>
  );
};
