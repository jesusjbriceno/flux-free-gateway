import React, { useState, useEffect } from 'react';

interface ManagementStatsProps {
  labels: {
    models: string;
    apps: string;
    users: string;
    requests: string;
  };
}

export const ManagementStats = ({ labels }: ManagementStatsProps) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const apiUrl = import.meta.env.PUBLIC_API_URL || '';
        const token = localStorage.getItem('aura_token');
        const response = await fetch(`${apiUrl}/api/v1/admin/stats`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          setStats(await response.json());
        }
      } catch (e) {
        console.error('Failed to fetch stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const statConfig = [
    { label: labels.models, value: stats?.models ?? '0', icon: '🤖', color: 'blue' },
    { label: labels.apps, value: stats?.apps ?? '0', icon: '📱', color: 'indigo' },
    { label: labels.users, value: stats?.users ?? '0', icon: '👥', color: 'purple' },
    { label: labels.requests, value: stats?.requests24h ?? '0', icon: '⚡', color: 'green' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
      {statConfig.map((stat, i) => (
        <div key={i} className="flex items-center gap-6 p-8 glass-card border-[var(--card-border)] group hover:scale-[1.03] transition-all bg-white dark:bg-slate-900 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 rounded-[2rem]">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform ${
            stat.color === 'blue' ? 'bg-blue-500/10 text-blue-600' : 
            stat.color === 'indigo' ? 'bg-indigo-500/10 text-indigo-600' : 
            stat.color === 'purple' ? 'bg-purple-500/10 text-purple-600' : 'bg-green-500/10 text-green-600'
          }`}>
            {loading ? <span className="animate-spin text-sm">⏳</span> : stat.icon}
          </div>
          <div>
            <p className="text-[10px] uppercase font-black tracking-widest text-[var(--foreground-muted)] mb-1 opacity-70">{stat.label}</p>
            <p className="text-3xl font-black text-[var(--foreground)] tracking-tight">
              {loading ? '...' : stat.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
