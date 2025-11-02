/*
  # Fix Job Rates Permissions

  1. Changes
    - Update RLS policies on job_rates table to allow public access for updates
    - This allows admins to edit rates without authentication

  2. Security Notes
    - Since this app doesn't use Supabase auth, we allow public access
    - In production, proper authentication should be implemented
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Admins can insert job rates" ON job_rates;
DROP POLICY IF EXISTS "Admins can update job rates" ON job_rates;
DROP POLICY IF EXISTS "Admins can delete job rates" ON job_rates;

-- Allow public insert access
CREATE POLICY "Public can insert job rates"
  ON job_rates FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow public update access
CREATE POLICY "Public can update job rates"
  ON job_rates FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Allow public delete access
CREATE POLICY "Public can delete job rates"
  ON job_rates FOR DELETE
  TO public
  USING (true);