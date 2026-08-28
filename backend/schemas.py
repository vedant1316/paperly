from typing import Optional, List
from pydantic import BaseModel

class UserOut(BaseModel):
    id: str
    name: str

    class Config:
        from_attributes = True

class DocumentCreate(BaseModel):
    title: Optional[str] = "Untitled Document"
    user_id: str

class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    user_id: str

class DocumentOut(BaseModel):
    id: str
    title: str
    content: str
    owner_id: str
    owner_name: str
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    access_type: str  # "owned" or "shared"

    class Config:
        from_attributes = True

class DocumentListResponse(BaseModel):
    owned: List[DocumentOut]
    shared: List[DocumentOut]
