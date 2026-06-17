import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Music, 
  Gamepad2, 
  MessageSquareText, 
  Settings, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  Activity, 
  Sparkles,
  Wifi,
  Watch
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useSmartwatchData } from '../hooks/useSmartwatchData';

export const Layout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const smartwatch = useSmartwatchData();
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Soundscapes', path: '/music', icon: Music },
    { name: 'Relaxation Center', path: '/games', icon: Gamepad2 },
    { name: 'AI Companion', path: '/chatbot', icon: MessageSquareText },
    { name: 'Connect Device', path: '/device', icon: Watch },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const getPageTitle = () => {
    const current = navItems.find(item => item.path === location.pathname);
    return current ? current.name : 'MINDSENSE';
  };

  return (
    <div className="min-h-screen bg-health-950 dark:bg-health-950 text-slate-100 flex transition-colors duration-300">
      {/* BACKGROUND NEON GLOWS */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-600/10 blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-purple-700/10 blur-[140px] animate-pulse-slow"></div>
      </div>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex flex-col w-72 glass-sidebar border-r border-white/5 min-h-screen sticky top-0 z-30 select-none">
        {/* LOGO */}
        <div className="p-6 border-b border-white/5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Activity className="h-5 w-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-blue-400 via-indigo-200 to-purple-400 bg-clip-text text-transparent">
              MINDSENSE
            </h1>
            <span className="text-[10px] uppercase tracking-widest font-semibold text-purple-400/80 flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5" /> AI Health Hub
            </span>
          </div>
        </div>

        {/* SMARTWATCH CONNECTION PREVIEW */}
        {smartwatch.isConnected && (
          <div className="mx-4 my-6 p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Wifi className="h-4 w-4 text-emerald-400 animate-pulse" />
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-emerald-500"></span>
              </div>
              <div className="truncate">
                <p className="text-xs font-semibold text-slate-200 truncate">{smartwatch.deviceName}</p>
                <p className="text-[10px] text-slate-400">Stress: {smartwatch.currentMetrics.stressScore}% • BPM: {smartwatch.currentMetrics.heartRate}</p>
              </div>
            </div>
          </div>
        )}

        {/* NAVIGATION LINKS */}
        <nav className="flex-1 px-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 group relative overflow-hidden ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-500/15 via-purple-500/10 to-transparent text-purple-300 border-l-[3px] border-purple-500 pl-[13px] shadow-[inset_1px_0_10px_rgba(168,85,247,0.05)]'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                  }`
                }
              >
                <Icon className="h-5 w-5 transition-transform group-hover:scale-105 duration-300" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* BOTTOM UTILITY / THEME TOGGLE */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={toggleTheme}
            className="flex items-center justify-between w-full px-4 py-3 rounded-xl text-sm font-semibold text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-all duration-300"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </div>
            <div className="w-8 h-4 rounded-full bg-white/10 p-0.5 transition-colors duration-300 flex items-center justify-end relative">
              <span className={`w-3 h-3 rounded-full bg-purple-400 shadow-md transform transition-transform duration-300 ${theme === 'dark' ? 'translate-x-0' : '-translate-x-4'}`}></span>
            </div>
          </button>
        </div>
      </aside>

      {/* MOBILE CONTAINER */}
      <div className="flex-1 flex flex-col min-h-screen w-full relative z-10">
        {/* HEADER BAR */}
        <header className="lg:hidden h-16 border-b border-white/5 glass-sidebar flex items-center justify-between px-4 sticky top-0 z-40 select-none">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-lg hover:bg-white/5 text-slate-300"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-500 animate-pulse" />
              <span className="font-bold text-lg bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                MINDSENSE
              </span>
            </div>
          </div>

          <button 
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300"
          >
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </header>

        {/* MOBILE DRAWER OVERLAY */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div 
              className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
              onClick={() => setMobileMenuOpen(false)}
            ></div>
            
            {/* Drawer */}
            <div className="relative w-80 max-w-[85vw] bg-health-950/95 backdrop-blur-md border-r border-white/5 h-full flex flex-col p-6 animate-fade-in z-50">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2.5">
                  <Activity className="h-5 w-5 text-indigo-400 animate-pulse" />
                  <span className="font-bold text-lg text-slate-200">MINDSENSE</span>
                </div>
                <button 
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Navigation */}
              <nav className="space-y-2 flex-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
                          isActive
                            ? 'bg-gradient-to-r from-indigo-500/15 to-purple-500/5 text-purple-300 border-l-[3px] border-purple-500 pl-[13px]'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                        }`
                      }
                    >
                      <Icon className="h-5 w-5" />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </nav>

              {/* Smartwatch Status */}
              {smartwatch.isConnected && (
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Wifi className="h-4 w-4 text-emerald-400 animate-pulse" />
                    <div>
                      <p className="text-xs font-semibold text-slate-300 truncate">{smartwatch.deviceName}</p>
                      <p className="text-[10px] text-slate-500">Connected & Synced</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MAIN BODY SCROLL AREA */}
        <main className="flex-1 p-6 lg:p-10 max-w-7xl w-full mx-auto overflow-y-auto z-10">
          {/* HEADER PATH PREVIEW */}
          <div className="hidden lg:flex items-center justify-between mb-8">
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">MINDSENSE APPLICATION</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-white mt-1">
                {getPageTitle()}
              </h2>
            </div>
            
            {/* Header Right Stats Pill */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-xs font-semibold text-emerald-400">Live AI Analysis active</span>
              </div>
            </div>
          </div>

          {/* PAGE CONTENT */}
          <div className="animate-slide-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
