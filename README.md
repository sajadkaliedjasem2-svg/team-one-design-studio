# TEAM ONE Design Studio

An independent, browser-based workspace for adjusting the restaurant home-screen mockup. This repository is separate from the private TEAM ONE delivery application.

## Run locally

```bash
npm install
npm run dev
```

## Publish

GitHub Actions builds the Vite app and deploys the `dist` folder to GitHub Pages on every push to `main`.

## Current editor scope

The current studio supports editing the supplied restaurant home-screen preview, including text, colors, borders, dimensions, spacing, visibility, light/dark preview, image selection/upload configuration, local autosave, JSON import/export, and shareable design links. It is a design draft only: it does not change the live TEAM ONE application automatically.

Image uploads require public Supabase client configuration and matching Storage policies. Never add a Supabase service-role key to this public repository.
