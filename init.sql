BEGIN;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE places (
  id text PRIMARY KEY, name text NOT NULL, km text NOT NULL,
  category text NOT NULL, description text NOT NULL,
  location geography(Point,4326) NOT NULL, position integer NOT NULL
);
INSERT INTO places
SELECT p->>'id',p->>'name',p->>'km',p->>'category',p->>'description',
 ST_SetSRID(ST_MakePoint((p->>'lng')::float8,(p->>'lat')::float8),4326)::geography, n
FROM jsonb_array_elements(pg_read_file('/seed.json')::jsonb) WITH ORDINALITY AS seed(p,n);
CREATE INDEX places_geo ON places USING gist(location);
COMMIT;
