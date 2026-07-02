/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, TripRequest } from '../types';
import { 
  LayoutDashboard, 
  FileText, 
  Database, 
  BarChart3, 
  Printer, 
  Monitor, 
  ShieldCheck, 
  UserCircle, 
  ChevronDown,
  DatabaseZap,
  Globe2
} from 'lucide-react';

interface DesktopLayoutProps {
  children: React.ReactNode;
  activeTab: 'dashboard' | 'trips' | 'master' | 'reports' | 'print';
  onNavigateTo: (tab: 'dashboard' | 'trips' | 'master' | 'reports' | 'print') => void;
  currentUser: User;
  onLogout: () => void;
  tripRequests: TripRequest[];
}

export default function DesktopLayout({
  children,
  activeTab,
  onNavigateTo,
  currentUser,
  onLogout,
  tripRequests
}: DesktopLayoutProps) {
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [systemTime, setSystemTime] = useState(new Date());

  // Clock ticks
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('sr-RS', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('sr-RS', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const pendingCount = tripRequests.filter(t => t.status === 'pending').length;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-gray-100 select-none text-xs text-gray-800 font-sans" id="desktop-chrome">
      
      {/* 1. TOP WINDOW HEADERBAR */}
      <header className="h-14 bg-white border-b border-gray-200 shrink-0 flex items-center justify-between px-6 shadow-xs">
        
        {/* Left App Brand / Window controls decoration */}
        <div className="flex items-center gap-3">
          {/* Decorative controls */}
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/90 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/90 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/90 inline-block"></span>
          </div>
          
          <div className="flex items-center gap-2 border-l border-gray-200 pl-3">
            <div className="w-6 h-6 bg-blue-600 rounded-sm flex items-center justify-center font-extrabold text-white text-[11px]">PN</div>
            <span className="font-bold text-gray-700 tracking-tight text-sm uppercase">PUTNI NALOZI</span>
            <span className="text-[9px] text-gray-400 bg-gray-100 border border-gray-200 px-1.5 py-0.2 rounded-sm font-mono font-semibold">v1.2.0</span>
          </div>
        </div>

        {/* Dynamic Desktop Title */}
        <div className="hidden md:block text-gray-500 font-bold font-mono text-[11px] uppercase tracking-wider">
          {activeTab === 'dashboard' ? 'PREGLEDNA TABLA (DASHBOARD)' :
           activeTab === 'trips' ? 'EVIDENCIJA I OBRAČUN SLUŽBENIH PUTOVANJA' :
           activeTab === 'master' ? 'SISTEMSKI ŠIFARNICI I REGISTRI' :
           activeTab === 'reports' ? 'SVESKA KNJIGOVODSTVENIH IZVEŠTAJA' : 'CENTAR ZA ŠTAMPU OBRAZACA'}
        </div>

        {/* Real User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-sm border border-gray-200 transition-colors text-gray-700 font-semibold shadow-xs cursor-pointer"
          >
            <UserCircle className="w-4 h-4 text-gray-500" />
            <span>{currentUser.name}</span>
            <span className={`px-1.5 py-0.2 rounded-xs text-[8px] font-extrabold uppercase ${
              currentUser.role === 'admin' ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'
            }`}>
              {currentUser.role === 'admin' ? 'ADMIN' : 'KORISNIK'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-1.5 w-60 bg-white border border-gray-200 rounded-sm shadow-xl text-gray-800 z-50 divide-y divide-gray-100">
              <div className="p-3 bg-gray-50">
                <div className="font-bold text-gray-700 text-xs">{currentUser.name}</div>
                <div className="text-[10px] text-gray-400 font-medium mt-0.5">{currentUser.email}</div>
                <div className="mt-1.5 flex items-center gap-1">
                  <span className={`px-1.5 py-0.2 rounded-xs text-[8px] font-extrabold uppercase ${
                    currentUser.role === 'admin' ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'
                  }`}>
                    {currentUser.role === 'admin' ? 'Administrator' : 'Korisnik'}
                  </span>
                </div>
              </div>
              <div className="p-1.5">
                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 rounded-sm text-xs font-bold transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>Odjavi se sa sistema</span>
                  <ShieldCheck className="w-4 h-4 text-red-500" />
                </button>
              </div>
            </div>
          )}
        </div>

      </header>

      {/* 2. MAIN SPLIT BODY */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Side Navigation Rails (Deep Slate-900, High Density look) */}
        <aside className="w-64 bg-slate-900 text-white flex flex-col border-r border-slate-800 shrink-0">
          <nav className="flex-1 py-4 text-xs space-y-1">
            {[
              { key: 'dashboard', label: 'PREGLEDNA TABLA', icon: LayoutDashboard },
              { key: 'trips', label: 'SLUŽBENI NALOZI', icon: FileText, badge: pendingCount > 0 ? pendingCount : undefined },
              { key: 'master', label: 'SISTEMSKI REGISTRI', icon: Database, adminOnly: true },
              { key: 'reports', label: 'KNJIGA IZVEŠTAJA', icon: BarChart3, adminOnly: true },
              { key: 'print', label: 'CENTAR ZA ŠTAMPU', icon: Printer },
            ].filter(item => !item.adminOnly || currentUser.role === 'admin').map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => onNavigateTo(item.key as any)}
                  className={`w-full flex items-center justify-between px-6 py-2.5 transition-colors text-left ${
                    isActive 
                      ? 'bg-blue-600 text-white font-bold' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                    <span className="tracking-wide">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="bg-orange-500 text-white font-mono text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Sidebar Information Box */}
          <div className="p-4 border-t border-slate-800 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center border border-slate-600 font-bold text-slate-200">
              {currentUser.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="overflow-hidden">
              <div className="text-xs font-semibold truncate text-slate-100">{currentUser.name}</div>
              <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{currentUser.role === 'admin' ? 'Administrator' : 'Korisnik'}</div>
            </div>
          </div>
        </aside>

        {/* Center Workspace Content Panel */}
        <main className="flex-1 overflow-hidden flex flex-col bg-gray-100">
          {children}
        </main>

      </div>

      {/* 3. WINDOWS-LIKE BOTTOM STATUS BAR (Slate-900 matched) */}
      <footer className="h-6 bg-slate-900 border-t border-slate-800 flex items-center justify-between px-4 text-[9px] text-slate-500 uppercase tracking-wider font-mono">
        
        {/* Status segment 1: Connection & Integrity */}
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block animate-pulse"></span>
            Sistemski status: <span className="text-slate-300">Online</span>
          </span>
          <span className="text-slate-700">|</span>
          <span className="hidden sm:inline flex items-center gap-1">
            Server: <span className="text-slate-300">10.0.1.25 • v1.2.0</span>
          </span>
        </div>

        {/* Status segment 2: Current selection indicator / status helper */}
        <div className="hidden lg:block truncate max-w-sm text-slate-400">
          Korisnik: <span className="text-slate-300 font-bold">{currentUser.email || (currentUser.name.toLowerCase().replace(/\s+/g, '.') + '@firma.rs')}</span>
        </div>

        {/* Status segment 3: System clock & Calendar info */}
        <div className="flex items-center gap-2">
          <span className="hidden md:inline font-medium text-slate-400">{formatDate(systemTime)}</span>
          <span className="text-slate-700">|</span>
          <span className="font-bold text-slate-300">
            {formatTime(systemTime)}
          </span>
        </div>

      </footer>

    </div>
  );
}
