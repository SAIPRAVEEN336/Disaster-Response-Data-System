import React, { useState, useEffect, useRef } from 'react';
import { Report, Source } from '../types';
import { AlertCircle, CheckCircle2, Copy, Activity, Zap } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardViewProps {
  reports: Report[];
  sources: Source[];
}

export function DashboardView({ reports, sources }: DashboardViewProps) {
  const [msClock, setMsClock] = useState('000');
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const requestRef = useRef<number>();

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString());
      setMsClock(now.getMilliseconds().toString().padStart(3, '0'));
      requestRef.current = requestAnimationFrame(updateTime);
    };
    requestRef.current = requestAnimationFrame(updateTime);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const stats = [
    { label: 'Total Reports', value: reports.length, icon: Activity, color: 'text-blue-500', bg: 'bg-blue-50' },
    { label: 'Pending Review', value: reports.filter(r => r.status === 'PENDING').length, icon: AlertCircle, color: 'text-amber-500', bg: 'bg-amber-50' },
    { label: 'Duplicates Flagged', value: reports.filter(r => r.status === 'DUPLICATE_FLAGGED').length, icon: Copy, color: 'text-rose-500', bg: 'bg-rose-50' },
    { label: 'Resolved/Merged', value: reports.filter(r => r.status === 'RESOLVED' || r.status === 'MERGED').length, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-8 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">System Overview</h2>
          <p className="text-slate-500 mt-1">Real-time metrics on incoming disaster response data.</p>
        </div>
        
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-indigo-100 shadow-sm">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-50">
            <Zap className="w-4 h-4 text-indigo-500" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Live Stream Active</p>
            <p className="text-lg font-bold text-slate-900 font-mono flex items-baseline">
              {currentTime}<span className="text-indigo-500 text-sm ml-1">.{msClock}</span>
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              key={stat.label} 
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${stat.bg}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-sm font-medium text-slate-500 mt-1">{stat.label}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Trusted Data Sources</h3>
          <div className="space-y-4">
            {sources.map(source => (
              <div key={source.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-medium text-slate-900">{source.name}</p>
                  <p className="text-xs text-slate-500 uppercase">{source.type.replace('_', ' ')}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${source.trustScore > 85 ? 'bg-emerald-500' : source.trustScore > 60 ? 'bg-amber-500' : 'bg-rose-500'}`} 
                      style={{ width: `${source.trustScore}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700">{source.trustScore}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {reports.slice(0, 5).map(report => (
              <div key={report.id} className="flex gap-4">
                <div className="mt-1">
                  <div className="w-2 h-2 rounded-full bg-indigo-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">New {report.type.replace('_', ' ').toLowerCase()} report received</p>
                  <p className="text-sm text-slate-500">{report.title}</p>
                  <p className="text-xs text-slate-400 mt-1">{new Date(report.timestamp).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
