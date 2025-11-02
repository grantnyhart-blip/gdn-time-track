import { useState, useEffect } from 'react';
import { supabase, type Employee, type Project } from '../lib/supabase';
import { X } from 'lucide-react';

type AddMaterialModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export function AddMaterialModal({ onClose, onSuccess }: AddMaterialModalProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [employeeId, setEmployeeId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitCost, setUnitCost] = useState('0');
  const [dateUsed, setDateUsed] = useState(new Date().toISOString().split('T')[0]);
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

    if (!employeeId || !projectId || !description) {
      setError('Please fill in all required fields');
      return;
    }

    if (parseFloat(quantity) <= 0) {
      setError('Quantity must be greater than 0');
      return;
    }

    setLoading(true);

    try {
      const { error: insertError } = await supabase.from('materials').insert({
        project_id: projectId,
        employee_id: employeeId,
        description: description.trim(),
        quantity: parseFloat(quantity),
        unit_cost: parseFloat(unitCost),
        date_used: dateUsed,
        is_billed: false,
      });

      if (insertError) throw insertError;
      onSuccess();
    } catch (err) {
      console.error('Error adding material:', err);
      setError('Failed to add material. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const totalCost = parseFloat(quantity) * parseFloat(unitCost);

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-neutral-800 border border-neutral-700 rounded-xl shadow-2xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-neutral-700">
          <h2 className="text-2xl font-semibold text-white">Add Material</h2>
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
            <label htmlFor="project" className="block text-sm font-medium text-white mb-1">
              Project *
            </label>
            <select
              id="project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              required
            >
              <option value="">Select Project</option>
              {projects.map(proj => (
                <option key={proj.id} value={proj.id}>{proj.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="employee" className="block text-sm font-medium text-white mb-1">
              Added By *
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
            <label htmlFor="description" className="block text-sm font-medium text-white mb-1">
              Description *
            </label>
            <input
              type="text"
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="2x4 lumber, screws, paint, etc."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="quantity" className="block text-sm font-medium text-white mb-1">
                Quantity *
              </label>
              <input
                type="number"
                id="quantity"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                step="0.01"
                min="0.01"
                className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
                required
              />
            </div>

            <div>
              <label htmlFor="unitCost" className="block text-sm font-medium text-white mb-1">
                Unit Cost *
              </label>
              <input
                type="number"
                id="unitCost"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                step="0.01"
                min="0"
                className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="dateUsed" className="block text-sm font-medium text-white mb-1">
              Date Used
            </label>
            <input
              type="date"
              id="dateUsed"
              value={dateUsed}
              onChange={(e) => setDateUsed(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
            />
          </div>

          <div className="p-4 bg-red-900/20 border border-red-800 rounded-lg">
            <p className="text-sm text-gray-400 mb-1">Total Cost</p>
            <p className="text-3xl font-bold text-red-500">${totalCost.toFixed(2)}</p>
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
              {loading ? 'Adding...' : 'Add Material'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
