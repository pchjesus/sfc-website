-- SFC 2026-12-19: Optional People profile photo field (NOT APPLIED).
-- Production DB/RLS/Storage changes are separate owner-approved actions.
-- Browser UI alone cannot prevent downloads/screenshots or prove consent.
-- Photo must be explicitly approved for public display and copyright cleared.
--
-- Code-side allowlist accepts only:
--   * site-relative assets/people/[filename].(webp|png|jpg|jpeg|avif)
--   * HTTPS <configured SFC Supabase project>/storage/v1/object/public/sfc-media/people/<filename>
-- Public fetch first requests photo_url and falls back ONLY when 42703 / PGRST204
-- explicitly identifies a missing column, preserving older schema compatibility.
--
-- Before executing in production, independently verify anonymous SELECT policy,
-- whether the sfc-media/people prefix is publicly readable, and admin-only writes.
-- Do not upload real portraits or enable permanent media hosting without permission.

alter table public.cms_people
  add column if not exists photo_url text;

comment on column public.cms_people.photo_url is
  'Optional publicly approved SFC People portrait URL; no direct third-party host or private file; user consent required.';
