/*
  # Add Time & Materials Job Flag

  1. Changes
    - Add `is_tm_job` boolean column to `projects` table
    - Add `is_tm_job` boolean column to `time_entries` table
    - Add `is_tm_job` boolean column to `materials` table
  
  2. Notes
    - This flag distinguishes T&M jobs from regular project work
    - T&M jobs should appear in the T&M portal instead of project portal
    - Default is false for backward compatibility
*/

-- Add is_tm_job flag to projects table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'is_tm_job'
  ) THEN
    ALTER TABLE projects ADD COLUMN is_tm_job boolean DEFAULT false;
  END IF;
END $$;

-- Add is_tm_job flag to time_entries table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'is_tm_job'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN is_tm_job boolean DEFAULT false;
  END IF;
END $$;

-- Add is_tm_job flag to materials table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'materials' AND column_name = 'is_tm_job'
  ) THEN
    ALTER TABLE materials ADD COLUMN is_tm_job boolean DEFAULT false;
  END IF;
END $$;

-- Add indexes for filtering
CREATE INDEX IF NOT EXISTS idx_projects_is_tm_job ON projects(is_tm_job);
CREATE INDEX IF NOT EXISTS idx_time_entries_is_tm_job ON time_entries(is_tm_job);
CREATE INDEX IF NOT EXISTS idx_materials_is_tm_job ON materials(is_tm_job);