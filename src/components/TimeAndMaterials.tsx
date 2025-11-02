import { useState, useEffect } from 'react';
import { supabase, type Project, type TimeEntry, type Material, type Employee, type JobRate } from '../lib/supabase';
import { DollarSign, MapPin, Trash2 } from 'lucide-react';
import { BillingModal } from './BillingModal';
import { EmployeeLocationsMap } from './EmployeeLocationsMap';

type TimeEntryWithDetails = TimeEntry & {
  employees: Employee;
  projects: Project | null;
};

type MaterialWithDetails = Material & {
  employees: Employee;
  projects: Project;
};

export function TimeAndMaterials() {
  const [activeTab, setActiveTab] = useState<'time' | 'materials' | 'locations'>('time');
  const [timeEntries, setTimeEntries] = useState<TimeEntryWithDetails[]>([]);
  const [materials, setMaterials] = useState<MaterialWithDetails[]>([]);
  const [jobRates, setJobRates] = useState<JobRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBilling, setShowBilling] = useState(false);
  const [filterBilled, setFilterBilled] = useState<string>('all');

  useEffect(() => {
    loadData();
    loadJobRates();

    const channel = supabase
      .channel('job_rates_changes_tm')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'job_rates' }, () => {
        loadJobRates();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadJobRates() {
    const { data } = await supabase
      .from('job_rates')
      .select('*');

    if (data) {
      setJobRates(data);
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      const [timeRes, materialRes] = await Promise.all([
        supabase
          .from('time_entries')
          .select('*, employees(*), projects(*)')
          .order('clock_in', { ascending: false })
          .not('clock_out', 'is', null)
          .eq('is_tm_job', true),
        supabase
          .from('materials')
          .select('*, employees(*), projects(*)')
          .order('date_used', { ascending: false })
          .eq('is_tm_job', true),
      ]);

      if (timeRes.error) throw timeRes.error;
      if (materialRes.error) throw materialRes.error;

      setTimeEntries(timeRes.data || []);
      setMaterials(materialRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  function formatCurrency(amount: number | null) {
    if (amount === null) return '$0.00';
    return `$${amount.toFixed(2)}`;
  }

  function formatDuration(minutes: number | null) {
    if (!minutes) return '0h 0m';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  }

  function getCurrentRate(jobType: string | null): number {
    if (!jobType) return 0;
    const rate = jobRates.find(r => r.job_type === jobType);
    return rate?.hourly_rate || 0;
  }

  function calculateLaborCost(entry: TimeEntryWithDetails): number {
    const durationHours = (entry.duration_minutes || 0) / 60;
    const currentRate = getCurrentRate(entry.job_type);
    return durationHours * currentRate;
  }

  function formatDateTime(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  const filteredTimeEntries = timeEntries.filter(entry => {
    const matchesBilled = filterBilled === 'all' ||
      (filterBilled === 'billed' && entry.is_billed) ||
      (filterBilled === 'unbilled' && !entry.is_billed);
    return matchesBilled;
  });

  const filteredMaterials = materials.filter(material => {
    const matchesBilled = filterBilled === 'all' ||
      (filterBilled === 'billed' && material.is_billed) ||
      (filterBilled === 'unbilled' && !material.is_billed);
    return matchesBilled;
  });

  async function toggleBilledStatus(type: 'time' | 'material', id: string, currentStatus: boolean) {
    try {
      const table = type === 'time' ? 'time_entries' : 'materials';
      const { error } = await supabase
        .from(table)
        .update({
          is_billed: !currentStatus,
          billed_at: !currentStatus ? new Date().toISOString() : null
        })
        .eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error updating billed status:', error);
    }
  }

  async function handleDelete(type: 'time' | 'material', id: string) {
    if (!confirm(`Are you sure you want to delete this ${type} entry?`)) {
      return;
    }

    try {
      const table = type === 'time' ? 'time_entries' : 'materials';
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error(`Error deleting ${type} entry:`, error);
      alert(`Failed to delete ${type} entry`);
    }
  }

  return (
    <div className="space-y-8">
      <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-semibold text-white">Time & Materials Tracking</h2>
            <p className="text-sm text-gray-400 mt-1">View and manage time entries and materials from employee app</p>
          </div>
          <button
            onClick={() => setShowBilling(true)}
            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg"
          >
            <DollarSign className="w-5 h-5" />
            Export to QuickBooks
          </button>
        </div>

        <div className="flex gap-4 mb-8">
          <select
            value={filterBilled}
            onChange={(e) => setFilterBilled(e.target.value)}
            className="px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
          >
            <option value="all">All Status</option>
            <option value="unbilled">Unbilled Only</option>
            <option value="billed">Billed Only</option>
          </select>
        </div>

        <div className="flex gap-8 border-b border-neutral-700 mb-8">
          <button
            onClick={() => setActiveTab('time')}
            className={`py-4 px-4 font-medium text-base transition-colors ${
              activeTab === 'time'
                ? 'border-b-2 border-red-600 text-red-500'
                : 'text-gray-300 hover:text-gray-100'
            }`}
          >
            Time Entries
          </button>
          <button
            onClick={() => setActiveTab('materials')}
            className={`py-4 px-4 font-medium text-base transition-colors ${
              activeTab === 'materials'
                ? 'border-b-2 border-red-600 text-red-500'
                : 'text-gray-300 hover:text-gray-100'
            }`}
          >
            Materials
          </button>
          <button
            onClick={() => setActiveTab('locations')}
            className={`py-4 px-4 font-medium text-base transition-colors flex items-center gap-2 ${
              activeTab === 'locations'
                ? 'border-b-2 border-red-600 text-red-500'
                : 'text-gray-300 hover:text-gray-100'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Locations
          </button>
        </div>

        {activeTab === 'locations' ? (
          <EmployeeLocationsMap />
        ) : loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-400">Loading data...</p>
          </div>
        ) : activeTab === 'time' ? (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-neutral-800 z-10">
                <tr className="border-b border-neutral-700">
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Employee</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Job Type</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Job</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Date</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Duration</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Rate</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Cost</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Status</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTimeEntries.map((entry) => (
                  <tr key={entry.id} className="border-b border-neutral-700 hover:bg-neutral-700/50 transition-colors">
                    <td className="py-4 px-4 text-sm text-gray-200">{entry.employees.name}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">
                      <span className="capitalize">{entry.job_type || 'N/A'}</span>
                    </td>
                    <td className="py-4 px-4 text-sm text-gray-200">{entry.projects?.name || 'N/A'}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{formatDate(entry.clock_in)}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{formatDuration(entry.duration_minutes)}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{formatCurrency(getCurrentRate(entry.job_type))}/hr</td>
                    <td className="py-4 px-4 text-sm font-semibold text-red-500">{formatCurrency(calculateLaborCost(entry))}</td>
                    <td className="py-4 px-4">
                      {entry.is_billed ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-600/20 text-red-400">
                          Billed
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-neutral-700 text-gray-300">
                          Unbilled
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleBilledStatus('time', entry.id, entry.is_billed)}
                          className="text-sm text-gray-300 hover:text-red-500 font-medium"
                        >
                          {entry.is_billed ? 'Mark Unbilled' : 'Mark Billed'}
                        </button>
                        <button
                          onClick={() => handleDelete('time', entry.id)}
                          className="p-1 text-red-600 hover:text-red-800 hover:bg-red-900/20 rounded transition-colors"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-neutral-800 z-10">
                <tr className="border-b border-neutral-700">
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Description</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Job</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Date</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Qty</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Unit Cost</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Total</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Added By</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Status</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMaterials.map((material) => (
                  <tr key={material.id} className="border-b border-neutral-700 hover:bg-neutral-700/50 transition-colors">
                    <td className="py-4 px-4 text-sm text-gray-200">{material.description}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{material.projects?.name || 'N/A'}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{formatDate(material.date_used)}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{material.quantity}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{formatCurrency(material.unit_cost)}</td>
                    <td className="py-4 px-4 text-sm font-semibold text-red-500">{formatCurrency(material.total_cost)}</td>
                    <td className="py-4 px-4 text-sm text-gray-200">{material.employees.name}</td>
                    <td className="py-4 px-4">
                      {material.is_billed ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-600/20 text-red-400">
                          Billed
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-neutral-700 text-gray-300">
                          Unbilled
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleBilledStatus('material', material.id, material.is_billed)}
                          className="text-sm text-gray-300 hover:text-red-500 font-medium"
                        >
                          {material.is_billed ? 'Mark Unbilled' : 'Mark Billed'}
                        </button>
                        <button
                          onClick={() => handleDelete('material', material.id)}
                          className="p-1 text-red-600 hover:text-red-800 hover:bg-red-900/20 rounded transition-colors"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showBilling && (
        <BillingModal
          onClose={() => setShowBilling(false)}
          onSuccess={() => {
            setShowBilling(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}
