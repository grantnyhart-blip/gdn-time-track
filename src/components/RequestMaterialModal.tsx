import { useState } from 'react';
import { supabase, type Employee, type Project } from '../lib/supabase';
import { X, Package } from 'lucide-react';

type RequestMaterialModalProps = {
  employee: Employee;
  project: Project;
  onClose: () => void;
  onSubmit: () => void;
};

export function RequestMaterialModal({ employee, project, onClose, onSubmit }: RequestMaterialModalProps) {
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('each');
  const [reason, setReason] = useState('');
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!itemName.trim()) {
      alert('Please enter item name');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from('material_requests').insert({
        employee_id: employee.id,
        project_id: project.id,
        item_name: itemName,
        quantity: parseFloat(quantity),
        unit,
        reason: reason.trim() || null,
        urgency,
        status: 'pending',
      });

      if (error) throw error;

      onSubmit();
      onClose();
    } catch (error) {
      console.error('Error submitting material request:', error);
      alert('Failed to submit material request');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-neutral-900 rounded-lg max-w-md w-full shadow-xl border border-neutral-800 my-8">
        <div className="flex items-center justify-between p-6 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <Package className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-bold text-white">Request Materials</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Project</label>
            <input
              type="text"
              value={project.name}
              disabled
              className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Item Name *</label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-red-500"
              placeholder="e.g., 2x4 Lumber, Screws, Paint"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Quantity *</label>
              <input
                type="number"
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-red-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-red-500"
              >
                <option value="each">Each</option>
                <option value="box">Box</option>
                <option value="bag">Bag</option>
                <option value="ft">Feet</option>
                <option value="lbs">Pounds</option>
                <option value="gal">Gallons</option>
                <option value="pcs">Pieces</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Urgency</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as 'low' | 'medium' | 'high')}
              className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-red-500"
            >
              <option value="low">Low - Can wait a few days</option>
              <option value="medium">Medium - Needed this week</option>
              <option value="high">High - Needed ASAP</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Reason / Notes</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-red-500 resize-none"
              placeholder="Why is this material needed?"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
