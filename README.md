<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/c2edcba4-9fd6-4581-9f6d-03d68e822854

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## Deploy to GitHub Pages

This repository is configured for the project path `/Saee-Academy/`.
Push the project files to the `main` branch. In GitHub, open **Settings → Pages**
and set **Build and deployment → Source** to **GitHub Actions**. The workflow
`.github/workflows/deploy.yml` builds the Vite app and publishes `dist/`.
