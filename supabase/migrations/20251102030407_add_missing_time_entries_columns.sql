/*
  # Add Missing Time Entry Columns

  1. Changes
    - Add `duration_hours` column to `time_entries` table (decimal type)
    - Add `labor_cost` column to `time_entries` table (decimal type)
    - Add `hourly_rate` column to `time_entries` table (decimal type)
    - Add `project_id` column to `time_entries` table (uuid, foreign key)
  
  2. Notes
    - These columns are used for time tracking and billing calculations
    - All columns are nullable to support existing data
    - Indexes added for performance on common queries
*/

-- Add missing columns to time_entries table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'duration_hours'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN duration_hours decimal(10,2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'labor_cost'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN labor_cost decimal(10,2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'hourly_rate'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN hourly_rate decimal(10,2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'project_id'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN project_id uuid REFERENCES projects(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add index for project_id lookups
CREATE INDEX IF NOT EXISTS idx_time_entries_project_id ON time_entries(project_id);