import { useState, useEffect } from 'react';
import { supabase, type ProjectWithAssignments, type Employee } from '../lib/supabase';
import { Briefcase, Search, Plus, Edit2, Trash2, Users, Camera } from 'lucide-react';
import { AddProjectModal } from './AddProjectModal';

type ProjectPhoto = {
  id: string;
  photo_url: string;
  caption: string | null;
  created_at: string;
  employee_id: string;
  employees?: {
    name: string;
  };
};

type ProjectListProps = {
  onUpdate?: () => void;
};

export function ProjectList({ onUpdate }: ProjectListProps) {
  const [projects, setProjects] = useState<ProjectWithAssignments[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'on_hold'>('all');
  const [showAddProject, setShowAddProject] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectWithAssignments | null>(null);
  const [projectPhotos, setProjectPhotos] = useState<Record<string, ProjectPhoto[]>>({});
  const [expandedPhotos, setExpandedPhotos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          project_assignments (
            employee_id,
            employees (*)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProjects(data || []);

      if (data) {
        for (const project of data) {
          loadProjectPhotos(project.id);
        }
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadProjectPhotos(projectId: string) {
    try {
      const { data, error } = await supabase
        .from('project_photos')
        .select(`
          *,
          employees (name)
        `)
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProjectPhotos(prev => ({
        ...prev,
        [projectId]: data || []
      }));
    } catch (error) {
      console.error('Error loading project photos:', error);
    }
  }

  async function deleteProject(id: string) {
    if (!confirm('Are you sure you want to delete this project? This will also remove all employee assignments.')) {
      return;
    }

    try {
      const { error } = await supabase.from('projects').delete().eq('id', id);

      if (error) throw error;
      loadProjects();
      onUpdate?.();
    } catch (error) {
      console.error('Error deleting project:', error);
    }
  }

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  function getStatusColor(status: string) {
    switch (status) {
      case 'active':
        return 'bg-red-600 text-white';
      case 'completed':
        return 'bg-neutral-700 text-gray-300';
      case 'on_hold':
        return 'bg-red-900/40 text-red-300 border border-red-800';
      default:
        return 'bg-neutral-700 text-gray-300';
    }
  }

  function formatDate(dateString: string | null) {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  return (
    <div className="space-y-8">
      <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold text-white">Project Management</h2>
          <button
            onClick={() => {
              setEditingProject(null);
              setShowAddProject(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg"
          >
            <Plus className="w-5 h-5" />
            Add Project
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-neutral-900 border border-neutral-700 text-white placeholder-gray-400 rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-4 py-3 bg-neutral-900 border border-neutral-700 text-white rounded-lg focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-colors"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="on_hold">On Hold</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-400">Loading projects...</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-12">
            <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">No projects found</p>
            <button
              onClick={() => setShowAddProject(true)}
              className="text-red-500 hover:text-red-400 font-medium transition-colors"
            >
              Create your first project
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-neutral-900 border border-neutral-700 rounded-xl p-6 hover:border-red-600 transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold text-white">{project.name}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                        {project.status.replace('_', ' ')}
                      </span>
                    </div>
                    {project.company_name && (
                      <p className="text-gray-400 text-sm mb-2">Company: {project.company_name}</p>
                    )}
                    {project.description && (
                      <p className="text-gray-300 text-sm mb-4">{project.description}</p>
                    )}
                    <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                      <span>Start: {formatDate(project.start_date)}</span>
                      <span>End: {formatDate(project.end_date)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingProject(project);
                        setShowAddProject(true);
                      }}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-neutral-800 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => deleteProject(project.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-neutral-800 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-neutral-700">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-300">
                      Assigned Employees ({project.project_assignments?.length || 0})
                    </span>
                  </div>
                  {project.project_assignments && project.project_assignments.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {project.project_assignments.map((assignment) => (
                        <div
                          key={assignment.employee_id}
                          className="px-3 py-1.5 bg-red-900/30 border border-red-800 rounded-lg text-sm text-red-400"
                        >
                          {assignment.employees.name}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No employees assigned yet</p>
                  )}
                </div>

                {projectPhotos[project.id] && projectPhotos[project.id].length > 0 && (
                  <div className="mt-4 pt-4 border-t border-neutral-700">
                    <button
                      onClick={() => setExpandedPhotos(prev => ({
                        ...prev,
                        [project.id]: !prev[project.id]
                      }))}
                      className="flex items-center gap-2 mb-3 text-sm font-medium text-gray-300 hover:text-white transition-colors"
                    >
                      <Camera className="w-4 h-4 text-gray-400" />
                      <span>Project Photos ({projectPhotos[project.id].length})</span>
                      <span className="text-gray-500">{expandedPhotos[project.id] ? '▼' : '▶'}</span>
                    </button>

                    {expandedPhotos[project.id] && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {projectPhotos[project.id].map((photo) => (
                          <div key={photo.id} className="group relative">
                            <img
                              src={photo.photo_url}
                              alt={photo.caption || 'Project photo'}
                              className="w-full h-32 object-cover rounded-lg border border-neutral-700 group-hover:border-red-600 transition-colors cursor-pointer"
                              onClick={() => window.open(photo.photo_url, '_blank')}
                            />
                            <div className="mt-1">
                              {photo.caption && (
                                <p className="text-xs text-gray-400 line-clamp-2">{photo.caption}</p>
                              )}
                              <p className="text-xs text-gray-500">
                                By {photo.employees?.name || 'Unknown'} - {new Date(photo.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddProject && (
        <AddProjectModal
          project={editingProject}
          onClose={() => {
            setShowAddProject(false);
            setEditingProject(null);
          }}
          onSuccess={() => {
            setShowAddProject(false);
            setEditingProject(null);
            loadProjects();
            onUpdate?.();
          }}
        />
      )}
    </div>
  );
}
