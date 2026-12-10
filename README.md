# FileVault

FileVault is a local-first file management app with a React interface and a Node.js HTTP API. The backend uses Node.js built-in modules only; account and file metadata are stored in `backend/data/store.json`, and uploaded file contents are stored under `backend/uploads/`. **MySQL is not used.**

## Requirements

- Node.js 18 or newer
- npm

## Setup

1. Copy `.env.example` to `.env`.
2. Set `SESSION_SECRET` to a long random value. Set `FILE_ENCRYPTION_KEY` to exactly 64 hexadecimal characters (32 bytes). For example, generate values with:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Run the command separately for each secret. Keep `.env` private and backed up; losing the encryption key means encrypted files cannot be recovered.
3. Install workspace dependencies and start both services:

   ```sh
   npm install
   npm run dev
   ```

4. Open the Vite URL shown in the terminal (normally `http://localhost:5173`) and create an account.

The API listens on port 4000 by default. `PORT`, `MAX_FILE_SIZE_MB`, and `STORAGE_LIMIT_GB` can be set in `.env`. `FRONTEND_ORIGIN` sets the allowed frontend origin and the base URL used when generating share links; it defaults to `http://localhost:5173`. Vite calls `http://localhost:4000`; set `VITE_API_URL` in the frontend environment if the API runs elsewhere.

## Features

- Registration and sign-in with scrypt password hashes and signed, HttpOnly session cookies.
- File upload with drag and drop, progress reporting, chunked pause/resume/cancel, folder selection, and optional AES-256-GCM encryption.
- File listing, searching, downloads, folder creation, soft-delete, restore, and permanent deletion.
- SHA-256 integrity verification and per-file encryption/decryption.
- Expiring public or password-protected share links with revoke controls and download permissions. Private-link passwords are scrypt-hashed; access grants stay in page memory and expire with the link.
- Browser previews for PDF, text/CSV, common image, audio, and video formats; view-only links cannot use the download endpoint.
- Activity history, account profile and password settings, and storage usage.
- Local JSON metadata and local file content; no database server is required.

## Storage and security notes

- JSON metadata is written to `backend/data/store.json`; upload blobs are written to `backend/uploads/`.
- Runtime data, uploaded files, and `.env` are excluded from Git. The backend creates an empty data store when it starts.
- Account and private-share passwords are never stored in plaintext. Private-share unlock grants are held in page memory so reopening a link prompts for its password again. Encrypted file contents use AES-256-GCM with a per-user derived key; the key source is `FILE_ENCRYPTION_KEY`.
- Back up the data directory, uploaded files, and encryption key together. Keep the key outside source control.
- This project is intended for local development. Before exposing it to a public network, add HTTPS, origin restrictions, rate limiting, backup/restore procedures, and operational monitoring.