# Namesake for iPhone

An Expo (React Native) app on the same Supabase project as the website. Types, filters, accents and the pretend account
come straight from `../src` through `@/` imports; `~/` is this folder's own `src`. The look follows
[DESIGN.md](../DESIGN.md), with its tokens in `src/theme.ts`.

`src/features/usePair.ts` follows the same rules as the website's `NamesakeApp.tsx`. When one changes, change the other.

## Try it

```bash
cd mobile && npm install
npm run demo        # in a browser, on a pretend account. localhost:8090/?new starts as someone who's just signed up
npm run typecheck
```

In the demo, Sam can be told what to do from the browser console, e.g. `demo.sam.like(3)`.

## Set up

1. Copy `.env.example` to `.env.local` and fill it in. These values end up inside the app, so never put a secret here.
2. **Google:** in Supabase, under Authentication › URL Configuration, add `namesake://auth/callback` to the redirect URLs.
3. **Apple:** in Supabase, under Authentication › Sign In / Providers › Apple, turn it on and add the bundle ID,
   `uk.co.tommoore.namesake`, to the client IDs. It lives in `app.config.ts` and `../src/lib/apple.ts`, and can't change
   once a build has been uploaded.
4. **Website:** deploy it with `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` set (see `../.env.example`). The app
   needs its endpoints for name look-ups, popularity by place, deleting an account, and opening invite links.

## Build

Builds run on Expo's servers, so Xcode isn't needed. You need a paid Apple Developer account and a free Expo account.

```bash
npx eas-cli@latest init                                      # once: links this folder to your Expo account
npx eas-cli@latest device:create                             # once per phone: registers it for test builds
npx eas-cli@latest build --platform ios --profile preview     # a build for those phones
npx eas-cli@latest build --platform ios --profile production --auto-submit   # to TestFlight
```

`.env.local` isn't uploaded. Add the three `EXPO_PUBLIC_` values to the preview and production environments at expo.dev.

## Before the App Store

- A privacy policy at `/privacy` on the website. Settings links to it, and there isn't one yet.
- A way in for Apple's reviewer: a test account that's already paired and has matches.
- Not built yet: a notification when you match while the app is closed.
