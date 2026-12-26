-- Rename column devban_entity_id to flowban_entity_id in google_resources table
-- Part of DevBan → FlowBan rebrand

ALTER TABLE IF EXISTS google_resources
  RENAME COLUMN devban_entity_id TO flowban_entity_id;

-- Also rename any indexes that reference the old column name
DO $$
DECLARE
  idx_name text;
BEGIN
  SELECT indexname INTO idx_name
  FROM pg_indexes
  WHERE tablename = 'google_resources'
    AND indexname LIKE '%devban_entity_id%'
  LIMIT 1;

  IF idx_name IS NOT NULL THEN
    EXECUTE format('ALTER INDEX IF EXISTS %I RENAME TO %I', idx_name, replace(idx_name, 'devban_entity_id', 'flowban_entity_id'));
  END IF;
END $$;
