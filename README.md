# Marks portal (React + Vite + Vercel)
1. Push this folder to a GitHub repo, then import it in Vercel.
2. In Vercel > Storage, add Upstash Redis and connect it to the project.
3. In Settings > Environment Variables add ADMIN_EMAILS (comma separated) and ADMIN_PASSWORD.
4. Redeploy. Open the site > Instructor > sign in > Import marks (marks-import.json) > Save changes.

Local run: `npx vercel dev`. Never commit marks-import.json or the Excel file.
