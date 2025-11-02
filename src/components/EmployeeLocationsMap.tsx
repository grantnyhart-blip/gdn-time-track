import { useState, useEffect } from 'react';
import { supabase, type TimeEntry, type Employee, type Project } from '../lib/supabase';
import { MapPin, Clock, RefreshCw } from 'lucide-react';

type TimeEntryWithDetails = TimeEntry & {
  employees: Employee;
  projects: Project | null;
};

export function EmployeeLocationsMap() {
  const [activeEntries, setActiveEntries] = useState<TimeEntryWithDetails[]>([]);
  const [recentEntries, setRecentEntries] = useState<TimeEntryWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'active' | 'recent'>('active');

  useEffect(() => {
    loadLocationData();

    const interval = setInterval(loadLocationData, 30000);

    return () => clearInterval(interval);
  }, []);

  async function loadLocationData() {
    setLoading(true);
    try {
      const [activeRes, recentRes] = await Promise.all([
        supabase
          .from('time_entries')
          .select('*, employees(*), projects(*)')
          .is('clock_out', null)
          .not('clock_in_latitude', 'is', null)
          .not('clock_in_longitude', 'is', null)
          .order('clock_in', { ascending: false }),
        supabase
          .from('time_entries')
          .select('*, employees(*), projects(*)')
          .not('clock_out', 'is', null)
          .not('clock_in_latitude', 'is', null)
          .not('clock_in_longitude', 'is', null)
          .gte('clock_out', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
          .order('clock_out', { ascending: false })
          .limit(50),
      ]);

      if (activeRes.data) setActiveEntries(activeRes.data);
      if (recentRes.data) setRecentEntries(recentRes.data);
    } catch (error) {
      console.error('Error loading location data:', error);
    } finally {
      setLoading(false);
    }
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

  function getDuration(clockIn: string) {
    const now = new Date();
    const start = new Date(clockIn);
    const diff = now.getTime() - start.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }

  function openInGoogleMaps(lat: number | null, lng: number | null) {
    if (lat && lng) {
      window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
    }
  }

  const displayEntries = viewMode === 'active' ? activeEntries : recentEntries;

  return (
    <div className="space-y-6">
      <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-semibold text-white">Employee Locations</h2>
            <p className="text-sm text-gray-400 mt-1">Track employee clock-in and clock-out locations</p>
          </div>
          <button
            onClick={loadLocationData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setViewMode('active')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              viewMode === 'active'
                ? 'bg-red-600 text-white'
                : 'bg-neutral-700 text-gray-300 hover:bg-neutral-600'
            }`}
          >
            Active Jobs ({activeEntries.length})
          </button>
          <button
            onClick={() => setViewMode('recent')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              viewMode === 'recent'
                ? 'bg-red-600 text-white'
                : 'bg-neutral-700 text-gray-300 hover:bg-neutral-600'
            }`}
          >
            Recent (24hrs)
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-400">Loading locations...</p>
          </div>
        ) : displayEntries.length === 0 ? (
          <div className="text-center py-12">
            <MapPin className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No location data available</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {displayEntries.map((entry) => (
              <div
                key={entry.id}
                className="bg-neutral-900 border border-neutral-700 rounded-lg p-6 hover:border-neutral-600 transition-colors"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-1">
                      {entry.employees.name}
                    </h3>
                    <p className="text-gray-400 text-sm">
                      {entry.projects?.name || 'No Project'}
                      {entry.job_type && <span className="ml-2 capitalize">({entry.job_type})</span>}
                    </p>
                  </div>
                  {!entry.clock_out && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-green-900/20 border border-green-800 rounded-full">
                      <Clock className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-green-400 font-medium">Active</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <MapPin className="w-5 h-5 text-green-500" />
                      <h4 className="font-semibold text-white">Clock In Location</h4>
                    </div>
                    <p className="text-sm text-gray-400 mb-2">
                      {formatDateTime(entry.clock_in)}
                    </p>
                    {entry.clock_in_latitude && entry.clock_in_longitude ? (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-500 font-mono">
                          {entry.clock_in_latitude.toFixed(6)}, {entry.clock_in_longitude.toFixed(6)}
                        </p>
                        <button
                          onClick={() => openInGoogleMaps(entry.clock_in_latitude, entry.clock_in_longitude)}
                          className="w-full px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          View on Google Maps
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">No location data</p>
                    )}
                  </div>

                  {entry.clock_out ? (
                    <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <MapPin className="w-5 h-5 text-red-500" />
                        <h4 className="font-semibold text-white">Clock Out Location</h4>
                      </div>
                      <p className="text-sm text-gray-400 mb-2">
                        {formatDateTime(entry.clock_out)}
                      </p>
                      {entry.clock_out_latitude && entry.clock_out_longitude ? (
                        <div className="space-y-2">
                          <p className="text-xs text-gray-500 font-mono">
                            {entry.clock_out_latitude.toFixed(6)}, {entry.clock_out_longitude.toFixed(6)}
                          </p>
                          <button
                            onClick={() => openInGoogleMaps(entry.clock_out_latitude, entry.clock_out_longitude)}
                            className="w-full px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            View on Google Maps
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500">No location data</p>
                      )}
                    </div>
                  ) : (
                    <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-4 flex items-center justify-center">
                      <div className="text-center">
                        <Clock className="w-8 h-8 text-green-500 mx-auto mb-2" />
                        <p className="text-sm text-gray-400">Job in progress</p>
                        <p className="text-lg font-semibold text-green-400 mt-1">
                          {getDuration(entry.clock_in)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
