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

## 2. Tech Stack (optimized for fast setup and decoupled architecture)

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js** (App Router, TypeScript) | clean component-based frontend, TipTap integration |
| Editor | **TipTap** | gives bold/italic/underline/headings/lists out of the box, minimal setup |
| Backend | **FastAPI** (Python) | clean, lightweight REST API with automatic docs and fast startup |
| DB | **SQLite** (via SQLAlchemy) | zero-setup local persistence, automatic table creation and seeding |
| Deploy | **Vercel** (Frontend) + **FastAPI Host** (Backend) | independent deployments |
| Auth | None — mocked user picker persisted locally | real auth burns an hour you don't have |
| Testing | **Vitest** | fast test runner for permissions test |

---

## 3. Implementation Architecture Deviation

Paperly uses a dedicated **FastAPI (Python)** backend with **SQLite (SQLAlchemy)** instead of the reference's combined Next.js API Routes + Supabase/PostgreSQL setup, while preserving all required application functionality and scope. The frontend and backend remain independently runnable with CORS configured.

---

## 4. Data Model

SQLite schema managed automatically by SQLAlchemy on backend startup:

```sql
create table users (
  id text primary key,
  name text not null
);

create table documents (
  id text primary key,
  title text not null default 'Untitled Document',
  content text not null default '',  -- store TipTap HTML output directly
  owner_id text not null references users(id),
  created_at datetime default current_timestamp,
  updated_at datetime default current_timestamp
);

create table document_shares (
  document_id text not null references documents(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  primary key (document_id, user_id)
);

-- seed fake users automatically on startup
insert into users (id, name) values 
  ('alex-id', 'Alex'), 
  ('sam-id', 'Sam'), 
  ('jordan-id', 'Jordan');
```

No `attachments` table — importing a file just creates a row in `documents`
directly. Don't over-model this.

---

## 5. API Routes (FastAPI)

```text
GET    /api/documents            → owned docs + shared-with-me docs (tag each: "owned"/"shared")
POST   /api/documents            → { title } → creates empty doc, owner = current mock user
GET    /api/documents/{id}        → 403 if not owner and not in document_shares
PATCH  /api/documents/{id}       → { title?, content? } → owner-only, keep it simple
POST   /api/documents/{id}/share  → { userId } → inserts into document_shares
POST   /api/documents/import     → multipart file (.txt/.md) → reads text server-side,
                                   creates a new document with that content, returns doc id
```

Access check used by GET and PATCH — this is the one thing worth a real test:

```python
def can_access(doc, user_id, is_edit=False):
    if is_edit:
        return doc.owner_id == user_id
    return doc.owner_id == user_id or user_id in [s.user_id for s in doc.shares]
```

---

## 6. Minute-by-Minute Plan (240 min total)

| Time | Task |
|---|---|
| 0:00–0:20 | Scaffold Next.js frontend and FastAPI backend, configure SQLite + SQLAlchemy with auto-seeding, verify frontend-to-backend communication |
| 0:20–1:00 | Mock login (dropdown of seeded users → persisted locally), dashboard listing owned + shared docs, create doc button, rename inline |
| 1:00–1:50 | Wire up TipTap editor, save content to `documents.content` on an explicit Save button, reload confirms persistence |
| 1:50–2:30 | File import: upload input → backend API reads .txt/.md → creates new document → redirects into editor |
| 2:30–3:10 | Sharing: share button + user picker on a doc → dashboard visually separates "Owned by you" vs "Shared with you" → access check enforced on GET/PATCH |
| 3:10–3:30 | Write the one automated test for access control — owner can access, shared user can access, random third user cannot |
| 3:30–3:50 | Write documentation: README.md, ARCHITECTURE.md, AI-WORKFLOW.md, SUBMISSION.md |
| 3:50–4:00 | Final verification check, screenshots, record walkthrough video |

**If something's not done by its time box, cut it and move on — a demo-able 80%
beats a broken 100%.**

---

## 7. Deliverable Checklist (map directly to the assignment)

- [ ] Source code (the repo)
- [ ] `README.md` — setup/run instructions + which file types are supported for import
- [ ] `ARCHITECTURE.md` — what you prioritized and why
- [ ] `AI-WORKFLOW.md` — AI tools used, changes/rejections, verification
- [ ] `SUBMISSION.md` — plain list of what's included + what's working/incomplete/next
- [ ] Live URL / Deployment details
- [ ] Walkthrough video link
- [ ] Screenshots if any setup step isn't obvious

---

## 8. Fastest Path if You Fall Behind

If you're at 3:00 and sharing isn't done yet: **ship create/edit/import/persist
first, cut sharing down to "owner-only, share button exists but only adds a row
with no UI distinction yet."** A working core with one weak feature beats a broken
build — say so explicitly in SUBMISSION.md rather than hiding it.
