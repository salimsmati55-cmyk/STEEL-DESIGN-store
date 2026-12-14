# STEEL DESIGN Store

Multilingual storefront (French / Arabic / English) for STEEL DESIGN.

## Planned stack
- Static storefront hosted on Cloudflare Pages (free tier).
- Supabase Postgres + Auth + Storage (free tier).
- Public visitors can read active products and submit quote requests.
- Only authenticated users whose Supabase `app_metadata.role` is `admin` can manage products and read quote requests.

## Setup status
This repository is the dedicated store repository. The Supabase schema is in `supabase/schema.sql`.
The Supabase project is connected and the initial product catalog has been seeded. Cloudflare Pages is connected to the GitHub `main` branch; the first deployment is pending.

## Security
Never commit database passwords, Supabase secret/service-role keys, access tokens, or customer private data.
Set the administrator role server-side in Supabase Auth user app_metadata; never trust user-editable user_metadata for authorization.

## Existing storefront
The previous V1.6/V1.7 archive is retained separately. Large catalog assets should be deployed as static assets or uploaded to Supabase Storage; do not commit secrets.
