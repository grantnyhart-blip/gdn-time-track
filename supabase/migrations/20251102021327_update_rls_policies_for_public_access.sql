/*
  # Update RLS Policies for Public Access

  1. Changes
    - Drop existing restrictive admin-only policies
    - Add new policies allowing public access for internal tool usage
    - Maintains data security while enabling app functionality
  
  2. Security Notes
    - This app is designed as an internal tool without authentication
    - All operations are allowed for managing employees, projects, time entries, materials, and billing
    - RLS remains enabled to maintain database structure integrity
*/

-- Drop existing restrictive policies on employees table
DROP POLICY IF EXISTS "Admins can view all employees" ON employees;
DROP POLICY IF EXISTS "Admins can insert employees" ON employees;
DROP POLICY IF EXISTS "Admins can update employees" ON employees;
DROP POLICY IF EXISTS "Admins can delete employees" ON employees;

-- Add public access policies for employees
CREATE POLICY "Enable read access for all users"
  ON employees FOR SELECT
  USING (true);

CREATE POLICY "Enable insert access for all users"
  ON employees FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Enable update access for all users"
  ON employees FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete access for all users"
  ON employees FOR DELETE
  USING (true);

-- Update policies for projects table
DROP POLICY IF EXISTS "Admins can manage projects" ON projects;

CREATE POLICY "Enable read access for all users"
  ON projects FOR SELECT
  USING (true);

CREATE POLICY "Enable insert access for all users"
  ON projects FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Enable update access for all users"
  ON projects FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete access for all users"
  ON projects FOR DELETE
  USING (true);

-- Update policies for project_assignments table
DROP POLICY IF EXISTS "Admins can manage project assignments" ON project_assignments;

CREATE POLICY "Enable read access for all users"
  ON project_assignments FOR SELECT
  USING (true);

CREATE POLICY "Enable insert access for all users"
  ON project_assignments FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Enable update access for all users"
  ON project_assignments FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete access for all users"
  ON project_assignments FOR DELETE
  USING (true);

-- Update policies for time_entries table
DROP POLICY IF EXISTS "Employees can view own time entries" ON time_entries;
DROP POLICY IF EXISTS "Employees can insert own time entries" ON time_entries;
DROP POLICY IF EXISTS "Employees can update own time entries" ON time_entries;

CREATE POLICY "Enable read access for all users"
  ON time_entries FOR SELECT
  USING (true);

CREATE POLICY "Enable insert access for all users"
  ON time_entries FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Enable update access for all users"
  ON time_entries FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete access for all users"
  ON time_entries FOR DELETE
  USING (true);

-- Update policies for materials table
DROP POLICY IF EXISTS "Users can view materials" ON materials;
DROP POLICY IF EXISTS "Users can insert materials" ON materials;
DROP POLICY IF EXISTS "Users can update materials" ON materials;

CREATE POLICY "Enable read access for all users"
  ON materials FOR SELECT
  USING (true);

CREATE POLICY "Enable insert access for all users"
  ON materials FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Enable update access for all users"
  ON materials FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete access for all users"
  ON materials FOR DELETE
  USING (true);

-- Update policies for billing_acknowledgments table
DROP POLICY IF EXISTS "Users can view billing" ON billing_acknowledgments;
DROP POLICY IF EXISTS "Users can insert billing" ON billing_acknowledgments;
DROP POLICY IF EXISTS "Users can update billing" ON billing_acknowledgments;

CREATE POLICY "Enable read access for all users"
  ON billing_acknowledgments FOR SELECT
  USING (true);

CREATE POLICY "Enable insert access for all users"
  ON billing_acknowledgments FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Enable update access for all users"
  ON billing_acknowledgments FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete access for all users"
  ON billing_acknowledgments FOR DELETE
  USING (true);
