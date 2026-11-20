# SALT-PRO Multimedia App

Next.js + React + TypeScript multimedia web app. Includes PostgreSQL/Drizzle API modules and a PWA service-worker update prompt.

## Local development

1. Install Node.js 22+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL database.
4. Run `npm run dev`.

## Build checks

- `npm run typecheck`
- `npm run lint`
- `npm run build`

## PWA update behavior

In production, the app registers `public/sw.js`. When a newer service-worker version installs, users who already installed the PWA can receive an in-app update prompt and apply it by tapping **Actualizar**. The app reloads after the new worker takes control. The app's identity/manifest `id` and `start_url` should remain stable between releases to avoid creating a second installed app.

This mechanism updates the web app hosted on the same deployment origin; it does not automatically update a separately distributed native Android APK. Data migrations and compatibility should be tested before production releases.

## GitHub

Keep this repository private until security review is complete. Do not commit `.env` files, credentials, playlist/source access tokens, or user data. GitHub Actions runs typecheck and build checks for pushes and pull requests to `main`.
