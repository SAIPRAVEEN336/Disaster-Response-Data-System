import React from 'react';
import { Source } from '../types';
import { Shield, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface SourcesViewProps {
  sources: Source[];
}

export function SourcesView({ sources }: SourcesViewProps) {
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">Data Sources</h2>
        <p className="text-slate-500 mt-1">Manage connected endpoints, field teams, and external agencies.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sources.map(source => (
          <div key={source.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                <Shield className="w-6 h-6" />
              </div>
              <span className={`px-2.5 py-1 text-xs font-bold rounded-full flex items-center gap-1 ${
                source.trustScore > 85 ? 'bg-emerald-100 text-emerald-700' : 
                source.trustScore > 60 ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
              }`}>
                {source.trustScore > 85 && <CheckCircle2 className="w-3 h-3" />}
                {source.trustScore <= 85 && <ShieldAlert className="w-3 h-3" />}
                {source.trustScore}% TRUST
              </span>
            </div>
            
            <h3 className="text-lg font-semibold text-slate-900 mb-1">{source.name}</h3>
            <p className="text-sm text-slate-500 mb-4 font-mono">{source.id} • {source.type.replace('_', ' ')}</p>
            
            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="text-xs font-medium text-slate-500">Status</span>
              <span className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Active Streaming
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
