/*
  # Add company_name to projects table

  1. Changes
    - Add `company_name` column to projects table (text, nullable)
    - This allows tracking which company/client each project belongs to
  
  2. Notes
    - Existing projects will have NULL company_name until updated
    - Field is optional to maintain backward compatibility
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'projects' AND column_name = 'company_name'
  ) THEN
    ALTER TABLE projects ADD COLUMN company_name text;
  END IF;
END $$;