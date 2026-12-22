AFTERGLOW — Gemini backend update

1. Keep a backup copy of your existing server.js and package.json.
2. Replace those two files in your AFTERGLOW folder with the files in this update.
3. Keep your existing .env file. It should contain:
   GEMINI_API_KEY=your_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3000
   Do not share or upload .env.
4. In Terminal, while inside the AFTERGLOW folder, run:
   npm install
5. Then run:
   npm start
6. Open http://localhost:3000

If Gemini returns a quota, permission, or model error, stop and check AI Studio's
project/model availability and usage limits. A key does not guarantee free-tier
eligibility; do not enable billing or add payment details without a parent/guardian.

This update only changes the backend dependency and server integration. It does not
replace public/index.html, public/styles.css, or public/app.js.
