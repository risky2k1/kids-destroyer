-- The public home and login pages show the site name and logo. Other settings stay signed-in only.
create policy read_public on public.settings for select to anon
  using (key in ('site_name', 'logo_url', 'favicon_url'));
