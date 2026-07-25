# Vercel Deployment Guide for Admin Panel (`admin_frontend`)

This guide explains how to deploy the **PluginAI Admin Panel** as a standalone, production-ready web application on Vercel.

---

## 1. Project Configuration Overview

The `admin_frontend` folder is configured as a standalone Next.js App Router project:

- **Framework**: Next.js 16 (Turbopack)
- **Root Directory**: `admin_frontend`
- **Build Command**: `npm run build` or `next build`
- **Output Directory**: `.next`

---

## 2. Environment Variables

Set the following Environment Variable in your Vercel Project Settings (**Settings > Environment Variables**):

| Variable Name | Environment | Value | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Production, Preview, Development | `https://api.pluginai.space` | The live FastAPI backend URL |

> **Note**: Do not add a trailing slash (`/`) to `NEXT_PUBLIC_API_URL`. The client automatically sanitizes URLs.

---

## 3. Deploying via Vercel CLI

1. Open your terminal in the `admin_frontend` directory:
   ```bash
   cd admin_frontend
   ```

2. Run Vercel deployment:
   ```bash
   npx vercel
   ```

3. Deploy to production:
   ```bash
   npx vercel --prod
   ```

---

## 4. Deploying via Vercel Dashboard (GitHub Integration)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New Project**.
2. Select your repository.
3. In **Root Directory**, click Edit and select `admin_frontend`.
4. Add the Environment Variable `NEXT_PUBLIC_API_URL = https://api.pluginai.space`.
5. Click **Deploy**.

---

## 5. Security & Headers

The included `vercel.json` automatically configures HTTP Security Headers for production:
- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
