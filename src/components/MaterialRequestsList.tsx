import { useState, useEffect } from 'react';
import { supabase, type MaterialRequestWithDetails, type Employee, type Project } from '../lib/supabase';
import { Package, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';

type MaterialRequestsListProps = {
  employee: Employee;
  project: Project;
};

export function MaterialRequestsList({ employee, project }: MaterialRequestsListProps) {
  const [requests, setRequests] = useState<MaterialRequestWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();

    const channel = supabase
      .channel('material_requests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'material_requests',
          filter: `project_id=eq.${project.id}`,
        },
        () => {
          loadRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [project.id, employee.id]);

  async function loadRequests() {
    try {
      const { data, error } = await supabase
        .from('material_requests')
        .select('*, employees(*), projects(*)')
        .eq('project_id', project.id)
        .eq('employee_id', employee.id)
        .order('requested_at', { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error('Error loading material requests:', error);
    } finally {
      setLoading(false);
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'denied':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'fulfilled':
        return <CheckCircle className="w-5 h-5 text-blue-500" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  }

  function getStatusText(status: string) {
    switch (status) {
      case 'pending':
        return 'Pending Review';
      case 'approved':
        return 'Approved';
      case 'denied':
        return 'Denied';
      case 'fulfilled':
        return 'Fulfilled';
      default:
        return status;
    }
  }

  function getUrgencyColor(urgency: string) {
    switch (urgency) {
      case 'high':
        return 'text-red-400';
      case 'medium':
        return 'text-yellow-400';
      case 'low':
        return 'text-green-400';
      default:
        return 'text-gray-400';
    }
  }

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="inline-block w-6 h-6 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-2 text-gray-400">Loading requests...</p>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
        <p>No material requests yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <div
          key={request.id}
          className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 hover:border-neutral-600 transition-colors"
        >
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-white">{request.item_name}</h4>
                <span className={`text-xs font-medium ${getUrgencyColor(request.urgency)}`}>
                  {request.urgency.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-gray-400">
                Qty: {request.quantity} {request.unit}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {getStatusIcon(request.status)}
              <span className="text-sm font-medium text-gray-300">{getStatusText(request.status)}</span>
            </div>
          </div>

          {request.reason && (
            <p className="text-sm text-gray-400 mb-2">{request.reason}</p>
          )}

          <div className="text-xs text-gray-500">
            Requested: {new Date(request.requested_at).toLocaleDateString()}
          </div>

          {request.acknowledged_at && (
            <div className="mt-2 pt-2 border-t border-neutral-700">
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <CheckCircle className="w-3 h-3" />
                <span>
                  Reviewed by {request.acknowledged_by} on{' '}
                  {new Date(request.acknowledged_at).toLocaleDateString()}
                </span>
              </div>
              {request.admin_notes && (
                <div className="mt-1 text-xs text-gray-300 bg-neutral-900 p-2 rounded">
                  <span className="font-medium">Admin Note:</span> {request.admin_notes}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
