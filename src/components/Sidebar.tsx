import React from 'react';
import { LayoutDashboard, FileText, GitMerge, ShieldAlert, Radio, Pause, Play } from 'lucide-react';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  flaggedCount?: number;
  goldenRecordsCount?: number;
  isLiveStreamActive?: boolean;
  onToggleLiveStream?: () => void;
}

export function Sidebar({ 
  currentView, 
  setCurrentView,
  flaggedCount = 0,
  goldenRecordsCount = 0,
  isLiveStreamActive = true,
  onToggleLiveStream
}: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'reports', label: 'All Reports', icon: FileText },
    { 
      id: 'resolution', 
      label: 'Resolution Center', 
      icon: GitMerge, 
      badge: flaggedCount > 0 ? flaggedCount : undefined,
      badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
    },
    { id: 'sources', label: 'Data Sources', icon: ShieldAlert },
  ];

  return (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen border-r border-slate-800">
      <div className="p-6">
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <GitMerge className="w-6 h-6 text-indigo-400" />
          NexusDR
        </h1>
        <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Data Integrity System</p>
      </div>
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive 
                  ? 'bg-indigo-500/10 text-indigo-400' 
                  : 'hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Stream Control & Status Box in Sidebar Footer */}
      <div className="p-4 border-t border-slate-800 text-xs text-slate-500 space-y-3">
        {onToggleLiveStream && (
          <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className={`w-3.5 h-3.5 ${isLiveStreamActive ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
              <span className="text-slate-300 font-medium">
                {isLiveStreamActive ? 'Live Intake' : 'Intake Paused'}
              </span>
            </div>
            <button
              onClick={onToggleLiveStream}
              title={isLiveStreamActive ? 'Pause real-time stream' : 'Resume real-time stream'}
              className="p-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 transition-colors"
            >
              {isLiveStreamActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 text-emerald-400" />}
            </button>
          </div>
        )}

        <div>
          <p className="flex items-center justify-between">
            <span>System Status:</span>
            <span className="text-emerald-400 font-medium">Online (5/5)</span>
          </p>
          <p className="mt-1 flex items-center justify-between">
            <span>Golden Records:</span>
            <span className="text-indigo-400 font-semibold">{goldenRecordsCount}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
