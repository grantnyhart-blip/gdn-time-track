/*
  # Time and Materials Billing System

  1. Changes to Existing Tables
    - Update `time_entries` to include hourly rate and cost calculation
    - Add billing status and acknowledgment fields
  
  2. New Tables
    - `materials`
      - `id` (uuid, primary key)
      - `project_id` (uuid, foreign key to projects)
      - `employee_id` (uuid, foreign key to employees) - who added the material
      - `description` (text, required) - Material description
      - `quantity` (decimal, required) - Quantity used
      - `unit_cost` (decimal, required) - Cost per unit
      - `total_cost` (decimal, computed) - quantity * unit_cost
      - `date_used` (date) - When material was used
      - `is_billed` (boolean) - Whether this has been billed
      - `billed_at` (timestamptz, nullable) - When it was marked as billed
      - `created_at` (timestamptz)
    
    - `billing_acknowledgments`
      - `id` (uuid, primary key)
      - `project_id` (uuid, foreign key to projects)
      - `bill_date` (date, required) - Date of the bill
      - `total_hours` (decimal) - Total hours billed
      - `total_labor_cost` (decimal) - Total cost of labor
      - `total_materials_cost` (decimal) - Total cost of materials
      - `total_amount` (decimal) - Grand total
      - `notes` (text, nullable) - Billing notes
      - `acknowledged` (boolean) - Whether client acknowledged
      - `acknowledged_at` (timestamptz, nullable) - When acknowledged
      - `acknowledged_by` (text, nullable) - Who acknowledged
      - `created_at` (timestamptz)

  3. Security
    - Enable RLS on all new tables
    - Admin-only access policies

  4. Important Notes
    - Time entries can now track hourly rates
    - Materials track individual items with costs
    - Billing acknowledgments group time and materials for invoicing
*/

-- Add billing fields to time_entries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'hourly_rate'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN hourly_rate decimal(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'labor_cost'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN labor_cost decimal(10,2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'is_billed'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN is_billed boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'billed_at'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN billed_at timestamptz;
  END IF;
END $$;

-- Create materials table
CREATE TABLE IF NOT EXISTS materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity decimal(10,2) NOT NULL,
  unit_cost decimal(10,2) NOT NULL,
  total_cost decimal(10,2) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
  date_used date DEFAULT CURRENT_DATE,
  is_billed boolean DEFAULT false,
  billed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create billing_acknowledgments table
CREATE TABLE IF NOT EXISTS billing_acknowledgments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  total_hours decimal(10,2) DEFAULT 0,
  total_labor_cost decimal(10,2) DEFAULT 0,
  total_materials_cost decimal(10,2) DEFAULT 0,
  total_amount decimal(10,2) DEFAULT 0,
  notes text,
  acknowledged boolean DEFAULT false,
  acknowledged_at timestamptz,
  acknowledged_by text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_materials_project_id ON materials(project_id);
CREATE INDEX IF NOT EXISTS idx_materials_is_billed ON materials(is_billed);
CREATE INDEX IF NOT EXISTS idx_billing_acknowledgments_project_id ON billing_acknowledgments(project_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_is_billed ON time_entries(is_billed);

-- Enable RLS
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_acknowledgments ENABLE ROW LEVEL SECURITY;

-- Materials policies
CREATE POLICY "Admins can view all materials"
  ON materials FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can insert materials"
  ON materials FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can update materials"
  ON materials FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  )
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can delete materials"
  ON materials FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

-- Billing acknowledgments policies
CREATE POLICY "Admins can view all billing acknowledgments"
  ON billing_acknowledgments FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can insert billing acknowledgments"
  ON billing_acknowledgments FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can update billing acknowledgments"
  ON billing_acknowledgments FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  )
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

CREATE POLICY "Admins can delete billing acknowledgments"
  ON billing_acknowledgments FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

-- Function to calculate labor cost when time entry is updated
CREATE OR REPLACE FUNCTION calculate_labor_cost()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.duration_minutes IS NOT NULL AND NEW.hourly_rate IS NOT NULL THEN
    NEW.labor_cost := (NEW.duration_minutes / 60.0) * NEW.hourly_rate;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate labor cost
DROP TRIGGER IF EXISTS trigger_calculate_labor_cost ON time_entries;
CREATE TRIGGER trigger_calculate_labor_cost
  BEFORE INSERT OR UPDATE ON time_entries
  FOR EACH ROW
  EXECUTE FUNCTION calculate_labor_cost();