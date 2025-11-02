/*
  # Add Employee Hourly Rate and Role Fields

  1. Changes
    - Add `hourly_rate` column to employees table (numeric, default 0)
    - Add `role` column to employees table (text, default 'employee')
  
  2. Purpose
    - Support time & materials billing calculations
    - Track employee roles for display purposes
*/

-- Add hourly_rate column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'hourly_rate'
  ) THEN
    ALTER TABLE employees ADD COLUMN hourly_rate numeric DEFAULT 0;
  END IF;
END $$;

-- Add role column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'role'
  ) THEN
    ALTER TABLE employees ADD COLUMN role text DEFAULT 'employee';
  END IF;
END $$;
