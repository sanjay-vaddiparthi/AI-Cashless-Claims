import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  Database,
  FilePlus2,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Shield,
  Stethoscope,
  UploadCloud,
  X,
  FileJson,
  Library,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatLabel } from '../utils/format';

interface NavGroup {
  label: string;
  items: {
    label: string;
    to: string;
    icon: React.FC<{ className?: string }>;
    end?: boolean;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Claims Directory', to: '/claims', icon: FileText, end: true },
      { label: 'New Claim', to: '/claims/new', icon: FilePlus2 },
    ],
  },
  {
    label: 'Adjudication & AI',
    items: [
      { label: 'Reviewer Queue', to: '/reviewer/queue', icon: ClipboardCheck },
      { label: 'Multilingual Assistant', to: '/assistant', icon: MessageSquare },
      { label: 'Semantic Search', to: '/search', icon: Search },
    ],
  },
  {
    label: 'Real-Time Ingestion',
    items: [
      { label: 'Document Upload', to: '/ingestion', icon: UploadCloud, end: true },
      { label: 'Structured EHR JSON', to: '/ingestion/structured', icon: FileJson },
      { label: 'Knowledge Base', to: '/ingestion/knowledge-base', icon: Library },
    ],
  },
  {
    label: 'Reference Rules',
    items: [
      { label: 'Policy Templates', to: '/reference/policies', icon: BookOpen },
      { label: 'Clinical Guidelines', to: '/reference/guidelines', icon: Stethoscope },
      { label: 'Tariff Benchmarks', to: '/reference/tariffs', icon: IndianRupee },
    ],
  },
  {
    label: 'Platform',
    items: [
      { label: 'System Health', to: '/system-health', icon: Activity },
    ],
  },
];

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickClaim, setQuickClaim] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickClaim.trim();
    if (cleaned) {
      navigate(`/claims/${encodeURIComponent(cleaned)}`);
      setQuickClaim('');
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#022B3A] text-[#FFFFFF]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#1F7A8C]/35 px-5 py-4">
        <Link to="/dashboard" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F7A8C] text-[#FFFFFF] shadow-sm">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-[#FFFFFF]">ClaimsCopilot AI</p>
            <p className="text-[11px] font-medium text-[#BFDBF7]">Cashless Claims Engine</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[#BFDBF7] hover:bg-[#1F7A8C]/30 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-[#BFDBF7]/70">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-[#1F7A8C] text-[#FFFFFF] shadow-sm'
                          : 'text-[#E1E5F2]/85 hover:bg-[#1F7A8C]/25 hover:text-[#FFFFFF]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Logged-in user card */}
      <div className="border-t border-[#1F7A8C]/35 p-4">
        <div className="mb-3 rounded-lg bg-[#1F7A8C]/20 p-3">
          <p className="truncate text-sm font-semibold text-[#FFFFFF]">{user?.full_name || 'Authenticated User'}</p>
          <p className="truncate text-xs text-[#BFDBF7]">{user?.email}</p>
          <span className="mt-1.5 inline-block rounded-md bg-[#BFDBF7]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#BFDBF7]">
            {formatLabel(user?.role)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#BFDBF7]/30 px-3 py-2 text-xs font-semibold text-[#E1E5F2] transition-colors hover:bg-[#1F7A8C] hover:text-[#FFFFFF]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#E1E5F2] text-[#022B3A]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#022B3A]/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#BFDBF7] bg-[#FFFFFF]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#BFDBF7] p-2 text-[#022B3A] hover:bg-[#E1E5F2] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 rounded-lg bg-[#E1E5F2]/80 px-3 py-1.5 text-xs font-mono text-[#022B3A] sm:flex">
              <Database className="h-3.5 w-3.5 text-[#1F7A8C]" />
              <span className="font-semibold text-[#1F7A8C]">ROUTE:</span>
              <span>{location.pathname}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleQuickJump} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F7A8C]" />
              <input
                type="text"
                value={quickClaim}
                onChange={(e) => setQuickClaim(e.target.value)}
                placeholder="Jump to claim (e.g. CLM-2026-0001)"
                className="w-64 rounded-lg border border-[#BFDBF7] bg-[#E1E5F2]/40 py-1.5 pl-9 pr-3 text-xs text-[#022B3A] placeholder-[#022B3A]/45 focus:border-[#1F7A8C] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </form>
            <Link to="/claims/new" className="btn-primary py-2 text-xs">
              <FilePlus2 className="h-4 w-4" />
              <span className="hidden sm:inline">New Claim</span>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
