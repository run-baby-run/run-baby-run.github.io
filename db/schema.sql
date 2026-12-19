-- The site's editable content, one row per item.
--
-- Every collection (members, stats, races, diary, ...) shares this table: the
-- item itself is a JSON document shaped exactly like the TypeScript type the
-- site already uses for it (see src/data/*.ts), so the build just writes the
-- rows back out as src/data/content/<collection>.json and nothing downstream
-- has to know a database exists. The fields are described, and validated, by
-- src/admin/collections.ts.
create table if not exists content (
  collection text        not null,
  id         text        not null,
  position   integer     not null default 0,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

create index if not exists content_collection_position on content (collection, position);

-- Deletions are kept as a tombstone so "changes since the last publish" counts
-- them, and so a removal can be undone by hand if it was a mistake.
create table if not exists content_trash (
  collection text        not null,
  id         text        not null,
  data       jsonb       not null,
  deleted_at timestamptz not null default now()
);

-- Every request to rebuild the site, from the admin or the weekly cron.
create table if not exists publishes (
  id         serial      primary key,
  at         timestamptz not null default now(),
  reason     text        not null,
  ok         boolean     not null,
  detail     text
);
