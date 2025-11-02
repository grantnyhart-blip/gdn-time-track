/*
  # Add Geolocation Tracking to Time Entries

  1. Changes
    - Add latitude and longitude columns to time_entries table
    - Add clock_in_latitude and clock_in_longitude for start location
    - Add clock_out_latitude and clock_out_longitude for end location
    - Add location_address for human-readable location (optional)
  
  2. Notes
    - Coordinates stored as DECIMAL(10, 8) for latitude and DECIMAL(11, 8) for longitude
    - This provides precision to approximately 1 millimeter
    - NULL values allowed for backward compatibility with existing entries
*/

DO $$
BEGIN
  -- Add clock in location columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'clock_in_latitude'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN clock_in_latitude DECIMAL(10, 8);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'clock_in_longitude'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN clock_in_longitude DECIMAL(11, 8);
  END IF;

  -- Add clock out location columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'clock_out_latitude'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN clock_out_latitude DECIMAL(10, 8);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'clock_out_longitude'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN clock_out_longitude DECIMAL(11, 8);
  END IF;

  -- Add optional address field
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'clock_in_address'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN clock_in_address TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'time_entries' AND column_name = 'clock_out_address'
  ) THEN
    ALTER TABLE time_entries ADD COLUMN clock_out_address TEXT;
  END IF;
END $$;