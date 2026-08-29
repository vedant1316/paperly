import os
import html
import re
import markdown
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import FastAPI, Depends, HTTPException, status, Query, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, Base, get_db
import models
import schemas

INITIAL_USERS = [
    {"id": "alex", "name": "Alex"},
    {"id": "sam", "name": "Sam"},
    {"id": "jordan", "name": "Jordan"},
]

def init_db():
    Base.metadata.create_all(bind=engine)
    db = next(get_db())
    try:
        for user_data in INITIAL_USERS:
            existing_user = db.query(models.User).filter(models.User.id == user_data["id"]).first()
            if not existing_user:
                existing_by_name = db.query(models.User).filter(models.User.name == user_data["name"]).first()
                if not existing_by_name:
                    new_user = models.User(id=user_data["id"], name=user_data["name"])
                    db.add(new_user)
        db.commit()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(title="Paperly API", lifespan=lifespan)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def serialize_doc(doc: models.Document, access_type: str = "owned") -> dict:
    return {
        "id": doc.id,
        "title": doc.title,
        "content": doc.content,
        "owner_id": doc.owner_id,
        "owner_name": doc.owner.name if doc.owner else "Unknown",
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
        "updated_at": doc.updated_at.isoformat() if doc.updated_at else None,
        "access_type": access_type,
    }

def can_access(doc: models.Document, user_id: str, is_edit: bool = False) -> bool:
    if is_edit:
        return doc.owner_id == user_id
    if doc.owner_id == user_id:
        return True
    return any(share.user_id == user_id for share in doc.shares)

def convert_txt_to_html(text: str) -> str:
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    if not paragraphs:
        return ""
    html_paragraphs = []
    for p in paragraphs:
        escaped = html.escape(p).replace("\n", "<br/>")
        html_paragraphs.append(f"<p>{escaped}</p>")
    return "".join(html_paragraphs)

def convert_md_to_html(text: str) -> str:
    if not text.strip():
        return ""
    normalized = re.sub(r'([^\n])\n([*+\-]\s|\d+\.\s)', r'\1\n\n\2', text)
    return markdown.markdown(normalized, extensions=["extra", "sane_lists"])

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "Paperly FastAPI backend is running"}

@app.get("/api/users", response_model=List[schemas.UserOut])
def get_users(db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    return [{"id": u.id, "name": u.name} for u in users]

@app.get("/api/documents", response_model=schemas.DocumentListResponse)
def get_documents(user_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    if not user_id:
        return {"owned": [], "shared": []}

    owned_docs = (
        db.query(models.Document)
        .filter(models.Document.owner_id == user_id)
        .order_by(models.Document.updated_at.desc())
        .all()
    )

    shared_shares = (
        db.query(models.DocumentShare)
        .filter(models.DocumentShare.user_id == user_id)
        .all()
    )
    shared_docs = [s.document for s in shared_shares if s.document]
    # Sort shared docs by updated_at descending
    shared_docs.sort(key=lambda d: d.updated_at or datetime.min, reverse=True)

    return {
        "owned": [serialize_doc(d, "owned") for d in owned_docs],
        "shared": [serialize_doc(d, "shared") for d in shared_docs],
    }

@app.post("/api/documents", response_model=schemas.DocumentOut, status_code=status.HTTP_201_CREATED)
def create_document(doc_in: schemas.DocumentCreate, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == doc_in.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    title = doc_in.title.strip() if doc_in.title and doc_in.title.strip() else "Untitled Document"
    new_doc = models.Document(title=title, owner_id=doc_in.user_id, content="")
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    return serialize_doc(new_doc, "owned")

@app.post("/api/documents/import", response_model=schemas.DocumentOut, status_code=status.HTTP_201_CREATED)
async def import_document(
    user_id: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    filename = file.filename or ""
    name_part, ext = os.path.splitext(filename)
    ext = ext.lower()

    if ext not in [".txt", ".md"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Only .txt and .md files are supported."
        )

    title = name_part.strip() if name_part.strip() else "Untitled Document"

    try:
        raw_bytes = await file.read()
        try:
            raw_text = raw_bytes.decode("utf-8-sig")
        except UnicodeDecodeError:
            raw_text = raw_bytes.decode("latin-1", errors="replace")
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read uploaded file: {str(e)}"
        )

    if ext == ".txt":
        html_content = convert_txt_to_html(raw_text)
    elif ext == ".md":
        html_content = convert_md_to_html(raw_text)
    else:
        html_content = ""

    new_doc = models.Document(
        title=title,
        owner_id=user_id,
        content=html_content
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    return serialize_doc(new_doc, "owned")

@app.get("/api/documents/{id}", response_model=schemas.DocumentOut)
def get_document(id: str, user_id: Optional[str] = Query(None), db: Session = Depends(get_db)):
    doc = db.query(models.Document).filter(models.Document.id == id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if not user_id or not can_access(doc, user_id, is_edit=False):
        raise HTTPException(status_code=403, detail="Forbidden: You do not have access to this document")

    access_type = "owned" if (doc.owner_id == user_id) else "shared"
    return serialize_doc(doc, access_type)

@app.patch("/api/documents/{id}", response_model=schemas.DocumentOut)
def update_document(id: str, doc_in: schemas.DocumentUpdate, db: Session = Depends(get_db)):
    doc = db.query(models.Document).filter(models.Document.id == id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if not doc_in.user_id or not can_access(doc, doc_in.user_id, is_edit=True):
        raise HTTPException(status_code=403, detail="Forbidden: Only the document owner can modify this document")

    if doc_in.title is not None:
        clean_title = doc_in.title.strip()
        doc.title = clean_title if clean_title else "Untitled Document"

    if doc_in.content is not None:
        doc.content = doc_in.content

    doc.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(doc)
    return serialize_doc(doc, "owned")
