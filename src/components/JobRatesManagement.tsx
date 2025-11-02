import { useState, useEffect } from 'react';
import { supabase, type JobRate } from '../lib/supabase';
import { DollarSign, Edit2, Save, X } from 'lucide-react';

export function JobRatesManagement() {
  const [jobRates, setJobRates] = useState<JobRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRate, setEditRate] = useState<number>(0);

  useEffect(() => {
    loadJobRates();
  }, []);

  async function loadJobRates() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('job_rates')
        .select('*')
        .order('job_type');

      if (error) throw error;
      setJobRates(data || []);
    } catch (error) {
      console.error('Error loading job rates:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateRate(id: string) {
    try {
      const { error } = await supabase
        .from('job_rates')
        .update({ hourly_rate: editRate })
        .eq('id', id);

      if (error) throw error;

      setEditingId(null);
      loadJobRates();
    } catch (error) {
      console.error('Error updating rate:', error);
      alert('Failed to update rate');
    }
  }

  function startEdit(rate: JobRate) {
    setEditingId(rate.id);
    setEditRate(rate.hourly_rate);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditRate(0);
  }

  return (
    <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
      <div className="flex items-center gap-3 mb-6">
        <DollarSign className="w-6 h-6 text-red-500" />
        <div>
          <h2 className="text-2xl font-semibold text-white">Job Rates Configuration</h2>
          <p className="text-sm text-gray-400 mt-1">Manage hourly billing rates for different job types</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-400">Loading rates...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobRates.map(rate => (
            <div
              key={rate.id}
              className="bg-neutral-900 border border-neutral-700 rounded-lg p-6 flex items-center justify-between"
            >
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-white capitalize">
                  {rate.job_type}
                </h3>
                {rate.description && (
                  <p className="text-sm text-gray-400 mt-1">{rate.description}</p>
                )}
              </div>

              {editingId === rate.id ? (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">$</span>
                    <input
                      type="number"
                      value={editRate}
                      onChange={(e) => setEditRate(parseFloat(e.target.value) || 0)}
                      step="0.01"
                      min="0"
                      className="w-32 px-3 py-2 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    />
                    <span className="text-gray-400">/hr</span>
                  </div>
                  <button
                    onClick={() => updateRate(rate.id)}
                    className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Save className="w-5 h-5" />
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="p-2 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-bold text-red-500">
                    ${rate.hourly_rate.toFixed(2)}/hr
                  </span>
                  <button
                    onClick={() => startEdit(rate)}
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
