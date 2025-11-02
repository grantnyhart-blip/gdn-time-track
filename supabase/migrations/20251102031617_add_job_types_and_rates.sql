/*
  # Add Job Types and Rates

  1. New Tables
    - `job_rates`
      - `id` (uuid, primary key)
      - `job_type` (text, required) - Type of job: 'welder', 'mechanic', 'labor'
      - `hourly_rate` (decimal, required) - Billing rate for this job type
      - `description` (text, nullable) - Optional description
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Changes
    - Add `job_type` column to `time_entries` table
    - Insert default rates for welder, mechanic, and labor

  3. Security
    - Enable RLS on `job_rates` table
    - Public read access for employees to see rates
    - Admin-only write access for managing rates

  4. Notes
    - Job types: welder, mechanic, labor
    - Rates can be updated by admins
    - Time entries will reference job_type for billing
*/

-- Create job_rates table
CREATE TABLE IF NOT EXISTS job_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type text UNIQUE NOT NULL,
  hourly_rate decimal(10,2) NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add job_type to time_entries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'job_type'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN job_type text;
  END IF;
END $$;

-- Insert default job rates
INSERT INTO job_rates (job_type, hourly_rate, description)
VALUES 
  ('welder', 75.00, 'Welding services'),
  ('mechanic', 65.00, 'Mechanical services'),
  ('labor', 45.00, 'General labor')
ON CONFLICT (job_type) DO NOTHING;

-- Add index for job_type lookups
CREATE INDEX IF NOT EXISTS idx_time_entries_job_type ON time_entries(job_type);
CREATE INDEX IF NOT EXISTS idx_job_rates_job_type ON job_rates(job_type);

-- Enable RLS on job_rates
ALTER TABLE job_rates ENABLE ROW LEVEL SECURITY;

-- Job rates policies - everyone can read
CREATE POLICY "Enable read access for all users"
  ON job_rates FOR SELECT
  TO public
  USING (true);

-- Only admins can insert job rates
CREATE POLICY "Admins can insert job rates"
  ON job_rates FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

-- Only admins can update job rates
CREATE POLICY "Admins can update job rates"
  ON job_rates FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  )
  WITH CHECK (
    (auth.jwt()->>'role')::text = 'admin'
  );

-- Only admins can delete job rates
CREATE POLICY "Admins can delete job rates"
  ON job_rates FOR DELETE
  TO authenticated
  USING (
    (auth.jwt()->>'role')::text = 'admin'
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS trigger_update_job_rates_updated_at ON job_rates;
CREATE TRIGGER trigger_update_job_rates_updated_at
  BEFORE UPDATE ON job_rates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();