# Deploying Family Quilt Log (Cloudflare Pages + Google Apps Script)

Everything runs free (\$0/month) using your Master Google Sheet + Google Drive folder as the live database and Cloudflare Pages for hosting.

## 1. Deploy the Google Apps Script API

1. Open your Master Google Sheet (`Family Quilt Log`).
2. Go to **Extensions -> Apps Script**.
3. Replace the contents of `Code.gs` with [apps_script/Code.gs](../apps_script/Code.gs) and click **Save**.
4. Click **Deploy -> New deployment** (or **Manage deployments -> Edit -> New version** if already deployed).
   - **Type**: Web app
   - **Execute as**: Me
   - **Who has access**: Anyone
5. Click **Deploy**, authorize when prompted, and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## 2. Deploy the `site/` Folder to Cloudflare Pages

1. Push this repo to GitHub (or upload the `site/` folder directly via **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages**).
2. If connecting via Git:
   - **Build command**: *(leave blank)*
   - **Build output directory**: `site`
3. In your Cloudflare Pages project, go to **Settings -> Variables and Secrets** and add:
   - **Name**: `APPS_SCRIPT_URL`
   - **Value**: *(paste your Google Apps Script Web App URL from Step 1)*
4. Trigger a redeploy (or push any commit). Cloudflare Pages automatically wires `site/functions/api.js` at `/api` to proxy live reads, edits, and new quilt photo uploads directly to your Google Sheet and Drive folder.
