# 📄 Ajaia Take-Home — Collaborative Doc Editor (4-Hour Build Plan)

**You have ~4 hours. This doc exists to stop you from re-deciding scope mid-build.**
Every choice below is picked for setup speed, not "best practice." If you deviate,
edit this file first so you don't drift.

---

## 1. Scope Decision (locked — do not revisit)

**Building:** create/rename/edit doc → rich text → import a .txt/.md file as a new
doc → share a doc with a second seeded user → persist everything → deploy live.

**Explicitly cutting** (state these in README + video, don't apologize for them):
- Real auth → **mocked login**: a dropdown to pick "who you are" from 2–3 seeded users
- .docx import → **.txt/.md only**, clearly labeled in the UI
- File attachments separate from documents → skip, import = "turns into a doc"
- Version history, comments, real-time collab, role-based permissions → all out of scope
- Automated test suite → **one** meaningful test only (permission check), not full coverage

If you're tempted to add anything not listed above, don't — you don't have the hours.

---

## 2. Tech Stack (optimized for one deploy, zero DevOps)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js** (App Router) | frontend + API routes in one repo, one Vercel deploy |
| Editor | **TipTap** | gives bold/italic/underline/headings/lists out of the box, minimal setup |
| DB | **Supabase (Postgres)** | free tier, hosted instantly, no local DB setup, SQL editor for schema |
| Deploy | **Vercel** | connects to GitHub repo, live URL in ~2 minutes |
| Auth | None — mocked user picker stored in a cookie | real auth burns an hour you don't have |
| Testing | **Vitest** | fastest test runner to wire into a Next.js project |

Don't swap any of these mid-build to something "better" — speed of setup is the
only criterion that matters right now.

---

## 3. Data Model

Run this directly in the Supabase SQL editor (skip Prisma/migrations — no time):

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Untitled Document',
  content text not null default '',  -- store TipTap HTML output directly
  owner_id uuid references users(id) not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table document_shares (
  document_id uuid references documents(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  primary key (document_id, user_id)
);

-- seed 2-3 fake users right now so login has something to pick from
insert into users (name) values ('Alex'), ('Sam'), ('Jordan');
```

No `attachments` table — importing a file just creates a row in `documents`
directly. Don't over-model this.

---

## 4. API Routes

```text
GET  /api/documents            → owned docs + shared-with-me docs (tag each: "owned"/"shared")
POST /api/documents            → { title } → creates empty doc, owner = current mock user
GET  /api/documents/:id        → 403 if not owner and not in document_shares
PATCH /api/documents/:id       → { title?, content? } → owner-only for now, keep it simple
POST /api/documents/:id/share  → { userId } → inserts into document_shares
POST /api/documents/import     → multipart file (.txt/.md) → reads text server-side,
                                  creates a new document with that content, returns doc id
```

Access check used by both GET and PATCH — this is the one thing worth a real test:

```ts
function canAccess(doc, userId) {
  return doc.owner_id === userId || sharedUserIds(doc.id).includes(userId);
}
```

---

## 5. Minute-by-Minute Plan (240 min total)

| Time | Task |
|---|---|
| 0:00–0:20 | Scaffold Next.js app, create Supabase project, run schema SQL above, set env vars, push empty repo to GitHub, connect to Vercel and confirm a live URL works **before building anything** — this de-risks the "live deployment" requirement immediately |
| 0:20–1:00 | Mock login (dropdown of seeded users → sets a cookie), dashboard listing owned + shared docs, create doc button, rename inline |
| 1:00–1:50 | Wire up TipTap editor, save content to `documents.content` on a debounce or explicit Save button, reload confirms persistence |
| 1:50–2:30 | File import: upload input → API route reads .txt/.md → creates new document → redirects into editor |
| 2:30–3:10 | Sharing: share button + user picker on a doc → dashboard visually separates "Owned by you" vs "Shared with you" → access check enforced on GET/PATCH |
| 3:10–3:30 | Write the one automated test for `canAccess()` — owner can access, shared user can access, random third user cannot |
| 3:30–3:50 | Write README.md, ARCHITECTURE.md, AI-WORKFLOW.md, SUBMISSION.md (templates below) |
| 3:50–4:00 | Final Vercel deploy check with fresh eyes, take 2–3 screenshots, record the 3–5 min Loom, drop everything in the Drive folder |

**If something's not done by its time box, cut it and move on — a demo-able 80%
beats a broken 100%.**

---

## 6. Deliverable Checklist (map directly to the assignment)

- [ ] Source code (the repo)
- [ ] `README.md` — setup/run instructions + which file types are supported for import
- [ ] `ARCHITECTURE.md` — what you prioritized and why (this doc's scope section is your draft)
- [ ] `AI-WORKFLOW.md` — see template below
- [ ] `SUBMISSION.md` — plain list of what's included + what's working/incomplete/next
- [ ] Live Vercel URL
- [ ] Walkthrough video link (3–5 min, unlisted Loom/YouTube)
- [ ] Screenshots or GIF if any setup step isn't obvious
- [ ] One Google Drive folder containing all of the above

### AI-WORKFLOW.md template (fill in honestly, keep it short)

```markdown
## AI Tools Used
[e.g. Claude/Cursor/Copilot — name them]

## Where AI sped things up
[e.g. scaffolding the TipTap integration, writing the Supabase schema, drafting this README]

## What I changed or rejected from AI output
[be specific — e.g. "AI suggested full RBAC, I simplified to owner/shared binary
access because of the time box"]

## How I verified correctness
[e.g. manually tested share flow with two seeded users in two browser profiles,
ran the Vitest suite, checked persistence via page refresh]
```

### SUBMISSION.md template

```markdown
## What's working
- Create/rename/edit documents with rich text (bold, italic, underline, headings, lists)
- Import .txt/.md files as new documents
- Share a document with another seeded user; owned vs shared shown separately
- Data persists across refresh (Supabase Postgres)
- One automated test covering document access control

## What's incomplete
[be honest — list it]

## What I'd build next with 2-4 more hours
[e.g. real auth, .docx import, version history, better editor toolbar UX]
```

---

## 7. Fastest Path if You Fall Behind

If you're at 3:00 and sharing isn't done yet: **ship create/edit/import/persist
first, cut sharing down to "owner-only, share button exists but only adds a row
with no UI distinction yet."** A working core with one weak feature beats a broken
build — say so explicitly in SUBMISSION.md rather than hiding it.
