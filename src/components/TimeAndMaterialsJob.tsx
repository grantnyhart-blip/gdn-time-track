import { useState, useEffect } from 'react';
import { supabase, type Employee, type Project, type TimeEntry, type JobRate } from '../lib/supabase';
import { Clock, DollarSign, Camera, ArrowLeft, Play, Square, Plus, X } from 'lucide-react';

type TimeAndMaterialsJobProps = {
  employee: Employee;
  onBack: () => void;
};

type TMaterial = {
  description: string;
  quantity: number;
  unitCost: number;
};

export function TimeAndMaterialsJob({ employee, onBack }: TimeAndMaterialsJobProps) {
  const [jobDescription, setJobDescription] = useState('');
  const [jobType, setJobType] = useState('');
  const [jobRates, setJobRates] = useState<JobRate[]>([]);
  const [materials, setMaterials] = useState<TMaterial[]>([]);
  const [newMaterial, setNewMaterial] = useState({ description: '', quantity: 1, unitCost: 0 });
  const [photos, setPhotos] = useState<string[]>([]);
  const [activeTimeEntry, setActiveTimeEntry] = useState<TimeEntry | null>(null);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasAssignedProjects, setHasAssignedProjects] = useState(true);

  useEffect(() => {
    checkActiveTimeEntry();
    checkForAssignedProjects();
    loadJobRates();
  }, []);

  async function loadJobRates() {
    const { data } = await supabase
      .from('job_rates')
      .select('*')
      .order('job_type');

    if (data) {
      setJobRates(data);
    }
  }

  async function checkForAssignedProjects() {
    const { data } = await supabase
      .from('project_assignments')
      .select('id')
      .eq('employee_id', employee.id);

    setHasAssignedProjects(data && data.length > 0);
  }

  async function checkActiveTimeEntry() {
    const { data: activeEntry } = await supabase
      .from('time_entries')
      .select('*')
      .eq('employee_id', employee.id)
      .is('clock_out', null)
      .maybeSingle();

    setActiveTimeEntry(activeEntry);

    if (activeEntry?.project_id) {
      const { data: project } = await supabase
        .from('projects')
        .select('*')
        .eq('id', activeEntry.project_id)
        .maybeSingle();

      setCurrentProject(project);
      if (project?.description) {
        setJobDescription(project.description);
      }
    }
  }

  async function getGeolocation(): Promise<{ latitude: number; longitude: number } | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser');
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.warn('Geolocation error:', error);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }

  async function startTMJob() {
    if (!jobDescription.trim()) {
      alert('Please enter a job description');
      return;
    }

    if (!jobType) {
      alert('Please select a job type');
      return;
    }

    setLoading(true);

    try {
      const location = await getGeolocation();

      const { data: project, error: projectError } = await supabase
        .from('projects')
        .insert({
          name: `T&M - ${jobDescription.substring(0, 50)}`,
          description: jobDescription,
          status: 'active',
          is_tm_job: true,
        })
        .select()
        .single();

      if (projectError) throw projectError;

      await supabase.from('project_assignments').insert({
        project_id: project.id,
        employee_id: employee.id,
      });

      const selectedRate = jobRates.find(r => r.job_type === jobType);
      const billingRate = selectedRate?.hourly_rate || employee.hourly_rate || 0;

      const { error: timeError } = await supabase.from('time_entries').insert({
        employee_id: employee.id,
        project_id: project.id,
        clock_in: new Date().toISOString(),
        hourly_rate: billingRate,
        job_type: jobType,
        is_tm_job: true,
        clock_in_latitude: location?.latitude || null,
        clock_in_longitude: location?.longitude || null,
      });

      if (timeError) throw timeError;

      for (const material of materials) {
        await supabase.from('materials').insert({
          project_id: project.id,
          employee_id: employee.id,
          description: material.description,
          quantity: material.quantity,
          unit_cost: material.unitCost,
          date_used: new Date().toISOString().split('T')[0],
          is_billed: false,
          is_tm_job: true,
        });
      }

      checkActiveTimeEntry();
    } catch (error) {
      console.error('Error starting T&M job:', error);
      alert('Failed to start T&M job');
    } finally {
      setLoading(false);
    }
  }

  async function stopTMJob() {
    if (!activeTimeEntry) return;

    setLoading(true);

    try {
      const location = await getGeolocation();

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
          clock_out_latitude: location?.latitude || null,
          clock_out_longitude: location?.longitude || null,
        })
        .eq('id', activeTimeEntry.id);

      if (error) throw error;

      setActiveTimeEntry(null);
      setCurrentProject(null);
      setJobDescription('');
      setMaterials([]);
      setPhotos([]);
    } catch (error) {
      console.error('Error stopping T&M job:', error);
      alert('Failed to stop T&M job');
    } finally {
      setLoading(false);
    }
  }

  async function addMaterial() {
    if (!newMaterial.description.trim()) {
      alert('Please enter material description');
      return;
    }

    if (activeTimeEntry && currentProject) {
      try {
        await supabase.from('materials').insert({
          project_id: currentProject.id,
          employee_id: employee.id,
          description: newMaterial.description,
          quantity: newMaterial.quantity,
          unit_cost: newMaterial.unitCost,
          date_used: new Date().toISOString().split('T')[0],
          is_billed: false,
          is_tm_job: true,
        });
      } catch (error) {
        console.error('Error adding material:', error);
        alert('Failed to add material');
        return;
      }
    }

    setMaterials([...materials, { ...newMaterial }]);
    setNewMaterial({ description: '', quantity: 1, unitCost: 0 });
  }

  function removeMaterial(index: number) {
    setMaterials(materials.filter((_, i) => i !== index));
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotos([...photos, reader.result as string]);
    };
    reader.readAsDataURL(file);
  }

  function removePhoto(index: number) {
    setPhotos(photos.filter((_, i) => i !== index));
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

  const totalMaterialsCost = materials.reduce((sum, m) => sum + (m.quantity * m.unitCost), 0);

  return (
    <div className="min-h-screen bg-neutral-950">
      <div className="bg-neutral-900 border-b border-neutral-800 shadow-lg">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {hasAssignedProjects && (
                <button
                  onClick={onBack}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
              )}
              <div>
                <h1 className="text-2xl font-bold text-white">Time & Materials Job</h1>
                <p className="text-sm text-gray-400">{employee.name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {activeTimeEntry ? (
          <div className="space-y-6">
            <div className="bg-green-900/20 border border-green-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-6 h-6 text-green-500" />
                  <h2 className="text-xl font-semibold text-white">Job In Progress</h2>
                </div>
                <span className="text-2xl font-mono text-green-400">
                  {getCurrentDuration()}
                </span>
              </div>
              <p className="text-white text-lg mb-2">{currentProject?.name}</p>
              <p className="text-gray-400">{currentProject?.description}</p>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Add Materials Used</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Material Description
                  </label>
                  <input
                    type="text"
                    value={newMaterial.description}
                    onChange={(e) => setNewMaterial({ ...newMaterial, description: e.target.value })}
                    className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    placeholder="2x4 lumber, paint, screws, etc."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Quantity
                    </label>
                    <input
                      type="number"
                      value={newMaterial.quantity}
                      onChange={(e) => setNewMaterial({ ...newMaterial, quantity: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Unit Cost ($)
                    </label>
                    <input
                      type="number"
                      value={newMaterial.unitCost}
                      onChange={(e) => setNewMaterial({ ...newMaterial, unitCost: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    />
                  </div>
                </div>

                <button
                  onClick={addMaterial}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <Plus className="w-5 h-5" />
                  Add Material
                </button>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Photos</h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                {photos.map((photo, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={photo}
                      alt={`Photo ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <button
                      onClick={() => removePhoto(index)}
                      className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors cursor-pointer font-medium">
                <Camera className="w-5 h-5" />
                Add Photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <button
              onClick={stopTMJob}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold text-lg disabled:opacity-50"
            >
              <Square className="w-5 h-5" />
              Complete Job & Clock Out
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Start New T&M Job</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Job Type *
                  </label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                  >
                    <option value="">Select job type...</option>
                    {jobRates.map(rate => (
                      <option key={rate.job_type} value={rate.job_type}>
                        {rate.job_type.charAt(0).toUpperCase() + rate.job_type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Job Description *
                  </label>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    placeholder="Describe the work to be done..."
                  />
                </div>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Materials</h3>
                <span className="text-xl font-bold text-red-500">${totalMaterialsCost.toFixed(2)}</span>
              </div>

              {materials.length > 0 && (
                <div className="space-y-2 mb-4 max-h-[300px] overflow-y-auto">
                  {materials.map((material, index) => (
                    <div key={index} className="flex items-center justify-between bg-neutral-800 border border-neutral-700 rounded-lg p-3">
                      <div className="flex-1">
                        <p className="text-white font-medium">{material.description}</p>
                        <p className="text-sm text-gray-400">
                          {material.quantity} × ${material.unitCost.toFixed(2)} = ${(material.quantity * material.unitCost).toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => removeMaterial(index)}
                        className="text-red-500 hover:text-red-400 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Material Description
                  </label>
                  <input
                    type="text"
                    value={newMaterial.description}
                    onChange={(e) => setNewMaterial({ ...newMaterial, description: e.target.value })}
                    className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    placeholder="2x4 lumber, paint, screws, etc."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Quantity
                    </label>
                    <input
                      type="number"
                      value={newMaterial.quantity}
                      onChange={(e) => setNewMaterial({ ...newMaterial, quantity: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Unit Cost ($)
                    </label>
                    <input
                      type="number"
                      value={newMaterial.unitCost}
                      onChange={(e) => setNewMaterial({ ...newMaterial, unitCost: parseFloat(e.target.value) || 0 })}
                      step="0.01"
                      min="0"
                      className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600"
                    />
                  </div>
                </div>

                <button
                  onClick={addMaterial}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <Plus className="w-5 h-5" />
                  Add Material
                </button>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Photos</h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                {photos.map((photo, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={photo}
                      alt={`Photo ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <button
                      onClick={() => removePhoto(index)}
                      className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <label className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors cursor-pointer font-medium">
                <Camera className="w-5 h-5" />
                Add Photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <button
              onClick={startTMJob}
              disabled={loading || !jobDescription.trim() || !jobType}
              className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-5 h-5" />
              Start Job & Clock In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
