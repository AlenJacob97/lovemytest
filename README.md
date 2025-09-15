
# MeritMentor Starter (Next.js)

Ask any study question. Get an answer sized for your marks (1–5).

## Quickstart

1) Install Node.js LTS (v18+).

2) Unzip this folder, open a terminal inside it, then:
   ```bash
   npm install
   cp .env.local.example .env.local
   # Edit .env.local and paste your real OpenAI key
   npm run dev
   ```

3) Open the URL printed by Next.js (usually http://localhost:3000). Type a question and click **Ask**.

## Notes
- The API is implemented at `/api/answer` and uses the marks to control answer length.
- To deploy later, we can use Vercel. Create a project, add the `OPENAI_API_KEY` env var, deploy.
