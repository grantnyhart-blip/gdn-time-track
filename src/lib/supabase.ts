import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Employee = {
  id: string;
  name: string;
  email: string;
  pin: string;
  is_active: boolean;
  created_at: string;
  hourly_rate?: number;
  role?: string;
};

export type TimeEntry = {
  id: string;
  employee_id: string;
  project_id: string | null;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
  duration_hours?: number | null;
  hourly_rate: number;
  labor_cost: number | null;
  is_billed: boolean;
  billed_at: string | null;
  notes: string | null;
  job_type?: string | null;
  created_at: string;
};

export type JobRate = {
  id: string;
  job_type: string;
  hourly_rate: number;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type TimeEntryWithEmployee = TimeEntry & {
  employee: Employee;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'on_hold';
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  company_name: string | null;
  is_tm_job?: boolean;
};

export type ProjectAssignment = {
  id: string;
  project_id: string;
  employee_id: string;
  assigned_at: string;
};

export type ProjectWithAssignments = Project & {
  project_assignments: Array<{
    employee_id: string;
    employees: Employee;
  }>;
};

export type Material = {
  id: string;
  project_id: string;
  employee_id: string;
  description: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  date_used: string;
  is_billed: boolean;
  billed_at: string | null;
  created_at: string;
};

export type MaterialWithDetails = Material & {
  projects: Project;
  employees: Employee;
};

export type BillingAcknowledgment = {
  id: string;
  project_id: string;
  bill_date: string;
  total_hours: number;
  total_labor_cost: number;
  total_materials_cost: number;
  total_amount: number;
  notes: string | null;
  acknowledged: boolean;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  created_at: string;
};

export type BillingWithProject = BillingAcknowledgment & {
  projects: Project;
};

export type MaterialRequest = {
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
  created_at: string;
};

export type MaterialRequestWithDetails = MaterialRequest & {
  employees: Employee;
  projects: Project;
};

export type Photo = {
  id: string;
  employee_id: string;
  project_id: string;
  material_id: string | null;
  photo_url: string;
  photo_type: 'progress' | 'problem' | 'material' | 'other';
  description: string | null;
  uploaded_at: string;
  created_at: string;
};

export type PhotoWithDetails = Photo & {
  employees: Employee;
  projects: Project;
};
