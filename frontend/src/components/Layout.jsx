import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Pill,
  FileText,
  Truck,
  ClipboardList,
  BarChart3,
  Users,
  LogOut,
  Menu,
  X,
  Bell,
  ShieldCheck,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ alertCount = 0 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role;

  const navItems = [
    {
      label: 'Dashboard',
      to: '/',
      icon: LayoutDashboard,
      roles: ['ADMIN', 'PHARMACIST', 'CUSTOMER'],
    },
    {
      label: 'POS & Billing',
      to: '/pos',
      icon: ShoppingCart,
      roles: ['ADMIN', 'PHARMACIST'],
    },
    {
      label: 'Medicines',
      to: '/medicines',
      icon: Pill,
      roles: ['ADMIN', 'PHARMACIST', 'CUSTOMER'],
    },
    {
      label: 'Prescriptions',
      to: '/prescriptions',
      icon: FileText,
      roles: ['ADMIN', 'PHARMACIST', 'CUSTOMER'],
    },
    {
      label: 'Invoices & Sales',
      to: '/invoices',
      icon: Receipt,
      roles: ['ADMIN', 'PHARMACIST', 'CUSTOMER'],
    },
    {
      label: 'Suppliers',
      to: '/suppliers',
      icon: Truck,
      roles: ['ADMIN', 'PHARMACIST'],
    },
    {
      label: 'Purchases',
      to: '/purchases',
      icon: ClipboardList,
      roles: ['ADMIN', 'PHARMACIST'],
    },
    {
      label: 'Reports',
      to: '/reports',
      icon: BarChart3,
      roles: ['ADMIN', 'PHARMACIST'],
    },
    {
      label: 'Users',
      to: '/users',
      icon: Users,
      roles: ['ADMIN'],
    },
  ].filter((item) => item.roles.includes(role));

  const roleBadge = {
    ADMIN: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    PHARMACIST: 'bg-teal-500/20 text-teal-200 border-teal-400/30',
    CUSTOMER: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
  }[role] || 'bg-slate-700 text-slate-200';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-64 bg-gradient-to-b from-slate-900 via-[#0d2438] to-[#083344] text-white flex flex-col transition-transform duration-200 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-teal-400 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shadow-teal-500/20">
              M+
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white leading-tight">
                MedCore PMS
              </h1>
              <p className="text-[11px] text-teal-300/90 font-medium">Pharmacy Suite</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1 text-slate-300 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-md shadow-sky-950/30'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-white/10 bg-black/15">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-200 font-bold text-sm">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user?.fullName}</p>
              <span
                className={`inline-block mt-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${roleBadge}`}
              >
                {role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-rose-500/20 hover:text-rose-200 px-3 py-2 text-xs font-semibold text-slate-200 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-100/80 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Connected to Spring Boot + MySQL Backend</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {alertCount > 0 && (
              <button
                onClick={() => navigate('/medicines')}
                className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-amber-600" />
                <span>{alertCount} Stock / Expiry Alerts</span>
              </button>
            )}
            <div className="text-right hidden md:block">
              <p className="text-xs font-semibold text-slate-800">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500">{user?.email}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
