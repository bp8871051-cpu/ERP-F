import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, UserPlus, Clock, ArrowRightLeft, PhoneCall, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import DashboardCalendar from '../../components/DashboardCalendar';

const TelecallerDashboard = () => {
  const [stats, setStats] = useState({
    assigned: 0,
    newLeads: 0,
    followup: 0,
    reassign: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/leads');
      const leads = Array.isArray(res.data?.data) ? res.data.data : (Array.isArray(res.data) ? res.data : []);
      setStats({
        assigned: leads.length,
        newLeads: leads.filter((l) => l.status === 'new').length,
        followup: leads.filter((l) => l.next_follow_up_date || l.status === 'follow_up').length,
        reassign: leads.filter((l) => l.status === 'reassign_requested').length,
      });
    } catch {
      setStats({ assigned: 0, newLeads: 0, followup: 0, reassign: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const cards = [
    { label: 'Assigned Leads', value: stats.assigned, icon: UserCheck, color: 'text-teal-600 bg-teal-50', to: '/app/crm/leads?filter=assigned' },
    { label: 'New Leads', value: stats.newLeads, icon: UserPlus, color: 'text-blue-600 bg-blue-50', to: '/app/crm/leads?filter=new' },
    { label: 'Followup Leads', value: stats.followup, icon: Clock, color: 'text-amber-600 bg-amber-50', to: '/app/crm/leads?filter=followup' },
    { label: 'Reassign Leads', value: stats.reassign, icon: ArrowRightLeft, color: 'text-purple-600 bg-purple-50', to: '/app/crm/leads?filter=reassign' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Telecaller Dashboard</h1>
            <p className="text-xs text-slate-500">Assigned leads, new inquiries, follow-ups, and daily calling overview.</p>
          </div>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-teal-300 transition-all flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{c.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{loading ? '...' : c.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </div>

      <DashboardCalendar />
    </div>
  );
};

export default TelecallerDashboard;
