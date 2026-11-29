import React, { useState } from 'react';
import { Report, Source } from '../types';
import { Filter, Search, ArrowRight } from 'lucide-react';

interface ReportsViewProps {
  reports: Report[];
  sources: Source[];
  onResolve: (id: string) => void;
}

export function ReportsView({ reports, sources, onResolve }: ReportsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  const filteredReports = reports.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchTerm.toLowerCase()) || r.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'ALL' || r.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'PENDING': return 'bg-amber-100 text-amber-800';
      case 'DUPLICATE_FLAGGED': return 'bg-rose-100 text-rose-800';
      case 'RESOLVED': return 'bg-emerald-100 text-emerald-800';
      case 'MERGED': return 'bg-slate-100 text-slate-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Incident Reports</h2>
          <p className="text-slate-500 mt-1">Manage and filter incoming data streams.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search reports..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
            />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <select 
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="pl-9 pr-8 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none bg-white"
            >
              <option value="ALL">All Types</option>
              <option value="MISSING_PERSON">Missing Person</option>
              <option value="INCIDENT">Incident</option>
              <option value="RESOURCE_REQUEST">Resource Request</option>
            </select>
          </div>
        </div>
      </header>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Report ID</th>
                <th className="px-6 py-4">Type & Title</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Source</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.map(report => {
                const source = sources.find(s => s.id === report.sourceId);
                return (
                  <tr key={report.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">{report.id}</td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">{report.title}</p>
                      <p className="text-xs text-slate-500">{report.type.replace('_', ' ')}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-700">{report.location}</td>
                    <td className="px-6 py-4">
                      <p className="text-slate-900">{source?.name || 'Unknown'}</p>
                      <p className="text-xs text-slate-500">Trust: {source?.trustScore}%</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(report.status)}`}>
                        {report.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {report.status === 'DUPLICATE_FLAGGED' ? (
                        <button 
                          onClick={() => onResolve(report.id)}
                          className="flex items-center gap-1.5 text-indigo-700 hover:text-indigo-900 font-semibold text-xs bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors border border-indigo-200 shadow-xs"
                        >
                          Compare & Resolve <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <button 
                          onClick={() => onResolve(report.id)}
                          className="flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium text-xs bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-md transition-colors"
                        >
                          Compare <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No reports found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
