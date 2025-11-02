import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { EmployeeLogin } from './components/EmployeeLogin';
import { EmployeeDashboard } from './components/EmployeeDashboard';
import { TimeAndMaterialsJob } from './components/TimeAndMaterialsJob';
import { supabase, type Employee } from './lib/supabase';

function App() {
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [showTMPage, setShowTMPage] = useState(false);
  const [hasProjects, setHasProjects] = useState(true);
  const [checkingProjects, setCheckingProjects] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  useEffect(() => {
    if (currentEmployee) {
      checkEmployeeProjects();
    }
  }, [currentEmployee]);

  async function checkEmployeeProjects() {
    if (!currentEmployee) return;

    setCheckingProjects(true);
    try {
      const { data } = await supabase
        .from('project_assignments')
        .select('id')
        .eq('employee_id', currentEmployee.id);

      const hasAssignedProjects = data && data.length > 0;
      setHasProjects(hasAssignedProjects);

      if (!hasAssignedProjects) {
        setShowTMPage(true);
      }
    } catch (error) {
      console.error('Error checking projects:', error);
    } finally {
      setCheckingProjects(false);
    }
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/admin"
          element={
            isAdminAuthenticated ? (
              <AdminDashboard />
            ) : (
              <AdminLogin onLogin={() => setIsAdminAuthenticated(true)} />
            )
          }
        />
        <Route
          path="/employee"
          element={
            currentEmployee ? (
              checkingProjects ? (
                <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
                  <div className="text-center">
                    <div className="inline-block w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                    <p className="mt-4 text-gray-400">Loading...</p>
                  </div>
                </div>
              ) : showTMPage ? (
                <TimeAndMaterialsJob
                  employee={currentEmployee}
                  onBack={() => {
                    if (hasProjects) {
                      setShowTMPage(false);
                    }
                  }}
                />
              ) : (
                <EmployeeDashboard
                  employee={currentEmployee}
                  onLogout={() => {
                    setCurrentEmployee(null);
                    setShowTMPage(false);
                  }}
                  onNavigateToTM={() => setShowTMPage(true)}
                />
              )
            ) : (
              <EmployeeLogin onLogin={setCurrentEmployee} />
            )
          }
        />
        <Route path="/" element={<Navigate to="/employee" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
