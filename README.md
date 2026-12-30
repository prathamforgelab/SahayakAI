# SahayakAI

SahayakAI is a deployed, account-based search assistant for central Indian government procedure sources. It searches a small curated index, shows the authority and update date, and links to the official source document.

## Live app

https://sahayakai-xi.vercel.app

## Current features

- Email and password accounts through Supabase Auth.
- Official source index for central finance, procurement, HR, administration, and CERT-In topics.
- Search results show a plain-language index summary, source authority, update date, and official link.
- Helpdesk requests are persisted in Supabase and protected by row-level security so each account sees its own requests.
- Browser speech input/output where supported.

## Boundaries

- This release uses source search and curated summaries. It does not call a generative AI model, and it should not be described as an LLM-powered chatbot.
- The index is a selected set of central-government documents and circulars, reviewed on 30 December 2026. It is not a complete rules corpus and is not automatically refreshed. Check the linked source for later amendments and confirm applicability with the competent authority.
- Helpdesk requests are saved privately in the app. They are not delivered to a real government department.
- The screen-sharing page is an illustrative sample. SahayakAI does not inspect or interpret screenshots from a real portal.
- Do not submit confidential or sensitive employee information.

## Local setup

Requires Node.js 18 or later.

```bash
cd frontend
npm install
npm run dev
```

Create `frontend/.env.local` with:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Use the project's publishable key only. Never put a service-role key in frontend code.

## Supabase and Vercel

The production Supabase project is separate from the catalogue app. The database tables have row-level security enabled. `sahayak_documents` is publicly readable; `sahayak_tickets` is restricted to the signed-in owner.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production, Preview, and Development in Vercel, then redeploy. Supabase Auth uses `https://sahayakai-xi.vercel.app` as its Site URL and allows exactly the two production app origins. Add a local origin explicitly if you need email-confirmation redirects during local development.

Vercel is currently deployed through uploaded source bundles rather than a GitHub integration, so GitHub pushes do not automatically deploy. Deploy the Vercel project again after code changes.

## Official source index

The index includes Department of Expenditure GFR and procurement manuals/circulars, DoPT CCS leave and conduct rules, DARPG CSMOP, and CERT-In directions. Each result links directly to the relevant government source or official source catalogue.
