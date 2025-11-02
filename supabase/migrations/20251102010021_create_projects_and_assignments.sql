/*
  # Projects and Employee Assignments Schema

  1. New Tables
    - `projects`
      - `id` (uuid, primary key)
      - `name` (text, required) - Project name
      - `description` (text, nullable) - Project description
      - `status` (text) - active, completed, on_hold
      - `start_date` (date, nullable) - Project start date
      - `end_date` (date, nullable) - Project end date
      - `created_at` (timestamptz) - When project was created
    
    - `project_assignments`
      - `id` (uuid, primary key)
      - `project_id` (uuid, foreign key to projects)
      - `employee_id` (uuid, foreign key to employees)
      - `assigned_at` (timestamptz) - When employee was assigned
      - Unique constraint on (project_id, employee_id)

  2. Changes to Existing Tables
    - Add `project_id` to `time_entries` table
    - Employees can now clock in/out for specific projects

  3. Security
    - Enable RLS on both new tables
    - Admin policies for full access

  4. Important Notes
    - Projects can have multiple employees assigned
    - Employees can be assigned to multiple projects
    - Time entries can be linked to projects for tracking
*/

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'completed', 'on_hold')),
  start_date date,
  end_date date,
  created_at timestamptz DEFAULT now()
);

-- Create project_assignments junction table
CREATE TABLE IF NOT EXISTS project_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  assigned_at timestamptz DEFAULT now(),
  UNIQUE(project_id, employee_id)
);

-- Add project_id to time_entries if needed
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'project_id'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN project_id uuid REFERENCES projects(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_project_assignments_project_id ON project_assignments(project_id);
CREATE INDEX IF NOT EXISTS idx_project_assignments_employee_id ON project_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_project_id ON time_entries(project_id);

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_assignments ENABLE ROW LEVEL SECURITY;

-- Projects table policies
CREATE POLICY "Admins can view all projects"
  ON projects FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can insert projects"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can update projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  )
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can delete projects"
  ON projects FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

-- Project assignments table policies
CREATE POLICY "Admins can view all assignments"
  ON project_assignments FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can insert assignments"
  ON project_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can update assignments"
  ON project_assignments FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  )
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can delete assignments"
  ON project_assignments FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );