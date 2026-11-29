import React from 'react';
import { EmergencyNotification } from '../types';
import { AlertTriangle, CheckCircle2, X, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EmergencyNotificationsProps {
  notifications: EmergencyNotification[];
  onDismiss: (id: string) => void;
  onInspectReport?: (reportId: string) => void;
}

export function EmergencyNotifications({
  notifications,
  onDismiss,
  onInspectReport,
}: EmergencyNotificationsProps) {
  return (
    <div
      aria-live="assertive"
      className="fixed top-4 right-4 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {notifications.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="alert"
            className={`pointer-events-auto rounded-xl border p-4 shadow-lg backdrop-blur-sm ${
              item.isEmergency
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-white text-slate-900 border-slate-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  item.isEmergency
                    ? 'bg-red-700/80 text-white'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {item.isEmergency ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold leading-snug">{item.title}</p>
                  <button
                    onClick={() => onDismiss(item.id)}
                    aria-label="Close notification"
                    className={`p-1 rounded-md transition-colors shrink-0 ${
                      item.isEmergency
                        ? 'text-red-100 hover:bg-red-700 hover:text-white'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    item.isEmergency ? 'text-red-50' : 'text-slate-600'
                  }`}
                >
                  {item.message}
                </p>

                <div
                  className={`mt-2.5 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                    item.isEmergency ? 'text-red-100' : 'text-slate-500'
                  }`}
                >
                  <span className="truncate">{item.sourceLabel}</span>
                  <span className="shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                {item.reportId && onInspectReport && (
                  <div className="mt-3 pt-2.5 border-t border-white/20 flex justify-end">
                    <button
                      onClick={() => {
                        onInspectReport(item.reportId!);
                        onDismiss(item.id);
                      }}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                        item.isEmergency
                          ? 'bg-white text-red-700 hover:bg-red-50'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      Inspect Record
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
