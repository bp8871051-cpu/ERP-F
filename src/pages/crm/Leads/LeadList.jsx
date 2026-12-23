import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Target,
  Plus,
  Search,
  Download,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  Phone,
  Mail,
  Building2,
  UserCheck,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Flame,
  Snowflake,
  Sparkles,
  Lock,
  Shield,
  Check,
  AlertCircle,
  CheckCircle2,
  X,
  CopyCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import crmService from '../../../services/crmService';
import api from '../../../services/api';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import LoadingSkeleton from '../../../components/ui/LoadingSkeleton';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import LeadModal from './LeadModal';
import LeadConvertModal from './LeadConvertModal';

export const LeadList = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filterParam = searchParams.get('filter');
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'Super Admin' || user?.is_super_admin === true;
  const isSalesManager = user?.is_sales_manager || 
    (user?.role?.toLowerCase().includes('manager') && (user?.role?.toLowerCase().includes('sale') || user?.department_name?.toLowerCase().includes('sale')));
  const canImportExport = isSuperAdmin || isSalesManager || user?.can_import_export === true;
  const isManager = user?.is_manager || user?.role?.toLowerCase().includes('manager') || isSuperAdmin;
  const canManageAssignment = isManager || isSuperAdmin;

  const [leads, setLeads] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Assignment states for Managers and Super Admin
  const [assignees, setAssignees] = useState([]);
  const [rowAssignees, setRowAssignees] = useState({});
  const [assigningId, setAssigningId] = useState(null);
  const [assignmentNotice, setAssignmentNotice] = useState(null);
  const [editingAssigneeId, setEditingAssigneeId] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [leadSourceId, setLeadSourceId] = useState('');
  const [leadSources, setLeadSources] = useState([]);
  const [page, setPage] = useState(1);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [convertingLead, setConvertingLead] = useState(null);

  useEffect(() => {
    loadLeadSources();
  }, []);

  useEffect(() => {
    if (canManageAssignment) {
      loadAssignees();
    }
  }, [canManageAssignment]);

  const loadAssignees = async () => {
    try {
      const res = await crmService.getAssignees();
      setAssignees(res.data || []);
    } catch (err) {
      console.error('Failed to load assignees:', err);
    }
  };

  const handleExecuteAssign = async (leadId, targetAssigneeId) => {
    try {
      setAssigningId(leadId);
      await crmService.assignLead(leadId, targetAssigneeId);

      // Update lead assignment in local state immediately
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id === leadId) {
            const assignedUser = assignees.find((a) => a.id === targetAssigneeId) || null;
            return {
              ...l,
              assigned_to: targetAssigneeId,
              assigned_user: assignedUser,
              owner: assignedUser || l.owner,
            };
          }
          return l;
        })
      );

      const targetLead = leads.find((l) => l.id === leadId);
      const assigneeName = assignees.find((a) => a.id === targetAssigneeId)?.name || 'Unassigned';
      setAssignmentNotice(`Lead "${targetLead?.name || leadId}" successfully assigned to ${assigneeName}`);
      setTimeout(() => setAssignmentNotice(null), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reassign lead.');
    } finally {
      setAssigningId(null);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [search, status, leadSourceId, page, filterParam]);

  const loadLeadSources = async () => {
    try {
      const res = await crmService.getLeadSources();
      setLeadSources(res.data || []);
    } catch (err) {
      console.error('Failed to load lead sources:', err);
    }
  };

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await crmService.getLeads({
        search: search || undefined,
        status: status || undefined,
        lead_source_id: leadSourceId || undefined,
        page,
        per_page: 15,
      });
      const payload = res;
      let list = Array.isArray(payload.data) ? payload.data : (Array.isArray(payload) ? payload : []);
      if (filterParam === 'assigned') {
        list = list.filter((l) => Number(l.assigned_to) === Number(user?.id));
      } else if (filterParam === 'new') {
        list = list.filter((l) => !l.assigned_to);
      } else if (filterParam === 'followup') {
        list = list.filter((l) => l.next_follow_up_date || l.status === 'follow_up');
      } else if (filterParam === 'reassign') {
        list = list.filter((l) => l.status === 'reassign_requested');
      }
      setLeads(list);
      setMeta({
        current_page: payload.meta?.current_page || payload.current_page || 1,
        last_page: payload.meta?.last_page || payload.last_page || 1,
        total: payload.meta?.total || payload.total || 0,
      });
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this lead? (If you are not Super Admin, this request will be sent to Super Admin for approval)')) {
      try {
        const res = await crmService.deleteLead(id);
        if (res?.requires_approval || res?.status === 'pending_approval' || res?.status === 'pending') {
          alert(res.message || 'Lead deletion request has been submitted to Super Admin for approval.');
        } else {
          alert(res?.message || 'Lead deleted successfully.');
        }
        fetchLeads();
      } catch (err) {
        alert(err.response?.data?.message || 'Error deleting lead.');
      }
    }
  };

  const handleScoreLead = async (id) => {
    try {
      const res = await crmService.scoreLead(id);
      alert(`Lead scored! Authoritative Score: ${res.score} (${res.category})`);
      fetchLeads();
    } catch (err) {
      alert('Error calculating score.');
    }
  };

  const handleExportCSV = async () => {
    try {
      const blob = await crmService.exportLeads({ search, status });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `crm_leads_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert(err.response?.data?.message || 'Error downloading CSV export. Only Super Admin and Sales Manager are authorized.');
    }
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        alert('CSV file appears to be empty or has no data rows.');
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, '').toLowerCase().replace(/[\s-]/g, '_'));
      const rows = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map((v) => v.trim().replace(/^["']|["']$/g, ''));
        if (values.length === 0 || !values[0]) continue;
        const row = {};
        headers.forEach((h, idx) => {
          row[h] = values[idx] || '';
        });
        if (row.name || row.lead_name || row.contact_name) {
          rows.push({
            name: row.name || row.lead_name || row.contact_name,
            company_name: row.company_name || row.company || '',
            email: row.email || '',
            phone: row.phone || row.mobile || '',
            address: row.address || '',
            city: row.city || '',
            state: row.state || '',
            pincode: row.pincode || '',
            lead_source_name: row.source || row.lead_source || 'Website',
            status: row.status || 'new',
            notes: row.notes || '',
          });
        }
      }

      if (rows.length === 0) {
        alert('No valid lead rows found in CSV. Please ensure a header row with "name", "email", "phone" etc.');
        return;
      }

      await crmService.importLeads(rows);
      alert(`Successfully imported ${rows.length} leads!`);
      fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to import CSV file. Only Super Admin and Sales Manager are authorized.');
    } finally {
      e.target.value = '';
    }
  };

  const getScoreBadge = (score) => {
    const s = Number(score || 0);
    if (s >= 81) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
          <Flame className="w-3 h-3 text-rose-600" />
          {s} • Very Hot
        </span>
      );
    }
    if (s >= 61) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
          <Flame className="w-3 h-3 text-amber-600" />
          {s} • Hot
        </span>
      );
    }
    if (s >= 31) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
          <Sparkles className="w-3 h-3 text-blue-600" />
          {s} • Warm
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
        <Snowflake className="w-3 h-3 text-slate-400" />
        {s} • Cold
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Target className="w-5 h-5 sm:w-6 sm:h-6 text-teal-600 shrink-0" />
            <span>CRM Lead Management</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Authoritative lead scoring (0-100), automated qualification rules, and one-click customer conversion.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={CopyCheck}
            onClick={() => navigate('/app/crm/duplicate-leads')}
            className="text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200"
          >
            Duplicate Requests
          </Button>

          {/* Import / Export: ONLY for Super Admin and Sales Manager */}
          {canImportExport && (
            <>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors shadow-2xs">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Import CSV</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleImportCSV}
                />
              </label>

              <Button variant="secondary" size="sm" icon={Download} onClick={handleExportCSV}>
                Export CSV
              </Button>
            </>
          )}

          <Button
            variant="teal"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingLead(null);
              setModalOpen(true);
            }}
          >
            Register Lead
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card className="p-4 !overflow-visible relative z-30">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative w-full lg:max-w-xs xl:max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by lead name, company, email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 sm:flex-none sm:w-40 relative z-40">
              <SearchableSelect
                options={[
                  { value: '', label: 'All Statuses' },
                  { value: 'new', label: 'New' },
                  { value: 'contacted', label: 'Contacted' },
                  { value: 'qualified', label: 'Qualified' },
                  { value: 'unqualified', label: 'Unqualified' },
                  { value: 'converted', label: 'Converted' },
                  { value: 'lost', label: 'Lost' }
                ]}
                value={status}
                onChange={(val) => {
                  setStatus(val);
                  setPage(1);
                }}
                placeholder="All Statuses"
                searchable={false}
              />
            </div>

            <div className="flex-1 sm:flex-none sm:w-44 relative z-40">
              <SearchableSelect
                options={[
                  { value: '', label: 'All Sources' },
                  ...leadSources.map((s) => ({ value: String(s.id), label: s.name }))
                ]}
                value={String(leadSourceId)}
                onChange={(val) => {
                  setLeadSourceId(val);
                  setPage(1);
                }}
                placeholder="All Sources"
                searchable={false}
              />
            </div>

            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchLeads} className="shrink-0">
              Refresh
            </Button>
          </div>
        </div>
      </Card>

      {/* Assignment Success Notice */}
      {assignmentNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{assignmentNotice}</span>
          </div>
          <button onClick={() => setAssignmentNotice(null)} className="text-emerald-600 hover:text-emerald-800 text-xs cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Leads Table */}
      <Card className="overflow-hidden relative z-10" noPadding>
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton type="table" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto min-h-[460px] pb-24">
              <table className="w-full min-w-[1100px] text-left text-xs text-slate-600 border-collapse [&_th]:border [&_td]:border [&_th]:border-slate-200 [&_td]:border-slate-200">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4 min-w-[130px] whitespace-nowrap">Lead Name</th>
                    <th className="py-3 px-4 min-w-[110px] whitespace-nowrap">Company</th>
                    <th className="py-3 px-4 min-w-[170px] whitespace-nowrap">Contact Info</th>
                    <th className="py-3 px-4 min-w-[90px] whitespace-nowrap">Source</th>
                    <th className="py-3 px-4 min-w-[80px] whitespace-nowrap">Score</th>
                    <th className="py-3 px-4 min-w-[85px] whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 min-w-[270px] whitespace-nowrap">{filterParam === 'new' ? 'Created By' : 'Assigned To'}</th>
                    <th className="py-3 px-4 min-w-[95px] whitespace-nowrap">Created Date</th>
                    <th className="py-3 px-4 text-right min-w-[130px] whitespace-nowrap sticky right-0 bg-slate-50 z-20 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-normal">
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="py-12 text-center text-slate-400">
                        No CRM leads found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    leads.map((l) => {
                      const hasFollowUp = Boolean(l.next_follow_up_date || l.status === 'follow_up');
                      const followUpDateStr = l.next_follow_up_date
                        ? new Date(l.next_follow_up_date).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: '2-digit',
                            year: '2-digit',
                          })
                        : null;
                      return (
                      <tr
                        key={l.id}
                        className={`transition-colors group ${
                          hasFollowUp
                            ? 'bg-amber-50/70 hover:bg-amber-100/70 border-l-4 border-l-amber-500'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          <button
                            onClick={() => navigate(`/app/crm/leads/${l.id}`)}
                            className="hover:text-teal-600 text-left font-bold cursor-pointer"
                          >
                            {l.name}
                          </button>
                          {hasFollowUp && (
                            <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              {followUpDateStr ? `Follow-up: ${followUpDateStr}` : 'Follow-up Due'}
                            </span>
                          )}
                          {l.job_title && (
                            <span className="block text-[10px] text-slate-400 font-normal">
                              {l.job_title}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {l.company_name || 'Individual Prospect'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col text-[11px] text-slate-600 gap-0.5">
                            {l.email && (
                              <span className="flex items-center gap-1.5 truncate max-w-[170px]">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className={l.has_contact_access === false ? 'font-mono text-slate-400' : ''}>
                                  {l.email}
                                </span>
                                {l.has_contact_access === false && (
                                  <Lock className="w-2.5 h-2.5 text-amber-500 shrink-0" title="Contact details protected - Assigned employee only" />
                                )}
                              </span>
                            )}
                            {l.phone && (
                              <span className="flex items-center gap-1.5 text-slate-500">
                                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className={l.has_contact_access === false ? 'font-mono text-slate-400' : ''}>
                                  {l.phone}
                                </span>
                              </span>
                            )}
                            {l.has_contact_access === false && (
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  try {
                                    await api.post(`/crm/leads/${l.id}/claim`);
                                    fetchLeads();
                                  } catch (err) {
                                    alert(err.response?.data?.message || 'Unable to claim lead.');
                                  }
                                }}
                                title="Click to claim this lead and reveal contact details"
                                className="inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded font-semibold cursor-pointer transition-colors"
                              >
                                <Lock className="w-2.5 h-2.5" /> Claim &amp; Reveal
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge variant="neutral" size="sm">
                            {l.lead_source?.name || 'Website'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{getScoreBadge(l.score)}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge
                            variant={
                              l.status === 'qualified'
                                ? 'teal'
                                : l.status === 'converted'
                                ? 'success'
                                : l.status === 'lost'
                                ? 'danger'
                                : 'neutral'
                            }
                            size="sm"
                          >
                            {l.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {l.assigned_to ? (
                            <div className="flex flex-col gap-1.5 py-0.5">
                              {/* Prominent Assigned Status Badge */}
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/90 text-emerald-900 shadow-2xs w-fit">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                                <span className="font-bold text-xs text-slate-900 whitespace-nowrap">
                                  {l.assigned_user?.name || l.owner?.name || 'Assigned Staff'}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-100 text-emerald-800 whitespace-nowrap">
                                  {typeof l.assigned_user?.department === 'string'
                                    ? l.assigned_user.department
                                    : (l.assigned_user?.department?.name || l.assigned_user?.department_name || l.assigned_user?.role || 'Sales')}
                                </span>
                                {l.assigned_to === user?.id && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-teal-600 text-white shrink-0">
                                    You
                                  </span>
                                )}
                              </div>

                                {/* Manager & Super Admin Reassign Action */}
                              {canManageAssignment && (
                                <div className="flex flex-col gap-1">
                                  {editingAssigneeId === l.id ? (
                                    <div className="flex items-center gap-1.5 mt-1 bg-white p-1.5 rounded-xl border border-teal-300 shadow-lg animate-fadeIn">
                                      <div className="w-48 shrink-0">
                                        <SearchableSelect
                                          options={[
                                            { value: '', label: '-- Unassign Lead --' },
                                            ...assignees.map((a) => ({
                                              value: String(a.id),
                                              label: `${a.name} (${typeof a.department === 'string' ? a.department : (a.department?.name || a.role)})`
                                            }))
                                          ]}
                                          value={rowAssignees[l.id] !== undefined ? String(rowAssignees[l.id]) : String(l.assigned_to || '')}
                                          onChange={(val) => setRowAssignees(prev => ({ ...prev, [l.id]: val }))}
                                          placeholder="Select new assignee..."
                                          disabled={assigningId === l.id}
                                          menuClassName="w-64 shadow-2xl"
                                        />
                                      </div>
                                      <button
                                        type="button"
                                        disabled={assigningId === l.id}
                                        onClick={async () => {
                                          const val = rowAssignees[l.id] !== undefined ? rowAssignees[l.id] : (l.assigned_to ? String(l.assigned_to) : '');
                                          await handleExecuteAssign(l.id, val ? Number(val) : null);
                                          setEditingAssigneeId(null);
                                        }}
                                        className="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer shadow-2xs"
                                      >
                                        {assigningId === l.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Save'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingAssigneeId(null)}
                                        className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                                        title="Cancel"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setEditingAssigneeId(l.id)}
                                      className="text-[10px] text-teal-600 hover:text-teal-800 hover:underline font-semibold flex items-center gap-1 w-fit cursor-pointer"
                                    >
                                      <UserCheck className="w-3 h-3" />
                                      <span>Change Assignee</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1.5 py-0.5">
                              {/* Distinct Unassigned Status Badge */}
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-900 shadow-2xs w-fit">
                                <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span className="font-bold text-xs text-amber-900 whitespace-nowrap">
                                  {filterParam === 'new' ? (l.owner?.name || 'System') : 'Not Assigned'}
                                </span>
                              </div>

                              {/* Manager & Super Admin Quick Assign Button */}
                              {canManageAssignment && (
                                <div className="flex flex-col gap-1">
                                  {editingAssigneeId === l.id ? (
                                    <div className="flex items-center gap-1.5 mt-1 bg-white p-1.5 rounded-xl border border-teal-300 shadow-lg animate-fadeIn">
                                      <div className="w-48 shrink-0">
                                        <SearchableSelect
                                          options={[
                                            { value: '', label: '-- Select Employee --' },
                                            ...assignees.map((a) => ({
                                              value: String(a.id),
                                              label: `${a.name} (${typeof a.department === 'string' ? a.department : (a.department?.name || a.role)})`
                                            }))
                                          ]}
                                          value={rowAssignees[l.id] !== undefined ? String(rowAssignees[l.id]) : ''}
                                          onChange={(val) => setRowAssignees(prev => ({ ...prev, [l.id]: val }))}
                                          placeholder="Select employee..."
                                          disabled={assigningId === l.id}
                                          menuClassName="w-64 shadow-2xl"
                                        />
                                      </div>
                                      <button
                                        type="button"
                                        disabled={assigningId === l.id}
                                        onClick={async () => {
                                          const val = rowAssignees[l.id] !== undefined ? rowAssignees[l.id] : '';
                                          if (val) {
                                            await handleExecuteAssign(l.id, Number(val));
                                            setEditingAssigneeId(null);
                                          }
                                        }}
                                        className="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer shadow-2xs"
                                      >
                                        {assigningId === l.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Assign'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingAssigneeId(null)}
                                        className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                                        title="Cancel"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setEditingAssigneeId(l.id)}
                                      className="text-[10px] px-2 py-0.5 bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold rounded-md border border-teal-200/80 flex items-center gap-1 w-fit cursor-pointer transition-colors shadow-2xs"
                                    >
                                      <UserCheck className="w-3 h-3" />
                                      <span>+ Assign Lead</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                          {new Date(l.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50 transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                          <div className="flex items-center justify-end gap-1.5 shrink-0">
                            {l.status !== 'converted' && (
                              <button
                                onClick={() => {
                                  setConvertingLead(l);
                                  setConvertModalOpen(true);
                                }}
                                title="Convert to Customer & Deal"
                                className="px-2 py-1 bg-teal-50 text-teal-700 hover:bg-teal-100 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <UserCheck className="w-3 h-3" /> Convert
                              </button>
                            )}

                            <button
                              onClick={() => navigate(`/app/crm/leads/${l.id}`)}
                              title="View Lead Details"
                              className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-md cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setEditingLead(l);
                                setModalOpen(true);
                              }}
                              title="Edit Lead"
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(l.id)}
                              title="Delete Lead"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div>
                Showing <strong>{leads.length}</strong> of <strong>{meta.total}</strong> leads
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  icon={ChevronLeft}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="px-2 font-medium">
                  Page {meta.current_page} of {meta.last_page}
                </span>
                <Button
                  variant="secondary"
                  size="xs"
                  icon={ChevronRight}
                  disabled={page >= meta.last_page}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Lead Create / Edit Modal */}
      <LeadModal
        isOpen={modalOpen}
        lead={editingLead}
        onClose={() => {
          setModalOpen(false);
          setEditingLead(null);
        }}
        onSuccess={fetchLeads}
      />

      {/* Lead Convert Modal */}
      <LeadConvertModal
        isOpen={convertModalOpen}
        lead={convertingLead}
        onClose={() => {
          setConvertModalOpen(false);
          setConvertingLead(null);
        }}
        onSuccess={fetchLeads}
      />
    </div>
  );
};

export default LeadList;
