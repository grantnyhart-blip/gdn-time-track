import { useState, useEffect } from 'react';
import { supabase, type TimeEntry, type Employee } from '../lib/supabase';
import { Clock, Search, Calendar, Download, Trash2 } from 'lucide-react';

type TimeEntryWithEmployee = TimeEntry & {
  employees: Employee;
};

export function TimeEntriesList() {
  const [entries, setEntries] = useState<TimeEntryWithEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('today');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  useEffect(() => {
    loadEntries();
  }, [dateFilter, customStartDate, customEndDate]);

  async function loadEntries() {
    setLoading(true);
    try {
      let query = supabase
        .from('time_entries')
        .select('*, employees(*)')
        .order('clock_in', { ascending: false });

      const now = new Date();
      const today = now.toISOString().split('T')[0];

      if (dateFilter === 'today') {
        query = query.gte('clock_in', today);
      } else if (dateFilter === 'week') {
        const weekAgo = new Date(now.setDate(now.getDate() - 7)).toISOString().split('T')[0];
        query = query.gte('clock_in', weekAgo);
      } else if (dateFilter === 'month') {
        const monthAgo = new Date(now.setMonth(now.getMonth() - 1)).toISOString().split('T')[0];
        query = query.gte('clock_in', monthAgo);
      } else if (dateFilter === 'custom' && customStartDate) {
        query = query.gte('clock_in', customStartDate);
        if (customEndDate) {
          query = query.lte('clock_in', customEndDate + 'T23:59:59');
        }
      }

      const { data, error } = await query;

      if (error) throw error;
      setEntries(data || []);
    } catch (error) {
      console.error('Error loading entries:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredEntries = entries.filter((entry) =>
    entry.employees?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  function formatDuration(minutes: number | null) {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  }

  function formatDateTime(dateString: string) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  async function handleClockOut(entryId: string) {
    try {
      const { error } = await supabase
        .from('time_entries')
        .update({ clock_out: new Date().toISOString() })
        .eq('id', entryId);

      if (error) throw error;
      loadEntries();
    } catch (error) {
      console.error('Error clocking out:', error);
    }
  }

  async function handleDelete(entryId: string) {
    if (!confirm('Are you sure you want to delete this time entry?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('time_entries')
        .delete()
        .eq('id', entryId);

      if (error) throw error;
      loadEntries();
    } catch (error) {
      console.error('Error deleting entry:', error);
      alert('Failed to delete time entry');
    }
  }

  function exportToCSV() {
    const headers = ['Employee', 'Clock In', 'Clock Out', 'Duration', 'Notes'];
    const rows = filteredEntries.map((entry) => [
      entry.employees?.name || 'Unknown',
      formatDateTime(entry.clock_in),
      entry.clock_out ? formatDateTime(entry.clock_out) : 'Active',
      formatDuration(entry.duration_minutes),
      entry.notes || '',
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `time-entries-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-slate-900">Time Entries</h2>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by employee name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="all">All Time</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        {dateFilter === 'custom' && (
          <div className="flex gap-4 mb-6">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-slate-600">Loading entries...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600">No time entries found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Employee</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Clock In</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Clock Out</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Duration</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{entry.employees?.name || 'Unknown'}</div>
                      <div className="text-sm text-slate-500">{entry.employees?.email}</div>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-700">{formatDateTime(entry.clock_in)}</td>
                    <td className="py-3 px-4 text-sm text-slate-700">
                      {entry.clock_out ? formatDateTime(entry.clock_out) : '-'}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-700">{formatDuration(entry.duration_minutes)}</td>
                    <td className="py-3 px-4">
                      {entry.clock_out ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {!entry.clock_out && (
                          <button
                            onClick={() => handleClockOut(entry.id)}
                            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                          >
                            Clock Out
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(entry.id)}
                          className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors"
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
    </div>
  );
}
