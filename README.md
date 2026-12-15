# Catalyst Editorial (Blog Application)

A modern, full-stack React + Vite + Appwrite + SQLite blogging platform featuring an analytics dashboard, dedicated Author Workspace, real-time likes and comments, view tracking, text-to-speech, reading progress, and Email/Password + Google OAuth 2.0 authentication.

## Running Locally

```bash
npm install
npm run dev
```

For production build and standalone server:

```bash
npm run build
npm run server
```

## Google OAuth 2.0 Configuration

Google Sign-In supports two integration modes (configured via `.env`, without exposing secrets to frontend bundles):

### Option 1: Backend Google OAuth 2.0 + PKCE (Recommended)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Navigate to **APIs & Services → OAuth consent screen** and configure your app (External/Internal) with `openid`, `email`, and `profile` scopes.
3. Navigate to **APIs & Services → Credentials → Create Credentials → OAuth client ID** (**Web application**).
4. Add **Authorized JavaScript origins**:
   - Local development: `http://localhost:5173`
   - Standalone server: `http://localhost:4000`
   - Production domain: `https://your-domain.com`
5. Add **Authorized redirect URIs**:
   - Local development: `http://localhost:5173/api/auth/google/callback`
   - Standalone server: `http://localhost:4000/api/auth/google/callback`
   - Production domain: `https://your-domain.com/api/auth/google/callback`
6. Add the credentials to `.env` (keep `GOOGLE_CLIENT_SECRET` server-side only — never prefix with `VITE_`):
   ```env
   GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   # Optional:
   # AUTH_SESSION_SECRET="long-random-secret"
   # APPWRITE_API_KEY="your-appwrite-server-api-key"
   ```

### Option 2: Appwrite Console OAuth2

If you enable Google OAuth2 directly in your Appwrite Console under **Auth → Settings → OAuth2 Providers**, set:
```env
VITE_APPWRITE_GOOGLE_OAUTH="true"
```
and register Appwrite's callback URL in Google Cloud Console.
