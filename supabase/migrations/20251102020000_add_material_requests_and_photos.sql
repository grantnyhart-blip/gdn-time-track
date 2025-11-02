/*
  # Add Material Requests and Photo Attachments

  ## New Tables

  ### `material_requests`
  - `id` (uuid, primary key) - Unique identifier
  - `employee_id` (uuid, foreign key) - Employee making the request
  - `project_id` (uuid, foreign key) - Associated project
  - `item_name` (text) - Name/description of requested material
  - `quantity` (numeric) - Quantity requested
  - `unit` (text) - Unit of measurement (e.g., "boxes", "lbs", "each")
  - `reason` (text) - Reason for request
  - `urgency` (text) - Priority level: "low", "medium", "high"
  - `status` (text) - Request status: "pending", "approved", "denied", "fulfilled"
  - `requested_at` (timestamptz) - When request was created
  - `acknowledged_at` (timestamptz) - When admin acknowledged
  - `acknowledged_by` (text) - Admin who acknowledged
  - `admin_notes` (text) - Admin notes on the request
  - `created_at` (timestamptz) - Record creation timestamp

  ### `photos`
  - `id` (uuid, primary key) - Unique identifier
  - `employee_id` (uuid, foreign key) - Employee who uploaded
  - `project_id` (uuid, foreign key) - Associated project
  - `material_id` (uuid, foreign key, nullable) - Associated material entry
  - `photo_url` (text) - URL/path to the photo
  - `photo_type` (text) - Type: "progress", "problem", "material", "other"
  - `description` (text) - Photo description/notes
  - `uploaded_at` (timestamptz) - Upload timestamp
  - `created_at` (timestamptz) - Record creation timestamp

  ## Security
  - Enable RLS on both tables
  - Add policies for employee uploads and admin management
*/

-- Create material_requests table
CREATE TABLE IF NOT EXISTS material_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  item_name text NOT NULL,
  quantity numeric NOT NULL DEFAULT 1,
  unit text NOT NULL DEFAULT 'each',
  reason text,
  urgency text NOT NULL DEFAULT 'medium' CHECK (urgency IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'fulfilled')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  acknowledged_by text,
  admin_notes text,
  created_at timestamptz DEFAULT now()
);

-- Create photos table
CREATE TABLE IF NOT EXISTS photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  material_id uuid REFERENCES materials(id) ON DELETE CASCADE,
  photo_url text NOT NULL,
  photo_type text NOT NULL DEFAULT 'other' CHECK (photo_type IN ('progress', 'problem', 'material', 'other')),
  description text,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE material_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

-- RLS Policies for material_requests

-- Employees can view their own requests
CREATE POLICY "Employees can view own material requests"
  ON material_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = employee_id);

-- Employees can create requests
CREATE POLICY "Employees can create material requests"
  ON material_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = employee_id);

-- Employees can update their pending requests
CREATE POLICY "Employees can update own pending requests"
  ON material_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() = employee_id AND status = 'pending')
  WITH CHECK (auth.uid() = employee_id AND status = 'pending');

-- Admins can view all requests (for now, authenticated users can view all)
CREATE POLICY "Authenticated users can view all material requests"
  ON material_requests FOR SELECT
  TO authenticated
  USING (true);

-- Admins can update any request (for now, authenticated users can update)
CREATE POLICY "Authenticated users can update material requests"
  ON material_requests FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- RLS Policies for photos

-- Employees can view photos for their projects
CREATE POLICY "Users can view photos for assigned projects"
  ON photos FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM project_assignments
      WHERE project_assignments.project_id = photos.project_id
      AND project_assignments.employee_id = auth.uid()
    ) OR auth.uid() = employee_id
  );

-- Employees can upload photos
CREATE POLICY "Employees can upload photos"
  ON photos FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = employee_id);

-- Employees can update their own photos
CREATE POLICY "Employees can update own photos"
  ON photos FOR UPDATE
  TO authenticated
  USING (auth.uid() = employee_id)
  WITH CHECK (auth.uid() = employee_id);

-- Employees can delete their own photos
CREATE POLICY "Employees can delete own photos"
  ON photos FOR DELETE
  TO authenticated
  USING (auth.uid() = employee_id);

-- Admins can view all photos
CREATE POLICY "Authenticated users can view all photos"
  ON photos FOR SELECT
  TO authenticated
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_material_requests_employee ON material_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_material_requests_project ON material_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_material_requests_status ON material_requests(status);
CREATE INDEX IF NOT EXISTS idx_material_requests_requested_at ON material_requests(requested_at DESC);

CREATE INDEX IF NOT EXISTS idx_photos_employee ON photos(employee_id);
CREATE INDEX IF NOT EXISTS idx_photos_project ON photos(project_id);
CREATE INDEX IF NOT EXISTS idx_photos_material ON photos(material_id);
CREATE INDEX IF NOT EXISTS idx_photos_type ON photos(photo_type);
CREATE INDEX IF NOT EXISTS idx_photos_uploaded_at ON photos(uploaded_at DESC);
