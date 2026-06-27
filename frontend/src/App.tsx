import React, { useState, useEffect } from 'react';

interface ServiceInfo {
  status: 'connected' | 'failed' | 'disconnected' | 'loading';
  details?: string | null;
}

interface HealthData {
  status: 'healthy' | 'degraded' | 'loading' | 'offline';
  timestamp?: string;
  services?: {
    postgres: ServiceInfo;
    redis: ServiceInfo;
    rabbitmq: ServiceInfo;
  };
}

export default function App() {
  const [data, setData] = useState<HealthData>({
    status: 'loading',
  });
  const [isAuditing, setIsAuditing] = useState(false);
  const [lastAuditTime, setLastAuditTime] = useState<string>('Never');

  const checkHealth = async () => {
    setIsAuditing(true);
    try {
      const response = await fetch('/api/health');
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      const json: HealthData = await response.json();
      setData(json);
      setLastAuditTime(new Date().toLocaleTimeString());
    } catch (error) {
      console.error('Failed to fetch health status:', error);
      setData({
        status: 'offline',
        services: {
          postgres: { status: 'disconnected', details: 'Backend proxy unreachable' },
          redis: { status: 'disconnected', details: 'Backend proxy unreachable' },
          rabbitmq: { status: 'disconnected', details: 'Backend proxy unreachable' },
        }
      });
      setLastAuditTime(new Date().toLocaleTimeString() + ' (Failed)');
    } finally {
      setIsAuditing(false);
    }
  };

  useEffect(() => {
    checkHealth();
    // Poll every 10 seconds
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
      case 'healthy':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      case 'failed':
      case 'degraded':
      case 'offline':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/30';
      case 'loading':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/30';
    }
  };

  const getIndicatorDot = (status: string) => {
    switch (status) {
      case 'connected':
      case 'healthy':
        return 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]';
      case 'failed':
      case 'degraded':
      case 'offline':
        return 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]';
      case 'loading':
        return 'bg-amber-400 animate-pulse';
      default:
        return 'bg-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🐳</span>
            <div>
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Antigravity Control Center
              </h1>
              <p className="text-xs text-slate-400">Multi-Service Docker Compose Orchestration</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-2 ${getStatusColor(data.status)}`}>
              <span className={`w-2.5 h-2.5 rounded-full ${getIndicatorDot(data.status)}`} />
              System: {data.status.toUpperCase()}
            </div>
            <button
              onClick={checkHealth}
              disabled={isAuditing}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-medium rounded-lg text-xs transition-all duration-200 shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 active:scale-95 flex items-center gap-2"
            >
              {isAuditing ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Auditing...
                </>
              ) : (
                'Trigger Audit'
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <div className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Network Mode</div>
            <div className="text-lg font-semibold mt-1 text-sky-400">Custom Bridge Network</div>
            <div className="text-xs text-slate-500 mt-0.5">Isolated container DNS hostname routing</div>
          </div>
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <div className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Last Audit check</div>
            <div className="text-lg font-semibold mt-1 text-indigo-400">{lastAuditTime}</div>
            <div className="text-xs text-slate-500 mt-0.5">Auto-updates dynamically every 10s</div>
          </div>
          <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <div className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Environment</div>
            <div className="text-lg font-semibold mt-1 text-emerald-400">Twelve-Factor Config</div>
            <div className="text-xs text-slate-500 mt-0.5">Loaded via gitignored .env parameters</div>
          </div>
        </div>

        {/* System Services Grid */}
        <h2 className="text-lg font-bold mb-4 tracking-tight text-slate-200">System Services Nodes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Frontend */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between group hover:border-slate-700/60 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl" />
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="px-2 py-0.5 bg-sky-500/10 border border-sky-500/20 text-[10px] text-sky-400 font-semibold uppercase rounded-md">Client UI</span>
                  <h3 className="text-lg font-semibold mt-1 text-slate-100">Frontend service</h3>
                </div>
                <div className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 rounded font-mono">
                  Port 8080:80
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Serves the built React SPA via an optimized Nginx server container. Maps port 8080 to host.
              </p>
            </div>
            <div className="border-t border-slate-800/60 pt-4 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                Active (User Client)
              </span>
              <span className="font-mono text-slate-500">nginx:alpine</span>
            </div>
          </div>

          {/* Card 2: Backend */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between group hover:border-slate-700/60 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 rounded-full blur-2xl" />
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="px-2 py-0.5 bg-violet-500/10 border border-violet-500/20 text-[10px] text-violet-400 font-semibold uppercase rounded-md">Gateway API</span>
                  <h3 className="text-lg font-semibold mt-1 text-slate-100">Backend API service</h3>
                </div>
                <div className="px-2 py-0.5 bg-red-500/10 border border-red-500/20 text-[10px] text-red-400 rounded font-mono">
                  No Host Ports
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Node.js Express microservice routing traffic, managing middleware, and health-checking database components.
              </p>
            </div>
            <div className="border-t border-slate-800/60 pt-4 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${data.status === 'offline' ? getIndicatorDot('failed') : getIndicatorDot('healthy')}`} />
                {data.status === 'offline' ? 'Disconnected' : 'Active (Proxy Ready)'}
              </span>
              <span className="font-mono text-slate-500">node:18-alpine</span>
            </div>
          </div>

          {/* Card 3: Postgres */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between group hover:border-slate-700/60 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl" />
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 font-semibold uppercase rounded-md">SQL Persistence</span>
                  <h3 className="text-lg font-semibold mt-1 text-slate-100">PostgreSQL Database</h3>
                </div>
                <div className="px-2 py-0.5 bg-sky-500/10 border border-sky-500/20 text-[10px] text-sky-400 rounded font-mono">
                  pg_data Volume
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Relational storage persisting application state across container cycles using Docker managed volumes.
              </p>
              {data.services?.postgres.details && (
                <div className="text-[10px] font-mono bg-rose-950/40 text-rose-300 p-2 rounded border border-rose-900/30 overflow-x-auto max-h-20 mb-4">
                  {data.services.postgres.details}
                </div>
              )}
            </div>
            <div className="border-t border-slate-800/60 pt-4 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-2 font-medium">
                <span className={`w-2.5 h-2.5 rounded-full ${data.status === 'loading' ? getIndicatorDot('loading') : getIndicatorDot(data.services?.postgres.status || 'disconnected')}`} />
                {data.status === 'loading' ? 'Checking...' : data.services?.postgres.status === 'connected' ? 'Connected' : 'Failed Connection'}
              </span>
              <span className="font-mono text-slate-500">postgres:15-alpine</span>
            </div>
          </div>

          {/* Card 4: Redis */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between group hover:border-slate-700/60 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-2xl" />
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="px-2 py-0.5 bg-red-500/10 border border-red-500/20 text-[10px] text-red-400 font-semibold uppercase rounded-md">Cache Memory</span>
                  <h3 className="text-lg font-semibold mt-1 text-slate-100">Redis Cache</h3>
                </div>
                <div className="px-2 py-0.5 bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-400 rounded font-mono">
                  Fast In-Memory
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Key-value cache cluster minimizing query overhead, database read metrics, and backend response delay.
              </p>
              {data.services?.redis.details && (
                <div className="text-[10px] font-mono bg-rose-950/40 text-rose-300 p-2 rounded border border-rose-900/30 overflow-x-auto max-h-20 mb-4">
                  {data.services.redis.details}
                </div>
              )}
            </div>
            <div className="border-t border-slate-800/60 pt-4 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-2 font-medium">
                <span className={`w-2.5 h-2.5 rounded-full ${data.status === 'loading' ? getIndicatorDot('loading') : getIndicatorDot(data.services?.redis.status || 'disconnected')}`} />
                {data.status === 'loading' ? 'Checking...' : data.services?.redis.status === 'connected' ? 'Connected' : 'Failed Connection'}
              </span>
              <span className="font-mono text-slate-500">redis:7-alpine</span>
            </div>
          </div>

          {/* Card 5: RabbitMQ */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between group hover:border-slate-700/60 transition-all duration-300">
            <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl" />
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="px-2 py-0.5 bg-orange-500/10 border border-orange-500/20 text-[10px] text-orange-400 font-semibold uppercase rounded-md">Broker Queue</span>
                  <h3 className="text-lg font-semibold mt-1 text-slate-100">RabbitMQ Broker</h3>
                </div>
                <div className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-400 rounded font-mono">
                  AMQP Protocol
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Message broker supporting task routing pipelines, async handlers, and event messaging patterns.
              </p>
              {data.services?.rabbitmq.details && (
                <div className="text-[10px] font-mono bg-rose-950/40 text-rose-300 p-2 rounded border border-rose-900/30 overflow-x-auto max-h-20 mb-4">
                  {data.services.rabbitmq.details}
                </div>
              )}
            </div>
            <div className="border-t border-slate-800/60 pt-4 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-2 font-medium">
                <span className={`w-2.5 h-2.5 rounded-full ${data.status === 'loading' ? getIndicatorDot('loading') : getIndicatorDot(data.services?.rabbitmq.status || 'disconnected')}`} />
                {data.status === 'loading' ? 'Checking...' : data.services?.rabbitmq.status === 'connected' ? 'Connected' : 'Failed Connection'}
              </span>
              <span className="font-mono text-slate-500 text-xs">rabbitmq:3-management-alpine</span>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500 mt-auto">
        <p>Built using Docker, Node.js, Express, React, and Nginx. Managed securely under user-defined networking.</p>
      </footer>
    </div>
  );
}
