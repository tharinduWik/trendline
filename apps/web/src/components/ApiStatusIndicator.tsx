'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import type { HealthCheckResponse } from '@trendline/shared';

export function ApiStatusIndicator() {
  const [status, setStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [healthData, setHealthData] = useState<HealthCheckResponse | null>(null);

  const checkApi = async () => {
    setStatus('checking');
    try {
      // Calls same-origin Next.js rewrite: /api/v1/health -> Express backend /api/v1/health
      const res = await fetch('/api/v1/health');
      if (res.ok) {
        const json = await res.json();
        setHealthData(json.data);
        setStatus('connected');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  useEffect(() => {
    checkApi();
  }, []);

  return (
    <div className="flex items-center gap-3 p-3 px-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm text-sm">
      <div className="flex items-center gap-2">
        {status === 'checking' && <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />}
        {status === 'connected' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        {status === 'error' && <AlertCircle className="w-4 h-4 text-amber-500" />}
        <span className="font-medium text-xs tracking-wide uppercase text-zinc-500 dark:text-zinc-400">
          Backend API:
        </span>
      </div>

      <div className="flex items-center gap-2 text-xs">
        {status === 'checking' && (
          <span className="text-zinc-400">Probing same-origin proxy...</span>
        )}
        {status === 'connected' && (
          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
            Connected ({healthData?.environment || 'ready'}, uptime {healthData?.uptimeSeconds}s)
          </span>
        )}
        {status === 'error' && (
          <span className="text-amber-700 dark:text-amber-400">Offline / Standby (Port 4000)</span>
        )}
      </div>

      <button
        onClick={checkApi}
        title="Refresh connectivity check"
        className="ml-auto text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
      >
        <RefreshCw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
