-- Optional: archive flag for library items (hide without delete)
-- Safe to run after 002_chat_and_library.sql

alter table public.library_items
  add column if not exists archived_at timestamptz;

create index if not exists idx_library_items_user_archived
  on public.library_items (user_id, created_at desc)
  where deleted_at is null and archived_at is null;
