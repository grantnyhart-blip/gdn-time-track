import { useState, useEffect } from 'react';
import { supabase, type Employee } from '../lib/supabase';
import { UserCircle, Search, Edit2, Trash2, UserPlus } from 'lucide-react';

type EmployeeListProps = {
  onAddEmployee: () => void;
  onUpdate: () => void;
};

export function EmployeeList({ onAddEmployee, onUpdate }: EmployeeListProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    loadEmployees();
  }, []);

  async function loadEmployees() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
    } finally {
      setLoading(false);
    }
  }

  async function toggleEmployeeStatus(employee: Employee) {
    try {
      const { error } = await supabase
        .from('employees')
        .update({ is_active: !employee.is_active })
        .eq('id', employee.id);

      if (error) throw error;
      loadEmployees();
      onUpdate();
    } catch (error) {
      console.error('Error updating employee:', error);
    }
  }

  async function deleteEmployee(id: string) {
    if (!confirm('Are you sure you want to delete this employee? This will also delete all their time entries.')) {
      return;
    }

    try {
      const { error } = await supabase.from('employees').delete().eq('id', id);

      if (error) throw error;
      loadEmployees();
      onUpdate();
    } catch (error) {
      console.error('Error deleting employee:', error);
    }
  }

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold text-white">Employee Management</h2>
          <button
            onClick={onAddEmployee}
            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg"
          >
            <UserPlus className="w-4 h-4" />
            Add Employee
          </button>
        </div>

        <div className="mb-8 relative">
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 focus:bg-neutral-800 transition-colors"
          />
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-400">Loading employees...</p>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="text-center py-12">
            <UserCircle className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">No employees found</p>
            <button
              onClick={onAddEmployee}
              className="mt-4 text-red-500 hover:text-red-400 font-medium"
            >
              Add your first employee
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEmployees.map((employee) => (
              <div
                key={employee.id}
                className={`border rounded-xl p-6 transition-all shadow-md hover:shadow-lg ${
                  employee.is_active
                    ? 'border-neutral-600 bg-neutral-800'
                    : 'border-red-900 bg-neutral-800 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-red-900/30 rounded-full flex items-center justify-center">
                      <UserCircle className="w-7 h-7 text-red-500" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{employee.name}</h3>
                      <p className="text-sm text-gray-400">{employee.email}</p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      employee.is_active
                        ? 'bg-red-600/20 text-red-400'
                        : 'bg-neutral-700 text-gray-400'
                    }`}
                  >
                    {employee.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mb-4 p-3 bg-neutral-900 rounded-lg border border-neutral-700">
                  <p className="text-xs text-gray-400 mb-1">PIN Code</p>
                  <p className="font-mono font-semibold text-red-500 text-lg">{employee.pin}</p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => toggleEmployeeStatus(employee)}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      employee.is_active
                        ? 'bg-neutral-700 text-white hover:bg-neutral-600'
                        : 'bg-red-600 text-white hover:bg-red-700'
                    }`}
                  >
                    {employee.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => deleteEmployee(employee.id)}
                    className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
