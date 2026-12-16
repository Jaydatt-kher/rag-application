# Ask My Doc

Ask questions in English about a PDF and choose the answer language. The React frontend extracts text in the browser using PDF.js and offers English OCR for scanned PDFs through Tesseract.js. The FastAPI backend translates document text to English, indexes it in ChromaDB with `all-MiniLM-L6-v2` embeddings, and sends retrieved text and the question to Gemini to generate an answer.

| Directory | What it contains |
| --- | --- |
| [`rag-backend/`](rag-backend/) | FastAPI, ChromaDB, Sentence Transformers, Gemini, and Cloud Translation |
| [`rag-frontend/`](rag-frontend/) | React, Vite, PDF.js, Tesseract.js, and the chat interface |

## Run locally on Windows

Install Git, Python 3.11, and Node.js 22.12 or newer. Get a [Gemini API key](https://aistudio.google.com/app/apikey), enable the [Cloud Translation API](https://docs.cloud.google.com/translate/docs/setup) in a Google Cloud project, and set up [Application Default Credentials](https://docs.cloud.google.com/translate/docs/authentication). The backend calls Cloud Translation during document indexing even when the question and answer are in English.

### Backend

From the project root in PowerShell, install the CPU build of PyTorch first to avoid downloading CUDA packages.

```powershell
Set-Location rag-backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `GEMINI_API_KEY` and `GEMINI_API_URL` in `rag-backend/.env`. Use the `generateContent` URL for a model available to your Gemini project. For Cloud Translation, run `gcloud auth application-default login` with the [Google Cloud CLI](https://docs.cloud.google.com/sdk/docs/install), or set `GOOGLE_APPLICATION_CREDENTIALS` to the path to your existing private service account JSON file. If you use `gcloud auth application-default login`, remove any old `GOOGLE_APPLICATION_CREDENTIALS` setting that points to a different file. [Gemini models](https://aistudio.google.com/docs/models)

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

The first run downloads the embedding model. Open [FastAPI docs](http://localhost:8000/docs) once it starts. Chroma can download its query model on the first question.

### Frontend

Open a second PowerShell window at the project root.

```powershell
Set-Location rag-frontend
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd ci
npm.cmd run dev
```

Open [the local frontend](http://localhost:5173), upload a small PDF, and ask a question in English. Set `VITE_API_BASE_URL` to the backend origin if it runs elsewhere. Vite embeds this URL at build time. Use `npm.cmd run build` to generate `rag-frontend/dist/`. [Vite environment variables](https://vite.dev/guide/env-and-mode.html)

## Push both folders to one GitHub repository

1. Create an empty GitHub repository, such as `ask-my-doc`. Leave GitHub’s initial README, license, and `.gitignore` options unchecked.
2. Run these commands from the project root. Review `git status --short` before committing. The list should contain the source code, dependency manifests, lockfile, and public configuration examples. [GitHub import guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

   ```powershell
   git init -b main
   git add .gitignore README.md rag-backend rag-frontend
   git status --short
   ```

3. Replace `YOUR_USERNAME` and push.

   ```powershell
   git commit -m "Add Ask My Doc frontend and backend"
   git remote add origin https://github.com/YOUR_USERNAME/ask-my-doc.git
   git push -u origin main
   ```

Keep `.env`, `gcp_credentials.json`, `.venv/`, `node_modules/`, `dist/`, and `rag-backend/chromadb/` local. Chroma stores translated PDF text and vectors. The root `.gitignore` excludes those paths, and the host installs Python and JavaScript dependencies from the committed files. If you customize `CHROMA_DIR`, keep it outside the repository. If a key was previously published, revoke or rotate it before removing it from Git history. [GitHub sensitive-data removal](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)

## Deploy a live demo

| Option | What it costs and what to expect |
| --- | --- |
| **Cloudflare Pages frontend + Cloudflare Quick Tunnel to your PC** | No hosting bill. The Python libraries run on your PC. The temporary backend URL works while your PC, FastAPI, and the tunnel stay online. [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) |
| **Cloudflare Pages frontend + Google Cloud Run backend** | Cloud Run can run a CPU-only Docker image and has a usage-based free allowance. Billing must be enabled. Container builds, image storage, network traffic, and API usage can incur charges. [Cloud Run pricing](https://cloud.google.com/run/pricing) |

Render’s free web service has 512 MB of RAM, which is a poor starting point for PyTorch, ChromaDB, and the embedding model together. Hugging Face lists CPU Basic compute at no hourly charge and currently requires a paid plan to create a Docker Space. [Render pricing](https://render.com/pricing) · [Hugging Face Spaces](https://huggingface.co/docs/hub/en/spaces-overview)

### Frontend on Cloudflare Pages

In **Workers & Pages**, create a Pages project using Git integration and select your GitHub repository. Use these settings. [Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Pages build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/)

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `rag-frontend` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Build variable `NODE_VERSION` | `22` |
| Build variable `VITE_API_BASE_URL` | Your backend’s HTTPS origin, for example `https://your-backend.run.app` |

Redeploy the frontend when the backend URL changes. Use your actual Pages origin as the backend’s `CORS_ORIGINS` value. Match the scheme and hostname exactly and omit the trailing slash. GitHub Pages can also host the frontend with a [Vite build workflow](https://vite.dev/guide/static-deploy.html).

### Backend on your PC through a Quick Tunnel

1. Start FastAPI as described above. Set `CORS_ORIGINS` in `rag-backend/.env` to your Pages origin and restart FastAPI if you changed it.
2. Install `cloudflared` and start the tunnel in a separate terminal. [Cloudflare Quick Tunnel setup](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

   ```powershell
   cloudflared tunnel --url http://127.0.0.1:8000
   ```

3. Use the printed `https://…trycloudflare.com` URL for `VITE_API_BASE_URL` and redeploy Pages. If you restart the tunnel, update the build variable with the new URL.

### Backend on Google Cloud Run

1. Select a billing-enabled Google Cloud project. Enable Cloud Run, Cloud Build, Artifact Registry, Secret Manager, and Cloud Translation. Create a dedicated runtime service account in that project for Cloud Translation’s Application Default Credentials and grant it the Service Usage Consumer role on the project. Store your Gemini API key as a Secret Manager secret named `gemini-api-key` and grant that service account Secret Manager Secret Accessor on this secret. [Deploy from source](https://docs.cloud.google.com/run/docs/deploying-source-code) · [Cloud Translation authentication](https://docs.cloud.google.com/translate/docs/authentication) · [Cloud Run secrets](https://docs.cloud.google.com/run/docs/configuring/services/secrets)
2. Open the project in Cloud Shell or a Bash terminal with the Google Cloud CLI. Clone the GitHub repository if needed, then run the following from the project root. Substitute your service account email, Pages origin, region, and Gemini model URL. The included Dockerfile installs CPU-only PyTorch and listens on the port Cloud Run provides. [Cloud Run CLI options](https://docs.cloud.google.com/sdk/gcloud/reference/run/deploy)

   ```bash
   cd rag-backend
   PROJECT_ID='YOUR_PROJECT_ID'
   SERVICE_ACCOUNT="ask-my-doc@$PROJECT_ID.iam.gserviceaccount.com"
   FRONTEND_ORIGIN='https://YOUR_PROJECT.pages.dev'
   GEMINI_URL='https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'

   gcloud run deploy ask-my-doc-api --source . --project "$PROJECT_ID" --region us-central1 \
     --cpu 1 --memory 2Gi --concurrency 1 --min 0 --max 1 --timeout 300 \
     --service-account "$SERVICE_ACCOUNT" \
     --set-secrets 'GEMINI_API_KEY=gemini-api-key:1' \
     --set-env-vars "GEMINI_API_URL=$GEMINI_URL,CORS_ORIGINS=$FRONTEND_ORIGIN" \
     --allow-unauthenticated
   ```

3. Open `/docs` on the service URL printed by Cloud Run. Set that service URL as `VITE_API_BASE_URL` in Pages and redeploy. Test by uploading a small public PDF and asking a question from the live site. If an instance restarts or scales to zero, its Chroma index is lost and users must upload their PDF again. [Cloud Run instance lifecycle](https://docs.cloud.google.com/run/docs/overview/what-is-cloud-run)

### Demo limits

Both public demo routes expose the API to callers. CORS controls which browser origins can read responses and provides no authentication. Use public sample PDFs for a short demo, and add authentication, upload limits, and rate limits before wider sharing. The app sends document text to Cloud Translation and retrieved excerpts to Gemini. Gemini and Translation usage have separate limits and pricing, regardless of where you host FastAPI. [Gemini pricing](https://aistudio.google.com/docs/pricing) · [Cloud Translation pricing](https://cloud.google.com/products/translate/pricing)

## API

| Method and path | Request |
| --- | --- |
| `GET /docs` | Interactive OpenAPI documentation |
| `POST /process_text` | JSON with `text` and optional `filename`. Returns a `file_id`. |
| `POST /ask` | Form data with `file_id`, `query` in English, and optional `target_lang`. |
| `POST /cleanup` | Form data with `file_id` to delete the corresponding Chroma collection. |
