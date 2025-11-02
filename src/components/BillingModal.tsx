import { useState, useEffect } from 'react';
import { supabase, type Project } from '../lib/supabase';
import { X, Download, FileSpreadsheet } from 'lucide-react';

type BillingModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

type TimeEntryDetail = {
  id: string;
  clock_in: string;
  duration_minutes: number;
  labor_cost: number;
  hourly_rate: number;
  employees: { name: string };
  notes: string | null;
};

type MaterialDetail = {
  id: string;
  description: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  date_used: string;
  employees: { name: string };
};

type UnbilledData = {
  timeEntries: TimeEntryDetail[];
  materials: MaterialDetail[];
};

export function BillingModal({ onClose, onSuccess }: BillingModalProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [unbilledData, setUnbilledData] = useState<UnbilledData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (projectId) {
      loadUnbilledData(projectId);
    } else {
      setUnbilledData(null);
    }
  }, [projectId]);

  async function loadProjects() {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('name');

      if (error) throw error;
      setProjects(data || []);
    } catch (err) {
      console.error('Error loading projects:', err);
    }
  }

  async function loadUnbilledData(projId: string) {
    try {
      const [timeRes, materialRes] = await Promise.all([
        supabase
          .from('time_entries')
          .select('id, clock_in, duration_minutes, labor_cost, hourly_rate, notes, employees(name)')
          .eq('project_id', projId)
          .eq('is_billed', false)
          .not('clock_out', 'is', null)
          .order('clock_in', { ascending: true }),
        supabase
          .from('materials')
          .select('id, description, quantity, unit_cost, total_cost, date_used, employees(name)')
          .eq('project_id', projId)
          .eq('is_billed', false)
          .order('date_used', { ascending: true }),
      ]);

      if (timeRes.error) throw timeRes.error;
      if (materialRes.error) throw materialRes.error;

      setUnbilledData({
        timeEntries: timeRes.data || [],
        materials: materialRes.data || [],
      });
    } catch (err) {
      console.error('Error loading unbilled data:', err);
    }
  }

  function exportToCSV() {
    if (!unbilledData || !projectId) return;

    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    let csv = 'QuickBooks IIF Export\n\n';

    csv += '!TRNS\tTRNSID\tTRNSTYPE\tDATE\tACCNT\tNAME\tCLASS\tAMOUNT\tDOCNUM\tMEMO\n';
    csv += '!SPL\tSPLID\tTRNSTYPE\tDATE\tACCNT\tNAME\tCLASS\tAMOUNT\tDOCNUM\tMEMO\tQNTY\tPRICE\n';
    csv += '!ENDTRNS\n';

    const today = new Date().toLocaleDateString('en-US');
    const docNum = `INV-${Date.now()}`;
    const totalAmount =
      unbilledData.timeEntries.reduce((sum, e) => sum + (e.labor_cost || 0), 0) +
      unbilledData.materials.reduce((sum, m) => sum + m.total_cost, 0);

    csv += `TRNS\t\tINVOICE\t${today}\tAccounts Receivable\t${project.name}\t\t${totalAmount.toFixed(2)}\t${docNum}\t\n`;

    unbilledData.timeEntries.forEach((entry, index) => {
      const hours = (entry.duration_minutes / 60).toFixed(2);
      const date = new Date(entry.clock_in).toLocaleDateString('en-US');
      const memo = entry.notes ? `${entry.employees.name} - ${entry.notes}` : entry.employees.name;
      csv += `SPL\t\tINVOICE\t${date}\tLabor Income\t${project.name}\t\t-${entry.labor_cost.toFixed(2)}\t${docNum}\t${memo}\t${hours}\t${entry.hourly_rate.toFixed(2)}\n`;
    });

    unbilledData.materials.forEach((material, index) => {
      const date = new Date(material.date_used).toLocaleDateString('en-US');
      const memo = `${material.description} - ${material.employees.name}`;
      csv += `SPL\t\tINVOICE\t${date}\tMaterials Income\t${project.name}\t\t-${material.total_cost.toFixed(2)}\t${docNum}\t${memo}\t${material.quantity}\t${material.unit_cost.toFixed(2)}\n`;
    });

    csv += 'ENDTRNS\n';

    const blob = new Blob([csv], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `quickbooks_${project.name.replace(/\s+/g, '_')}_${Date.now()}.iif`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function exportToExcel() {
    if (!unbilledData || !projectId) return;

    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    let csv = `Time & Materials Export - ${project.name}\n`;
    csv += `Export Date: ${new Date().toLocaleDateString('en-US')}\n\n`;

    csv += 'TIME ENTRIES\n';
    csv += 'Date,Employee,Hours,Hourly Rate,Labor Cost,Notes\n';

    unbilledData.timeEntries.forEach(entry => {
      const date = new Date(entry.clock_in).toLocaleDateString('en-US');
      const hours = (entry.duration_minutes / 60).toFixed(2);
      const notes = entry.notes ? `"${entry.notes.replace(/"/g, '""')}"` : '';
      csv += `${date},${entry.employees.name},${hours},$${entry.hourly_rate.toFixed(2)},$${entry.labor_cost.toFixed(2)},${notes}\n`;
    });

    const totalLaborCost = unbilledData.timeEntries.reduce((sum, e) => sum + (e.labor_cost || 0), 0);
    const totalHours = unbilledData.timeEntries.reduce((sum, e) => sum + (e.duration_minutes || 0), 0) / 60;
    csv += `,,${totalHours.toFixed(2)},,$${totalLaborCost.toFixed(2)}\n\n`;

    csv += 'MATERIALS\n';
    csv += 'Date,Description,Quantity,Unit Cost,Total Cost,Added By\n';

    unbilledData.materials.forEach(material => {
      const date = new Date(material.date_used).toLocaleDateString('en-US');
      const desc = `"${material.description.replace(/"/g, '""')}"`;
      csv += `${date},${desc},${material.quantity},$${material.unit_cost.toFixed(2)},$${material.total_cost.toFixed(2)},${material.employees.name}\n`;
    });

    const totalMaterialsCost = unbilledData.materials.reduce((sum, m) => sum + m.total_cost, 0);
    csv += `,,,,,$${totalMaterialsCost.toFixed(2)}\n\n`;

    csv += `TOTAL LABOR:,$${totalLaborCost.toFixed(2)}\n`;
    csv += `TOTAL MATERIALS:,$${totalMaterialsCost.toFixed(2)}\n`;
    csv += `GRAND TOTAL:,$${(totalLaborCost + totalMaterialsCost).toFixed(2)}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `time_materials_${project.name.replace(/\s+/g, '_')}_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function markItemsAsBilled() {
    if (!projectId || !unbilledData) return;

    setLoading(true);
    setError('');

    try {
      const now = new Date().toISOString();

      if (unbilledData.timeEntries.length > 0) {
        const timeIds = unbilledData.timeEntries.map(e => e.id);
        const { error: timeError } = await supabase
          .from('time_entries')
          .update({ is_billed: true, billed_at: now })
          .in('id', timeIds);

        if (timeError) throw timeError;
      }

      if (unbilledData.materials.length > 0) {
        const materialIds = unbilledData.materials.map(m => m.id);
        const { error: materialError } = await supabase
          .from('materials')
          .update({ is_billed: true, billed_at: now })
          .in('id', materialIds);

        if (materialError) throw materialError;
      }

      onSuccess();
    } catch (err) {
      console.error('Error marking items as billed:', err);
      setError('Failed to mark items as billed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const totalHours = unbilledData ? unbilledData.timeEntries.reduce((sum, e) => sum + (e.duration_minutes || 0), 0) / 60 : 0;
  const totalLaborCost = unbilledData ? unbilledData.timeEntries.reduce((sum, e) => sum + (e.labor_cost || 0), 0) : 0;
  const totalMaterialsCost = unbilledData ? unbilledData.materials.reduce((sum, m) => sum + m.total_cost, 0) : 0;
  const totalAmount = totalLaborCost + totalMaterialsCost;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-neutral-800 border border-neutral-700 rounded-xl shadow-2xl max-w-2xl w-full my-8">
        <div className="flex items-center justify-between p-6 border-b border-neutral-700">
          <h2 className="text-2xl font-semibold text-white">Export to QuickBooks</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="project" className="block text-sm font-medium text-white mb-1">
              Select Project *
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

          {unbilledData && (
            <>
              <div className="space-y-4 p-6 bg-neutral-900 border border-neutral-700 rounded-xl">
                <h3 className="text-lg font-semibold text-white">Export Summary</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Unbilled Time Entries</p>
                    <p className="text-lg font-semibold text-white">{unbilledData.timeEntries.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Total Hours</p>
                    <p className="text-lg font-semibold text-white">{totalHours.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Labor Cost</p>
                    <p className="text-lg font-semibold text-white">${totalLaborCost.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Unbilled Materials</p>
                    <p className="text-lg font-semibold text-white">{unbilledData.materials.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Materials Cost</p>
                    <p className="text-lg font-semibold text-white">${totalMaterialsCost.toFixed(2)}</p>
                  </div>
                  <div className="bg-red-900/30 p-3 rounded-lg">
                    <p className="text-xs text-gray-400 mb-1">Total Amount</p>
                    <p className="text-2xl font-bold text-red-500">${totalAmount.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-neutral-900 border border-neutral-700 rounded-xl">
                <h3 className="text-lg font-semibold text-white mb-4">Export Options</h3>
                <div className="space-y-3">
                  <button
                    onClick={exportToCSV}
                    disabled={!unbilledData || (unbilledData.timeEntries.length === 0 && unbilledData.materials.length === 0)}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg disabled:opacity-50"
                  >
                    <Download className="w-5 h-5" />
                    Export as QuickBooks IIF File
                  </button>
                  <button
                    onClick={exportToExcel}
                    disabled={!unbilledData || (unbilledData.timeEntries.length === 0 && unbilledData.materials.length === 0)}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors font-medium shadow-lg disabled:opacity-50"
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                    Export as CSV (Excel)
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-3">
                  IIF files can be imported directly into QuickBooks. CSV files can be opened in Excel or imported into QuickBooks.
                </p>
              </div>

              <div className="p-6 bg-red-900/30 border border-red-800 rounded-xl">
                <h3 className="text-lg font-semibold text-white mb-2">After Export</h3>
                <p className="text-sm text-gray-300 mb-4">
                  After exporting and importing into QuickBooks, mark these items as billed to prevent duplicate exports.
                </p>
                <button
                  onClick={markItemsAsBilled}
                  disabled={loading}
                  className="w-full px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Mark All as Billed'}
                </button>
              </div>
            </>
          )}

          {!unbilledData && projectId && (
            <div className="p-6 bg-neutral-900 border border-neutral-700 rounded-xl text-center">
              <p className="text-gray-300">No unbilled items found for this project.</p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
