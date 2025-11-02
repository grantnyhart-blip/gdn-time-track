import { useState, useEffect } from 'react';
import { supabase, type Employee, type ProjectWithAssignments } from '../lib/supabase';
import { X } from 'lucide-react';

type AddProjectModalProps = {
  project?: ProjectWithAssignments | null;
  onClose: () => void;
  onSuccess: () => void;
};

export function AddProjectModal({ project, onClose, onSuccess }: AddProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [status, setStatus] = useState<'active' | 'completed' | 'on_hold'>('active');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadEmployees();
    if (project) {
      setName(project.name);
      setDescription(project.description || '');
      setCompanyName(project.company_name || '');
      setStatus(project.status);
      setStartDate(project.start_date || '');
      setEndDate(project.end_date || '');
      setSelectedEmployees(project.project_assignments?.map(a => a.employee_id) || []);
    }
  }, [project]);

  async function loadEmployees() {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      setAllEmployees(data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  }

  function toggleEmployee(employeeId: string) {
    setSelectedEmployees(prev =>
      prev.includes(employeeId)
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Project name is required');
      return;
    }

    setLoading(true);

    try {
      let projectId = project?.id;

      if (project) {
        const { error: updateError } = await supabase
          .from('projects')
          .update({
            name: name.trim(),
            description: description.trim() || null,
            company_name: companyName.trim() || null,
            status,
            start_date: startDate || null,
            end_date: endDate || null,
          })
          .eq('id', project.id);

        if (updateError) throw updateError;

        const { error: deleteError } = await supabase
          .from('project_assignments')
          .delete()
          .eq('project_id', project.id);

        if (deleteError) throw deleteError;
      } else {
        const { data: newProject, error: insertError } = await supabase
          .from('projects')
          .insert({
            name: name.trim(),
            description: description.trim() || null,
            company_name: companyName.trim() || null,
            status,
            start_date: startDate || null,
            end_date: endDate || null,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        projectId = newProject.id;
      }

      if (selectedEmployees.length > 0 && projectId) {
        const assignments = selectedEmployees.map(employeeId => ({
          project_id: projectId,
          employee_id: employeeId,
        }));

        const { error: assignmentError } = await supabase
          .from('project_assignments')
          .insert(assignments);

        if (assignmentError) throw assignmentError;
      }

      onSuccess();
    } catch (err) {
      console.error('Error saving project:', err);
      setError('Failed to save project. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-neutral-800 border border-neutral-700 rounded-xl shadow-xl max-w-2xl w-full my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-neutral-700 sticky top-0 bg-neutral-800 z-10">
          <h2 className="text-xl font-semibold text-white">
            {project ? 'Edit Project' : 'Add New Project'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-900/20 border border-red-800 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
              Project Name *
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="Website Redesign"
              required
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="Brief description of the project..."
            />
          </div>

          <div>
            <label htmlFor="companyName" className="block text-sm font-medium text-gray-300 mb-2">
              Company Name
            </label>
            <input
              type="text"
              id="companyName"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="Acme Corporation"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-300 mb-2">
                Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              >
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label htmlFor="startDate" className="block text-sm font-medium text-gray-300 mb-2">
                Start Date
              </label>
              <input
                type="date"
                id="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              />
            </div>

            <div>
              <label htmlFor="endDate" className="block text-sm font-medium text-gray-300 mb-2">
                End Date
              </label>
              <input
                type="date"
                id="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Assign Employees
            </label>
            <div className="border border-neutral-700 rounded-lg p-4 max-h-64 overflow-y-auto bg-neutral-900">
              {allEmployees.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  No active employees available. Add employees first.
                </p>
              ) : (
                <div className="space-y-2">
                  {allEmployees.map((employee) => (
                    <label
                      key={employee.id}
                      className="flex items-center gap-3 p-3 hover:bg-neutral-800 rounded-lg cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedEmployees.includes(employee.id)}
                        onChange={() => toggleEmployee(employee.id)}
                        className="w-4 h-4 text-red-600 rounded focus:ring-2 focus:ring-red-600"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-white">{employee.name}</p>
                        <p className="text-xs text-gray-400">{employee.email}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-400">
              {selectedEmployees.length} employee{selectedEmployees.length !== 1 ? 's' : ''} selected
            </p>
          </div>

          <div className="flex gap-3 pt-6 border-t border-neutral-700">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-neutral-600 text-gray-300 rounded-lg hover:bg-neutral-700 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Saving...' : project ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
