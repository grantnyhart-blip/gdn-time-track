import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Clock, Users, TrendingUp, Briefcase, DollarSign, Package, ArrowLeft } from 'lucide-react';
import { EmployeeList } from './EmployeeList';
import { ProjectList } from './ProjectList';
import { TimeAndMaterials } from './TimeAndMaterials';
import { MaterialRequests } from './MaterialRequests';
import { JobRatesManagement } from './JobRatesManagement';
import { AddEmployeeModal } from './AddEmployeeModal';

type DashboardStats = {
  totalEmployees: number;
  totalProjects: number;
  activeProjects: number;
  totalTMHours: number;
  totalProjectHours: number;
};

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalEmployees: 0,
    totalProjects: 0,
    activeProjects: 0,
    totalTMHours: 0,
    totalProjectHours: 0,
  });
  const [activeTab, setActiveTab] = useState<'overview' | 'employees' | 'projects' | 'time-materials' | 'requests' | 'job-rates'>('overview');
  const [showAddEmployee, setShowAddEmployee] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const [employeesRes, projectsRes, activeProjectsRes, tmHoursRes, projectHoursRes] = await Promise.all([
        supabase.from('employees').select('id', { count: 'exact', head: true }),
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('time_entries').select('duration_hours').eq('is_tm_job', true),
        supabase.from('time_entries').select('duration_hours').eq('is_tm_job', false),
      ]);

      const totalTMHours = tmHoursRes.data?.reduce((sum, entry) => sum + (entry.duration_hours || 0), 0) || 0;
      const totalProjectHours = projectHoursRes.data?.reduce((sum, entry) => sum + (entry.duration_hours || 0), 0) || 0;

      setStats({
        totalEmployees: employeesRes.count || 0,
        totalProjects: projectsRes.count || 0,
        activeProjects: activeProjectsRes.count || 0,
        totalTMHours: Math.round(totalTMHours * 10) / 10,
        totalProjectHours: Math.round(totalProjectHours * 10) / 10,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-900">
      <header className="bg-black border-b border-red-900">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="w-10 h-10 text-red-600" />
              <h1 className="text-3xl font-bold text-white">GDN Industrial Services</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-gray-400">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
              <Link
                to="/employee"
                className="flex items-center gap-2 px-4 py-2 bg-neutral-800 text-gray-300 rounded-lg hover:bg-neutral-700 transition-colors border border-neutral-700"
              >
                <ArrowLeft className="w-4 h-4" />
                Employee Portal
              </Link>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-black border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
          <div className="flex gap-12">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-5 px-3 border-b-2 font-medium text-base transition-colors ${
                activeTab === 'overview'
                  ? 'border-red-600 text-red-500'
                  : 'border-transparent text-gray-300 hover:text-gray-100'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('employees')}
              className={`py-5 px-3 border-b-2 font-medium text-base transition-colors ${
                activeTab === 'employees'
                  ? 'border-red-600 text-red-500'
                  : 'border-transparent text-gray-300 hover:text-gray-100'
              }`}
            >
              Employees
            </button>
            <button
              onClick={() => setActiveTab('projects')}
              className={`py-5 px-3 border-b-2 font-medium text-base transition-colors ${
                activeTab === 'projects'
                  ? 'border-red-600 text-red-500'
                  : 'border-transparent text-gray-300 hover:text-gray-100'
              }`}
            >
              Projects
            </button>
            <button
              onClick={() => setActiveTab('time-materials')}
              className={`py-5 px-3 border-b-2 font-medium text-base transition-colors ${
                activeTab === 'time-materials'
                  ? 'border-red-600 text-red-500'
                  : 'border-transparent text-gray-300 hover:text-gray-100'
              }`}
            >
              Time & Materials
            </button>
            <button
              onClick={() => setActiveTab('requests')}
              className={`py-5 px-3 border-b-2 font-medium text-base transition-colors ${
                activeTab === 'requests'
                  ? 'border-red-600 text-red-500'
                  : 'border-transparent text-gray-300 hover:text-gray-100'
              }`}
            >
              Material Requests
            </button>
            <button
              onClick={() => setActiveTab('job-rates')}
              className={`py-5 px-3 border-b-2 font-medium text-base transition-colors ${
                activeTab === 'job-rates'
                  ? 'border-red-600 text-red-500'
                  : 'border-transparent text-gray-300 hover:text-gray-100'
              }`}
            >
              Job Rates
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 py-10">
        {activeTab === 'requests' && <MaterialRequests />}
        {activeTab === 'job-rates' && <JobRatesManagement />}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <StatCard
                icon={<Users className="w-6 h-6" />}
                title="Total Employees"
                value={stats.totalEmployees}
                iconBg="bg-red-900"
                iconColor="text-red-600"
              />
              <StatCard
                icon={<Clock className="w-6 h-6" />}
                title="Total T&M Hours"
                value={stats.totalTMHours}
                iconBg="bg-red-900"
                iconColor="text-white"
              />
              <StatCard
                icon={<Briefcase className="w-6 h-6" />}
                title="Total Projects"
                value={stats.totalProjects}
                iconBg="bg-red-900"
                iconColor="text-red-600"
              />
              <StatCard
                icon={<TrendingUp className="w-6 h-6" />}
                title="Total Project Hours"
                value={stats.totalProjectHours}
                iconBg="bg-red-900"
                iconColor="text-white"
              />
            </div>

            <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8">
              <h2 className="text-xl font-semibold text-white mb-6">Quick Actions</h2>
              <div className="flex gap-6">
                <button
                  onClick={() => setShowAddEmployee(true)}
                  className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-lg"
                >
                  Add New Employee
                </button>
                <button
                  onClick={() => setActiveTab('projects')}
                  className="px-6 py-3 bg-neutral-700 text-white rounded-lg hover:bg-neutral-600 transition-colors font-medium shadow-lg"
                >
                  View All Projects
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'employees' && (
          <EmployeeList onAddEmployee={() => setShowAddEmployee(true)} onUpdate={loadStats} />
        )}

        {activeTab === 'projects' && <ProjectList onUpdate={loadStats} />}

        {activeTab === 'time-materials' && <TimeAndMaterials />}
      </main>

      {showAddEmployee && (
        <AddEmployeeModal
          onClose={() => setShowAddEmployee(false)}
          onSuccess={() => {
            setShowAddEmployee(false);
            loadStats();
          }}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  title,
  value,
  iconBg,
  iconColor,
}: {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="bg-neutral-800 rounded-xl shadow-lg border border-neutral-700 p-8 hover:border-neutral-600 transition-colors">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-400 mb-3">{title}</p>
          <p className="text-4xl font-bold text-white">{value}</p>
        </div>
        <div className={`${iconBg} ${iconColor} p-4 rounded-xl shadow-md`}>{icon}</div>
      </div>
    </div>
  );
}
