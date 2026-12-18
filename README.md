<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/17h69eLJZg9N6gEqzJ6EGpFOgQVHLZk5M

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Provide `GEMINI_API_KEY` (your Gemini API key) to the local server, e.g. add it to the
   Vercel project's Development environment (`vercel env add GEMINI_API_KEY development`)
   and run `vercel env pull .env.local` (`.env.local` is git-ignored).
   This is a **server-side** variable: it is only read by the serverless function in
   `api/gemini.ts` and is never bundled into the browser JS. Do **not** rename it to
   `VITE_GEMINI_API_KEY` or expose it via `define` in `vite.config.ts`.
3. Run the app together with the API function using the Vercel CLI:
   `npx vercel dev`
   (`npm run dev` still works for the UI alone, but AI features will fall back to
   demo/error output because `/api/gemini` is not served by plain Vite.)

## Deploy (Vercel)

Set `GEMINI_API_KEY` as an environment variable in the Vercel project settings
(Production/Preview as needed). It must not be prefixed with `VITE_`.
