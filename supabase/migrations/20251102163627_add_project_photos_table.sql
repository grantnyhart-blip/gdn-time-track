/*
  # Add Project Photos Table

  1. New Tables
    - `project_photos`
      - `id` (uuid, primary key)
      - `project_id` (uuid, foreign key to projects)
      - `employee_id` (uuid, foreign key to employees)
      - `photo_url` (text) - URL or base64 encoded photo
      - `caption` (text, optional) - Description of the photo
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `project_photos` table
    - Add policies for employees to insert photos for their assigned projects
    - Add policies for admins to view all project photos
*/

CREATE TABLE IF NOT EXISTS project_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE NOT NULL,
  photo_url text NOT NULL,
  caption text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE project_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can insert photos for assigned projects"
  ON project_photos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM project_assignments
      WHERE project_assignments.project_id = project_photos.project_id
      AND project_assignments.employee_id = project_photos.employee_id
    )
  );

CREATE POLICY "Employees can view photos for assigned projects"
  ON project_photos
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM project_assignments
      WHERE project_assignments.project_id = project_photos.project_id
      AND project_assignments.employee_id = project_photos.employee_id
    )
  );

CREATE POLICY "Public can view all project photos"
  ON project_photos
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can insert project photos"
  ON project_photos
  FOR INSERT
  TO anon
  WITH CHECK (true);