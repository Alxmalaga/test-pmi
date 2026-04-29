
<div align="center">
  <img src="https://img.shields.io/badge/PMI%20CMS-Admin%20Guide-blueviolet" alt="PMI CMS" />
</div>

# 🗂️ PMI CMS — Usage Guide

> **A modern, file-based CMS for the PMI static site.**

A lightweight, browser-based admin panel that edits your site content live, with every change reviewed and backed up. All navigation and content are managed in one place, with instant preview and safe publishing.


---

## 🏗️ Architecture Overview

<details>
<summary><strong>System Diagram</strong> (click to expand)</summary>

```mermaid
graph TD
  Browser-->|Admin UI|Site_Server
  Browser-->|API Calls|CMS_Backend
  CMS_Backend-->|Reads/Writes|File_System
  Site_Server-->|Serves|Public_Site
```
</details>

| Server                      | Port   | What it does                                                                 | Start command      |
|-----------------------------|--------|------------------------------------------------------------------------------|--------------------|
| **Site / admin UI**         | 8080   | Serves the public site, admin SPA at `/admin/`, and preview iframes          | `npm run dev`      |
| **CMS backend** (Express)   | 4000   | REST API at `/api/*` — reads/writes content, diffs, backups, git status      | `npm run cms`      |

The admin SPA (browser) calls the CMS backend via CORS. The backend is locked to `127.0.0.1` and only allows origins `localhost:8080` / `127.0.0.1:8080`.


---

## ⚙️ Requirements

- Node.js 18+
- npm


---

## 🚀 First-time Setup

```bash
npm install
# optional: seed content/*.json from existing HTML pages
npm run cms:migrate:dry   # preview what would be extracted
npm run cms:migrate       # actually write content/<slug>.json files
```


---

## 🛠️ Daily Workflow

Open **two terminals** in the project root:

```bash
# terminal 1 — public site + admin UI
npm run dev

# terminal 2 — CMS API
npm run cms
```

Then open: [http://127.0.0.1:8080/admin/](http://127.0.0.1:8080/admin/)

> **Tip:** Keep both running while editing. If either stops, the admin UI will throw `Failed to fetch` errors.


---

## 🖥️ Admin UI Tour

The sidebar has six main views:


### 🏠 Dashboard (`#/`)
Overview and quick links.

### 📄 Pages (`#/pages`)
Lists every page with a `content/<slug>.json` file. Click a row to edit.

### ✏️ Page Editor (`#/page/<slug>`)
Form on the left, live preview on the right.
- Edit fields → preview refreshes automatically (debounced)
- **Save…** runs a diff and shows changes before writing
- Approve → backend commits the change, backup is snapshotted

### 🖼️ Images (`#/images`)
Browse and upload to `assets/images/<subdir>/`. Uploads are resized/optimized automatically.

### 🧭 Navigation (`#/nav`)
Edit the main site menu. Updates both `components/header.html` and `content/_nav.json`. Supports labels, hrefs, reordering, nesting, and delete. All changes go through diff-review.

### 🆕 New Page (`#/new`)
Create a new page from a template. Writes both `content/<slug>.json` and `<slug>/index.html` in one diff.

### 🚀 Publish (`#/publish`)
Shows `git status`, lets you select changed files, write a commit message, and dry-run or publish. Runs `git add`/`git commit`/`git push` on the backend.


---

## 🛡️ How Edits Stay Safe

1. **Diff before write** — Every save POSTs to a diff endpoint, returns a `token` and a list of changes, shows them in a modal, and only commits on confirmation (`POST /api/confirm` with the token).
2. **Automatic backups** — Before any file is overwritten, it's snapshotted into `backups/` (see `cms/lib/backup.js`).
3. **Previews are isolated** — Draft previews are rendered from `cms-preview/<slug>/` (ignored by the public site). They don't touch real content until you save.

---

## ✨ Key Features

| Feature         | Description                                      |
|-----------------|--------------------------------------------------|
| Live Preview    | See changes instantly in the page editor         |
| Diff Review     | Approve line-by-line changes before saving       |
| Backups         | Every save creates a timestamped backup          |
| REST API        | Edit content via /api/* endpoints                |
| SPA Admin UI    | Modern single-page app for content management    |
| Git Integration | Commit and push changes from the admin UI        |


---

## 📝 Enabling the Publish Feature

> **Note:** The Publish tab requires your project to be a Git repository.
>
> If you see:
> `Not a git repository yet — run git init in the project root to enable Publish.`
>
> Run the following in your project root:
>
> ```bash
> git init
> ```
>
> This enables version control and allows the CMS to commit and push changes directly from the admin UI.

---

## 📁 Directory Layout

```
admin/          SPA: index.html + app.js (router) + views/*.js
cms/
  server.js     Express entry, mounts all routes
  routes/       pages, diff, images, nav, preview, publish
  lib/          contentStore, diffEngine, backup, gitOps, headerRewriter, imagePipeline, schema
  migrate/      one-shot extractor: HTML pages → content/*.json
content/        canonical JSON per page (what the site reads at runtime)
components/     header.html, footer.html (shared chrome)
assets/images/  uploaded/managed images
backups/        automatic pre-write snapshots
cms-preview/    ephemeral draft previews (safe to delete)
```

## API cheat sheet (port 4000)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | liveness probe |
| GET | `/api/pages` | list pages |
| GET | `/api/pages/:slug` | read one page |
| POST | `/api/diff` | diff proposed page content → `{ token, changes }` |
| PUT | `/api/pages/:slug` | commit a previously-diffed token |
| POST | `/api/pages` | create a new page |
| DELETE | `/api/pages/:slug` | delete a page |
| GET | `/api/nav` | read navigation |
| PUT | `/api/nav` | diff navigation change → `{ token, changes }` |
| POST | `/api/confirm` | commit any pending token (nav, new-page, etc.) |
| GET | `/api/images` | list images |
| POST | `/api/images` | upload (multipart `file` + `subdir`) |
| POST | `/api/preview` | write `cms-preview/<slug>/{index.html,data.json}` |
| GET | `/api/status` | `git status` summary |
| POST | `/api/publish` | stage + commit + push (supports `dry: true`) |

All JSON bodies; all mutations are diff-then-confirm except image upload and publish.

## Troubleshooting

**`Failed to fetch` / `ERR_CONNECTION_REFUSED` on 127.0.0.1:4000**
CMS backend isn't running. `npm run cms`.

**`Cannot GET /` when opening http://127.0.0.1:4000/**
Expected — the CMS serves `/api/*` only. The admin UI is on port 8080.

**`Cannot GET /cms-preview/...` in the preview iframe**
live-server on 8080 isn't running, or it's ignoring dotfiles. Make sure `npm run dev` is up and the preview directory is `cms-preview/` (no leading dot).

**Save fails with "token expired or invalid"**
Tokens are short-lived. Click Save again to get a fresh diff.

**Port already in use**
Something else is on 4000 or 8080. Kill the stray process or change the port: edit `PORT` in `cms/server.js`, and update `BASE` in `admin/api.js` + the preview URL in `admin/views/page-editor.js`.

**Image upload 500s**
Check that `sharp` installed correctly (`npm rebuild sharp`). Native binary; sometimes needs a rebuild after Node upgrades.

## Don't commit these

Add to `.gitignore` if not already there:

```
cms-preview/
backups/
node_modules/
```
