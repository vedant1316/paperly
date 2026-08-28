from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, Base, get_db
import models

# Predefined seeded users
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
                # Also check by name in case id format differed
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
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "*",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "Paperly FastAPI backend is running"}

@app.get("/api/users")
def get_users(db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    return [{"id": u.id, "name": u.name} for u in users]
