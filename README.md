# DocChat RAG

Upload a PDF, ask questions about it, and get answers grounded in the document, with the page numbers they came from.

## Features

- Email/password sign-up and login with JWT sessions
- PDF upload (up to 10 MB), with drag-and-drop
- Text extraction, chunking with overlap, and embeddings with `all-MiniLM-L6-v2`
- Semantic search over each document's chunks in ChromaDB
- Answers from Google Gemini, restricted to the retrieved context, with page citations
- Says "I could not find this in the document." when the answer isn't in the PDF
- Multi-document chat, saved conversations, and a history view
- Dashboard with usage stats, document library, and account settings

## Architecture

```
React (Vite)  ──►  Express API (MongoDB)  ──►  FastAPI RAG service (ChromaDB + Gemini)
   frontend/            backend/                         rag-service/
```

- **frontend/**: React 19, React Router, plain CSS.
- **backend/**: Express 5, Mongoose, JWT auth, multer for uploads. Owns users, documents, and chat history. Every route is scoped to the logged-in user.
- **rag-service/**: FastAPI. Ingests PDFs, stores vectors, and calls Gemini to answer. Stateless apart from the Chroma folder.

## Live demo (temporary)

Try the app here: https://operating-changelog-elsewhere-magnificent.trycloudflare.com

This link runs on the author's computer, so it is only available while the author is presenting. It may be offline, and the address changes each time the tunnel is restarted.

### How to share the live demo

1. Start MongoDB, the RAG service, the backend, and the frontend (see [Running locally](#running-locally)).
2. Install the tunnel tool once: `brew install cloudflared`
3. Start the public link:

   ```bash
   cloudflared tunnel --protocol http2 --url http://localhost:5173
   ```

4. Copy the `https://...trycloudflare.com` address from the output and share it.

If the link shows error 1033, the tunnel has stopped. Run the command again and share the new address.

## Running locally

You need Node 20+, Python 3.11+, and a MongoDB database (local or Atlas).

### 1. RAG service (port 8000)

```bash
cd rag-service
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # then add your GEMINI_API_KEY
uvicorn main:app --port 8000
```

The first run downloads the embedding model (~90 MB).

### 2. Backend (port 5001)

```bash
cd backend
npm install
cp .env.example .env              # set MONGO_URI and JWT_SECRET
npm start
```

### 3. Frontend (port 5173)

```bash
cd frontend
npm install
cp .env.example .env              # optional, defaults to localhost:5001
npm run dev
```

Open http://localhost:5173, create an account, upload a PDF, and ask a question.

## Environment variables

| Service | Variable | Purpose |
| --- | --- | --- |
| rag-service | `GEMINI_API_KEY` | Google Gemini API key |
| rag-service | `GEMINI_MODEL` | Optional model override |
| backend | `MONGO_URI` | MongoDB connection string |
| backend | `JWT_SECRET` | Signs login tokens (required) |
| backend | `RAG_SERVICE_URL` | Where the FastAPI service runs |
| backend | `CLIENT_URL` | Frontend origin allowed by CORS |
| frontend | `VITE_API_URL` | Backend base URL, e.g. `https://api.example.com/api` |

Never commit `.env` files. They are ignored by `.gitignore`.

## API overview

All routes except `/api/auth/*` require `Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Get a token |
| GET | `/api/auth/me` | Current user |
| POST | `/api/upload` | Upload and index a PDF |
| GET | `/api/documents` | List your documents |
| DELETE | `/api/documents/:id` | Delete a document and its chats |
| POST | `/api/ask` | Ask a question about a document |
| GET | `/api/stats` | Dashboard counters |
| GET | `/api/conversations` | List conversations |
| GET | `/api/conversations/:id` | Messages in a conversation |
| DELETE | `/api/conversations/:id` | Delete a conversation |

## Project structure

```
backend/
  config/       database connection
  middleware/   JWT auth, upload handling
  models/       User, Document, Message
  routes/       auth and rag routes
  utils/        RAG service client, validation
frontend/
  src/
    components/ layout, route guard, shared UI
    lib/        API client, session, config
    pages/      login, register, dashboard, documents, chat, history, settings
rag-service/
  main.py       FastAPI app (ingest, ask, delete)
  requirements.txt
```

## Notes and limitations

- Scanned PDFs with no selectable text can't be read (no OCR yet).
- Only PDF files are supported.
- Chroma data is stored on local disk, so it must persist between deploys.
