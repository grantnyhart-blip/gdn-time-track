import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Package, AlertCircle, CheckCircle, XCircle, Clock, Trash2 } from 'lucide-react';

type MaterialRequest = {
  id: string;
  employee_id: string;
  project_id: string;
  item_name: string;
  quantity: number;
  unit: string;
  reason: string | null;
  urgency: 'low' | 'medium' | 'high';
  status: 'pending' | 'approved' | 'denied' | 'fulfilled';
  requested_at: string;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  admin_notes: string | null;
  employees: {
    name: string;
  };
  projects: {
    name: string;
  };
};

export function MaterialRequests() {
  const [requests, setRequests] = useState<MaterialRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterUrgency, setFilterUrgency] = useState<string>('all');
  const [selectedRequest, setSelectedRequest] = useState<MaterialRequest | null>(null);
  const [showAcknowledgeModal, setShowAcknowledgeModal] = useState(false);

  useEffect(() => {
    loadRequests();
  }, []);

  async function loadRequests() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('material_requests')
        .select('*, employees(name), projects(name)')
        .order('requested_at', { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error('Error loading material requests:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredRequests = requests.filter((req) => {
    if (filterStatus !== 'all' && req.status !== filterStatus) return false;
    if (filterUrgency !== 'all' && req.urgency !== filterUrgency) return false;
    return true;
  });

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;
  const deniedCount = requests.filter(r => r.status === 'denied').length;

  function getUrgencyColor(urgency: string) {
    switch (urgency) {
      case 'high': return 'text-red-500 bg-red-900/20';
      case 'medium': return 'text-yellow-500 bg-yellow-900/20';
      case 'low': return 'text-gray-400 bg-neutral-700';
      default: return 'text-gray-400 bg-neutral-700';
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'denied': return <XCircle className="w-4 h-4" />;
      case 'fulfilled': return <CheckCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'pending': return 'text-yellow-500 bg-yellow-900/20';
      case 'approved': return 'text-green-500 bg-green-900/20';
      case 'denied': return 'text-red-500 bg-red-900/20';
      case 'fulfilled': return 'text-blue-500 bg-blue-900/20';
      default: return 'text-gray-400 bg-neutral-700';
    }
  }

  function handleAcknowledge(request: MaterialRequest) {
    setSelectedRequest(request);
    setShowAcknowledgeModal(true);
  }

  async function handleDelete(requestId: string) {
    if (!confirm('Are you sure you want to delete this material request?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('material_requests')
        .delete()
        .eq('id', requestId);

      if (error) throw error;
      loadRequests();
    } catch (error) {
      console.error('Error deleting request:', error);
      alert('Failed to delete material request');
    }
  }

  return (
    <div className="space-y-8">
      <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-semibold text-white">Material Requests</h2>
            <p className="text-sm text-gray-400 mt-1">Review and manage employee supply requests</p>
          </div>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-500" />
            <span className="text-lg font-semibold text-white">{pendingCount} Pending</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-yellow-900/20 border border-yellow-800 rounded-xl p-6">
            <p className="text-sm text-gray-400 mb-2">Pending Requests</p>
            <p className="text-3xl font-bold text-yellow-500">{pendingCount}</p>
          </div>
          <div className="bg-green-900/20 border border-green-800 rounded-xl p-6">
            <p className="text-sm text-gray-400 mb-2">Approved</p>
            <p className="text-3xl font-bold text-green-500">{approvedCount}</p>
          </div>
          <div className="bg-red-900/20 border border-red-800 rounded-xl p-6">
            <p className="text-sm text-gray-400 mb-2">Denied</p>
            <p className="text-3xl font-bold text-red-500">{deniedCount}</p>
          </div>
        </div>

        <div className="flex gap-4 mb-8">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="denied">Denied</option>
            <option value="fulfilled">Fulfilled</option>
          </select>
          <select
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
            className="px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
          >
            <option value="all">All Urgency</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-400">Loading requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">No material requests found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((request) => (
              <div
                key={request.id}
                className="border rounded-xl p-6 transition-all shadow-md hover:shadow-lg border-neutral-600 bg-neutral-800"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">{request.item_name}</h3>
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getUrgencyColor(request.urgency)}`}>
                        {request.urgency.toUpperCase()}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                        {getStatusIcon(request.status)}
                        {request.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">
                      Requested by <span className="text-white font-medium">{request.employees.name}</span> for{' '}
                      <span className="text-white font-medium">{request.projects.name}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-400">
                      {new Date(request.requested_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="bg-neutral-900 p-3 rounded-lg border border-neutral-700">
                    <p className="text-xs text-gray-400 mb-1">Quantity</p>
                    <p className="font-semibold text-white">{request.quantity} {request.unit}</p>
                  </div>
                  {request.reason && (
                    <div className="col-span-2 md:col-span-3 bg-neutral-900 p-3 rounded-lg border border-neutral-700">
                      <p className="text-xs text-gray-400 mb-1">Reason</p>
                      <p className="text-sm text-white">{request.reason}</p>
                    </div>
                  )}
                </div>

                {request.acknowledged_at && (
                  <div className="mb-4 p-3 bg-neutral-900 rounded-lg border border-neutral-700">
                    <p className="text-xs text-gray-400 mb-1">
                      Acknowledged on {new Date(request.acknowledged_at).toLocaleDateString('en-US')}
                      {request.acknowledged_by && ` by ${request.acknowledged_by}`}
                    </p>
                    {request.admin_notes && (
                      <p className="text-sm text-white mt-2">{request.admin_notes}</p>
                    )}
                  </div>
                )}

                <div className="flex gap-3">
                  {request.status === 'pending' && (
                    <button
                      onClick={() => handleAcknowledge(request)}
                      className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg"
                    >
                      Review Request
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(request.id)}
                    className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete request"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAcknowledgeModal && selectedRequest && (
        <AcknowledgeModal
          request={selectedRequest}
          onClose={() => {
            setShowAcknowledgeModal(false);
            setSelectedRequest(null);
          }}
          onSuccess={() => {
            loadRequests();
            setShowAcknowledgeModal(false);
            setSelectedRequest(null);
          }}
        />
      )}
    </div>
  );
}

type AcknowledgeModalProps = {
  request: MaterialRequest;
  onClose: () => void;
  onSuccess: () => void;
};

function AcknowledgeModal({ request, onClose, onSuccess }: AcknowledgeModalProps) {
  const [status, setStatus] = useState<'approved' | 'denied' | 'fulfilled'>('approved');
  const [acknowledgedBy, setAcknowledgedBy] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!acknowledgedBy) {
      setError('Please enter your name');
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } = await supabase
        .from('material_requests')
        .update({
          status,
          acknowledged_at: new Date().toISOString(),
          acknowledged_by: acknowledgedBy,
          admin_notes: adminNotes || null,
        })
        .eq('id', request.id);

      if (updateError) throw updateError;

      onSuccess();
    } catch (err) {
      console.error('Error updating request:', err);
      setError('Failed to update request. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-neutral-800 border border-neutral-700 rounded-xl shadow-2xl max-w-lg w-full my-8">
        <div className="flex items-center justify-between p-6 border-b border-neutral-700">
          <h2 className="text-2xl font-semibold text-white">Review Material Request</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 transition-colors"
          >
            <XCircle className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="bg-neutral-900 border border-neutral-700 rounded-xl p-4">
            <h3 className="font-semibold text-white mb-2">{request.item_name}</h3>
            <p className="text-sm text-gray-400">
              Quantity: <span className="text-white">{request.quantity} {request.unit}</span>
            </p>
            <p className="text-sm text-gray-400">
              Requested by: <span className="text-white">{request.employees.name}</span>
            </p>
            <p className="text-sm text-gray-400">
              Project: <span className="text-white">{request.projects.name}</span>
            </p>
            {request.reason && (
              <p className="text-sm text-gray-400 mt-2">
                Reason: <span className="text-white">{request.reason}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-white mb-1">
              Decision *
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'approved' | 'denied' | 'fulfilled')}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              required
            >
              <option value="approved">Approve</option>
              <option value="denied">Deny</option>
              <option value="fulfilled">Fulfilled (Already Provided)</option>
            </select>
          </div>

          <div>
            <label htmlFor="acknowledgedBy" className="block text-sm font-medium text-white mb-1">
              Your Name *
            </label>
            <input
              type="text"
              id="acknowledgedBy"
              value={acknowledgedBy}
              onChange={(e) => setAcknowledgedBy(e.target.value)}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              required
            />
          </div>

          <div>
            <label htmlFor="adminNotes" className="block text-sm font-medium text-white mb-1">
              Notes (Optional)
            </label>
            <textarea
              id="adminNotes"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
              placeholder="Add any notes about this request..."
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
              {loading ? 'Submitting...' : 'Submit Decision'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
