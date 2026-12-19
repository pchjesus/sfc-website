-- SFC v3.3 CANDIDATE MIGRATION (NOT APPLIED)
-- Purpose: Add optional executive portrait URL column to public.cms_people.
-- Do NOT execute against production without explicit owner approval and RLS/Storage review.
-- Public frontend already supports photo_url gracefully with 4-layer copy-deterrence
-- (.sfc-protected-media) and falls back cleanly to a text-only career card when NULL.

alter table public.cms_people
  add column if not exists photo_url text;

comment on column public.cms_people.photo_url is
  'Optional approved executive portrait URL (https/public sfc-media only; never private personal files).';
