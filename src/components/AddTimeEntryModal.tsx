import { useState, useEffect } from 'react';
import { supabase, type Employee, type Project } from '../lib/supabase';
import { X } from 'lucide-react';

type AddTimeEntryModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export function AddTimeEntryModal({ onClose, onSuccess }: AddTimeEntryModalProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [employeeId, setEmployeeId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [clockIn, setClockIn] = useState('');
  const [clockOut, setClockOut] = useState('');
  const [hourlyRate, setHourlyRate] = useState('0');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [empRes, projRes] = await Promise.all([
        supabase.from('employees').select('*').eq('is_active', true).order('name'),
        supabase.from('projects').select('*').eq('status', 'active').order('name'),
      ]);

      if (empRes.error) throw empRes.error;
      if (projRes.error) throw projRes.error;

      setEmployees(empRes.data || []);
      setProjects(projRes.data || []);
    } catch (err) {
      console.error('Error loading data:', err);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!employeeId || !clockIn || !clockOut) {
      setError('Please fill in all required fields');
      return;
    }

    const clockInDate = new Date(clockIn);
    const clockOutDate = new Date(clockOut);

    if (clockOutDate <= clockInDate) {
      setError('Clock out time must be after clock in time');
      return;
    }

    setLoading(true);

    try {
      const { error: insertError } = await supabase.from('time_entries').insert({
        employee_id: employeeId,
        project_id: projectId || null,
        clock_in: clockInDate.toISOString(),
        clock_out: clockOutDate.toISOString(),
        hourly_rate: parseFloat(hourlyRate) || 0,
        notes: notes.trim() || null,
        is_billed: false,
      });

      if (insertError) throw insertError;
      onSuccess();
    } catch (err) {
      console.error('Error adding time entry:', err);
      setError('Failed to add time entry. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-neutral-800 border border-neutral-700 rounded-xl shadow-2xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-neutral-700">
          <h2 className="text-2xl font-semibold text-white">Add Time Entry</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="employee" className="block text-sm font-medium text-white mb-1">
              Employee *
            </label>
            <select
              id="employee"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              required
            >
              <option value="">Select Employee</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="project" className="block text-sm font-medium text-white mb-1">
              Project
            </label>
            <select
              id="project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
            >
              <option value="">No Project</option>
              {projects.map(proj => (
                <option key={proj.id} value={proj.id}>{proj.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="clockIn" className="block text-sm font-medium text-white mb-1">
              Clock In *
            </label>
            <input
              type="datetime-local"
              id="clockIn"
              value={clockIn}
              onChange={(e) => setClockIn(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              required
            />
          </div>

          <div>
            <label htmlFor="clockOut" className="block text-sm font-medium text-white mb-1">
              Clock Out *
            </label>
            <input
              type="datetime-local"
              id="clockOut"
              value={clockOut}
              onChange={(e) => setClockOut(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              required
            />
          </div>

          <div>
            <label htmlFor="hourlyRate" className="block text-sm font-medium text-white mb-1">
              Hourly Rate
            </label>
            <input
              type="number"
              id="hourlyRate"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              step="0.01"
              min="0"
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-white mb-1">
              Notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="Optional notes..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Adding...' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
