create extension if not exists pgcrypto;

create table if not exists public.sahayak_documents (
  id text primary key,
  title text not null,
  department text not null,
  authority text not null,
  source_url text not null,
  issued_on date,
  updated_as_of date,
  section text,
  summary text not null,
  created_at timestamptz not null default now()
);
alter table public.sahayak_documents enable row level security;
drop policy if exists "Public can read official source index" on public.sahayak_documents;
create policy "Public can read official source index" on public.sahayak_documents
  for select to anon, authenticated using (true);

create table if not exists public.sahayak_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  department text not null check (department in ('Procurement', 'Finance', 'HR', 'Administration', 'IT')),
  question text not null check (char_length(question) between 1 and 2000),
  details text not null default '' check (char_length(details) <= 4000),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  status text not null default 'OPEN' check (status in ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
  created_at timestamptz not null default now()
);
create index if not exists sahayak_tickets_owner_created_idx on public.sahayak_tickets (user_id, created_at desc);
alter table public.sahayak_tickets enable row level security;
drop policy if exists "Users read their own tickets" on public.sahayak_tickets;
create policy "Users read their own tickets" on public.sahayak_tickets
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users create their own tickets" on public.sahayak_tickets;
create policy "Users create their own tickets" on public.sahayak_tickets
  for insert to authenticated with check ((select auth.uid()) = user_id);

create table if not exists public.intellisave_homes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default 'My Home' check (char_length(name) between 1 and 80),
  ha_base_url text,
  energy_entity_id text,
  power_entity_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.intellisave_homes enable row level security;
drop policy if exists "Users manage their own home" on public.intellisave_homes;
create policy "Users manage their own home" on public.intellisave_homes
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.intellisave_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  home_id uuid not null references public.intellisave_homes(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  room text not null default '',
  entity_id text not null,
  kind text not null default 'sensor',
  created_at timestamptz not null default now(),
  unique (home_id, entity_id)
);
create index if not exists intellisave_devices_owner_idx on public.intellisave_devices (user_id, home_id);
alter table public.intellisave_devices enable row level security;
drop policy if exists "Users manage their own devices" on public.intellisave_devices;
create policy "Users manage their own devices" on public.intellisave_devices for all to authenticated
  using ((select auth.uid()) = user_id and exists (select 1 from public.intellisave_homes h where h.id = home_id and h.user_id = (select auth.uid())))
  with check ((select auth.uid()) = user_id and exists (select 1 from public.intellisave_homes h where h.id = home_id and h.user_id = (select auth.uid())));

create table if not exists public.intellisave_readings (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  home_id uuid not null references public.intellisave_homes(id) on delete cascade,
  device_id uuid references public.intellisave_devices(id) on delete set null,
  energy_kwh numeric(14,4) check (energy_kwh is null or energy_kwh >= 0),
  power_watts numeric(14,2) check (power_watts is null or power_watts >= 0),
  measured_at timestamptz not null,
  source text not null default 'home_assistant' check (source in ('home_assistant', 'manual_import')),
  created_at timestamptz not null default now(),
  check (energy_kwh is not null or power_watts is not null)
);
create index if not exists intellisave_readings_owner_time_idx on public.intellisave_readings (user_id, home_id, measured_at desc);
alter table public.intellisave_readings enable row level security;
drop policy if exists "Users read their own readings" on public.intellisave_readings;
create policy "Users read their own readings" on public.intellisave_readings for select to authenticated
  using ((select auth.uid()) = user_id and exists (select 1 from public.intellisave_homes h where h.id = home_id and h.user_id = (select auth.uid())));
drop policy if exists "Users add their own readings" on public.intellisave_readings;
create policy "Users add their own readings" on public.intellisave_readings for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.intellisave_homes h where h.id = home_id and h.user_id = (select auth.uid())));

insert into public.sahayak_documents (id, title, department, authority, source_url, issued_on, updated_as_of, section, summary) values
('gfr-2017-current-2026-01','General Financial Rules, 2017 (updated through 31 January 2026)','Finance','Department of Expenditure, Ministry of Finance','https://doe.gov.in/en/acts-rules','2017-03-08','2026-01-31','Current compilation','Official consolidated GFR text published by the Department of Expenditure. The Department also lists later circulars and amendments, so answers about a specific rule must be checked against the latest circular before action.'),
('gfr-rule-151-amendment-2026-05','Amendment to GFR Rule 151: debarment from bidding','Procurement','Department of Expenditure, Ministry of Finance','https://doe.gov.in/circulars?page=0&title=general+financial+rules','2026-05-08','2026-05-08','Rule 151','Official May 2026 circular amending GFR Rule 151. Open the circular and confirm its exact operative wording and applicability before using it in a procurement decision.'),
('procurement-goods-manual-2024','Manual for Procurement of Goods — Second Edition, 2024','Procurement','Department of Expenditure, Ministry of Finance','https://doe.gov.in/files/circulars_document/Manual_Goods_2024.pdf','2024-08-16','2024-08-16','Goods procurement','Official guidance for planning and conducting central government procurement of goods, including needs assessment, specifications, competition and tendering. Apply the relevant GFR and later circulars alongside the manual.'),
('procurement-works-manual-2025','Manual for Procurement of Works — Second Edition, 2025','Procurement','Department of Expenditure, Ministry of Finance','https://doe.gov.in/files/manuals_documents/Works_Manual_SE_2025.pdf','2026-01-05','2026-01-05','Works procurement','Official second-edition manual for procurement of works, released in January 2026. The Department of Expenditure separately lists a June 2026 amendment; consult both documents with the applicable GFR provisions.'),
('procurement-services-manual-2025','Manual for Procurement of Non-Consultancy Services, 2025','Procurement','Department of Expenditure, Ministry of Finance','https://doe.gov.in/files/manuals_documents/MfPoNCS2025.pdf','2025-08-18','2025-08-18','Service procurement','Official manual for non-consultancy services published in the Department of Expenditure manuals catalogue. Use its current process guidance with relevant GFR provisions and later orders.'),
('procurement-consultancy-manual-2025','Manual for Procurement of Consultancy Services — Second Edition, 2025','Procurement','Department of Expenditure, Ministry of Finance','https://doe.gov.in/files/circulars_document/MfPoCS_2025.pdf','2025-08-18','2025-08-18','Consultancy procurement','Official manual for consultancy procurement published by the Department of Expenditure. Check the latest GFR and financial delegation rules for any later change.'),
('ccs-leave-rules-1972-2023','Central Civil Services (Leave) Rules, 1972 (updated 18 October 2023)','HR','Department of Personnel and Training','https://dopt.gov.in/documents/acts-and-policies/personnel-policy-division-YzM0EjMtQWa?pageTitle=Personnel-Policy-%28PP%29-Division','1972-06-08','2023-10-18','Leave rules','Official DoPT compilation of central civil service leave rules. Applicability depends on service and later orders; consult the current DoPT instructions and the employee’s competent authority.'),
('ccs-conduct-rules-1964-2024','Central Civil Services (Conduct) Rules, 1964 (updated 31 December 2024)','HR','Department of Personnel and Training','https://dopt.gov.in/documents/acts-and-policies/personnel-policy-division-YzM0EjMtQWa?pageTitle=Personnel-Policy-%28PP%29-Division','1964-12-12','2024-12-31','Conduct rules','Official DoPT compilation of conduct rules for covered central government employees, with amendment material. Verify coverage and the latest office memoranda before acting.'),
('csmop-2022','Central Secretariat Manual of Office Procedure, 16th Edition, 2022','Administration','Department of Administrative Reforms and Public Grievances','https://www.darpg.gov.in/documents/reports/csmop-YDO2MTMtQWa?pageTitle=CSMOP','2022-07-13','2022-07-13','Office procedure','Official manual describing central secretariat office procedures and file work. The manual is guidance for covered offices; follow later department-specific instructions where they apply.'),
('works-manual-amendment-2026-06','Amendment to the Manual for Procurement of Works (Second Edition, 2025)','Procurement','Department of Expenditure, Ministry of Finance','https://doe.gov.in/en/circulars/amendment-manual-procurement-works-second-edition-2025','2026-06-18','2026-06-18','Works procurement','Official June 2026 amendment notice for the second-edition works procurement manual. Review the linked amendment together with the base manual before relying on a changed provision.'),
('cert-in-directions-2022','CERT-In Directions under section 70B (28 April 2022)','IT','Indian Computer Emergency Response Team, Ministry of Electronics and Information Technology','https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf','2022-04-28','2022-04-28','Cyber incident reporting','Official CERT-In directions on information-security practices and cyber-incident reporting. Applicability and later notifications should be checked with the organization’s security officer and current CERT-In notices.')
on conflict (id) do update set title=excluded.title, department=excluded.department, authority=excluded.authority,
  source_url=excluded.source_url, issued_on=excluded.issued_on, updated_as_of=excluded.updated_as_of,
  section=excluded.section, summary=excluded.summary;
