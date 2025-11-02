import { useState, useEffect } from 'react';
import { supabase, type Employee, type Project, type TimeEntry } from '../lib/supabase';
import { Clock, LogOut, Play, Square, RefreshCw, DollarSign, Package, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RequestMaterialModal } from './RequestMaterialModal';
import { MaterialRequestsList } from './MaterialRequestsList';
import { ProjectPhotoUpload } from './ProjectPhotoUpload';

type EmployeeDashboardProps = {
  employee: Employee;
  onLogout: () => void;
  onNavigateToTM: () => void;
};

export function EmployeeDashboard({ employee, onLogout, onNavigateToTM }: EmployeeDashboardProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeTimeEntry, setActiveTimeEntry] = useState<TimeEntry | null>(null);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [todayHours, setTodayHours] = useState(0);
  const [switchingProject, setSwitchingProject] = useState(false);
  const [newProjectId, setNewProjectId] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedProjectForRequest, setSelectedProjectForRequest] = useState<Project | null>(null);
  const [showRequestsList, setShowRequestsList] = useState<string | null>(null);
  const [showPhotoUpload, setShowPhotoUpload] = useState<string | null>(null);

  useEffect(() => {
    loadEmployeeData();
  }, [employee.id]);

  async function loadEmployeeData() {
    try {
      const { data: assignedProjects } = await supabase
        .from('project_assignments')
        .select('projects(*)')
        .eq('employee_id', employee.id);

      if (assignedProjects) {
        setProjects(assignedProjects.map(ap => ap.projects).filter(Boolean) as Project[]);
      }

      const { data: activeEntry } = await supabase
        .from('time_entries')
        .select('*')
        .eq('employee_id', employee.id)
        .is('clock_out', null)
        .maybeSingle();

      setActiveTimeEntry(activeEntry);

      if (activeEntry?.project_id) {
        setSelectedProject(activeEntry.project_id);
      }

      const today = new Date().toISOString().split('T')[0];
      const { data: todayEntries } = await supabase
        .from('time_entries')
        .select('duration_hours')
        .eq('employee_id', employee.id)
        .gte('clock_in', today)
        .not('duration_hours', 'is', null);

      const total = todayEntries?.reduce((sum, entry) => sum + (entry.duration_hours || 0), 0) || 0;
      setTodayHours(total);
    } catch (error) {
      console.error('Error loading employee data:', error);
    }
  }

  async function clockIn() {
    if (!selectedProject) {
      alert('Please select a project');
      return;
    }

    try {
      const { error } = await supabase.from('time_entries').insert({
        employee_id: employee.id,
        project_id: selectedProject,
        clock_in: new Date().toISOString(),
        hourly_rate: employee.hourly_rate,
      });

      if (error) throw error;
      loadEmployeeData();
    } catch (error) {
      console.error('Error clocking in:', error);
      alert('Failed to clock in');
    }
  }

  async function clockOut() {
    if (!activeTimeEntry) return;

    try {
      const clockOutTime = new Date();
      const clockInTime = new Date(activeTimeEntry.clock_in);
      const durationMs = clockOutTime.getTime() - clockInTime.getTime();
      const durationHours = durationMs / (1000 * 60 * 60);
      const laborCost = durationHours * (activeTimeEntry.hourly_rate || 0);

      const { error } = await supabase
        .from('time_entries')
        .update({
          clock_out: clockOutTime.toISOString(),
          duration_hours: durationHours,
          labor_cost: laborCost,
        })
        .eq('id', activeTimeEntry.id);

      if (error) throw error;
      loadEmployeeData();
    } catch (error) {
      console.error('Error clocking out:', error);
      alert('Failed to clock out');
    }
  }

  async function switchProject() {
    if (!activeTimeEntry || !newProjectId) return;

    try {
      const clockOutTime = new Date();
      const clockInTime = new Date(activeTimeEntry.clock_in);
      const durationMs = clockOutTime.getTime() - clockInTime.getTime();
      const durationHours = durationMs / (1000 * 60 * 60);
      const laborCost = durationHours * (activeTimeEntry.hourly_rate || 0);

      await supabase
        .from('time_entries')
        .update({
          clock_out: clockOutTime.toISOString(),
          duration_hours: durationHours,
          labor_cost: laborCost,
        })
        .eq('id', activeTimeEntry.id);

      await supabase.from('time_entries').insert({
        employee_id: employee.id,
        project_id: newProjectId,
        clock_in: clockOutTime.toISOString(),
        hourly_rate: employee.hourly_rate,
      });

      setSwitchingProject(false);
      setNewProjectId('');
      loadEmployeeData();
    } catch (error) {
      console.error('Error switching project:', error);
      alert('Failed to switch project');
    }
  }

  function formatTime(date: Date) {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  function getCurrentDuration() {
    if (!activeTimeEntry) return '0:00';

    const now = new Date();
    const start = new Date(activeTimeEntry.clock_in);
    const diff = now.getTime() - start.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  }

  return (
    <div className="min-h-screen bg-neutral-950">
      <div className="bg-neutral-900 border-b border-neutral-800 shadow-lg">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{employee.name}</h1>
              <p className="text-sm text-gray-400">{employee.role}</p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                to="/admin"
                className="text-gray-400 hover:text-white transition-colors text-sm"
              >
                Admin Panel
              </Link>
              <button
                onClick={onLogout}
                className="flex items-center gap-2 px-4 py-2 bg-neutral-800 text-gray-300 rounded-lg hover:bg-neutral-700 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <Clock className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-semibold text-white">Time Clock</h2>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-neutral-800 rounded-lg p-4">
              <p className="text-sm text-gray-400 mb-1">Today's Hours</p>
              <p className="text-2xl font-bold text-white">{todayHours.toFixed(2)}</p>
            </div>
            <div className="bg-neutral-800 rounded-lg p-4">
              <p className="text-sm text-gray-400 mb-1">Status</p>
              <p className={`text-2xl font-bold ${activeTimeEntry ? 'text-green-500' : 'text-gray-500'}`}>
                {activeTimeEntry ? 'Clocked In' : 'Clocked Out'}
              </p>
            </div>
          </div>

          {activeTimeEntry ? (
            <div className="space-y-4">
              <div className="bg-green-900/20 border border-green-800 rounded-lg p-4">
                <p className="text-sm text-gray-400 mb-2">Currently working on</p>
                <p className="text-lg font-semibold text-white mb-1">
                  {projects.find(p => p.id === activeTimeEntry.project_id)?.name}
                </p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm text-gray-400">
                    Started at {formatTime(new Date(activeTimeEntry.clock_in))}
                  </span>
                  <span className="text-lg font-mono text-green-400">
                    {getCurrentDuration()}
                  </span>
                </div>
              </div>

              {switchingProject ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Switch to Project
                    </label>
                    <select
                      value={newProjectId}
                      onChange={(e) => setNewProjectId(e.target.value)}
                      className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    >
                      <option value="">Choose a project...</option>
                      {projects.filter(p => p.status === 'active' && p.id !== activeTimeEntry.project_id).map(project => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setSwitchingProject(false);
                        setNewProjectId('');
                      }}
                      className="flex-1 px-4 py-3 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={switchProject}
                      disabled={!newProjectId}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Switch
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setSwitchingProject(true)}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Switch Project
                  </button>
                  <button
                    onClick={clockOut}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                  >
                    <Square className="w-4 h-4" />
                    Clock Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Select Project
                </label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                >
                  <option value="">Choose a project...</option>
                  {projects.filter(p => p.status === 'active').map(project => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={clockIn}
                disabled={!selectedProject}
                className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-5 h-5" />
                Clock In
              </button>
            </div>
          )}
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <DollarSign className="w-6 h-6 text-red-500" />
            <h2 className="text-xl font-semibold text-white">Time & Materials Jobs</h2>
          </div>
          <p className="text-gray-400 mb-4">Clock into quick T&M jobs with materials and photos</p>
          <button
            onClick={onNavigateToTM}
            className="w-full px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            Start T&M Job
          </button>
        </div>

        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Your Projects</h3>
          {projects.length === 0 ? (
            <p className="text-gray-400">No projects assigned</p>
          ) : (
            <div className="space-y-3">
              {projects.map(project => (
                <div
                  key={project.id}
                  className="bg-neutral-800 border border-neutral-700 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-medium text-white">{project.name}</h4>
                      {project.company_name && (
                        <p className="text-sm text-gray-400 mt-1">Company: {project.company_name}</p>
                      )}
                      {project.description && (
                        <p className="text-sm text-gray-400 mt-1">{project.description}</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      project.status === 'active'
                        ? 'bg-green-900/30 text-green-400 border border-green-800'
                        : 'bg-neutral-700 text-gray-300'
                    }`}>
                      {project.status}
                    </span>
                  </div>

                  {!project.is_tm_job && (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => {
                            setSelectedProjectForRequest(project);
                            setShowRequestModal(true);
                          }}
                          className="flex items-center justify-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                        >
                          <Package className="w-4 h-4" />
                          Materials
                        </button>
                        <button
                          onClick={() => setShowRequestsList(showRequestsList === project.id ? null : project.id)}
                          className="flex items-center justify-center gap-2 px-3 py-2 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors text-sm font-medium"
                        >
                          {showRequestsList === project.id ? 'Hide' : 'View'} Requests
                        </button>
                        <button
                          onClick={() => setShowPhotoUpload(showPhotoUpload === project.id ? null : project.id)}
                          className="flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                        >
                          <Camera className="w-4 h-4" />
                          Photos
                        </button>
                      </div>

                      {showRequestsList === project.id && (
                        <div className="mt-4 pt-4 border-t border-neutral-700">
                          <MaterialRequestsList employee={employee} project={project} />
                        </div>
                      )}

                      {showPhotoUpload === project.id && (
                        <div className="mt-4 pt-4 border-t border-neutral-700">
                          <h5 className="text-sm font-medium text-white mb-3">Upload Project Photos</h5>
                          <ProjectPhotoUpload
                            employee={employee}
                            project={project}
                            onPhotoUploaded={() => loadEmployeeData()}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showRequestModal && selectedProjectForRequest && (
        <RequestMaterialModal
          employee={employee}
          project={selectedProjectForRequest}
          onClose={() => {
            setShowRequestModal(false);
            setSelectedProjectForRequest(null);
          }}
          onSubmit={() => {
            loadEmployeeData();
          }}
        />
      )}
    </div>
  );
}
