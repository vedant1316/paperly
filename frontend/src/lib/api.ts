const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface User {
  id: string;
  name: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  content: string;
  owner_id: string;
  owner_name: string;
  created_at: string | null;
  updated_at: string | null;
  access_type: "owned" | "shared";
}

export interface DocumentListResponse {
  owned: DocumentItem[];
  shared: DocumentItem[];
}

export async function fetchUsers(): Promise<User[]> {
  const res = await fetch(`${API_URL}/api/users`);
  if (!res.ok) {
    throw new Error(`Failed to fetch users: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchDocuments(userId: string): Promise<DocumentListResponse> {
  const res = await fetch(`${API_URL}/api/documents?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch documents: ${res.statusText}`);
  }
  return res.json();
}

export async function createDocument(userId: string, title?: string): Promise<DocumentItem> {
  const res = await fetch(`${API_URL}/api/documents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: userId,
      title: title && title.trim() ? title.trim() : "Untitled Document",
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to create document: ${res.statusText}`);
  }
  return res.json();
}

export async function renameDocument(
  documentId: string,
  userId: string,
  title: string
): Promise<DocumentItem> {
  const res = await fetch(`${API_URL}/api/documents/${documentId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: userId,
      title: title && title.trim() ? title.trim() : "Untitled Document",
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to rename document: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchDocument(documentId: string, userId?: string): Promise<DocumentItem> {
  const url = userId
    ? `${API_URL}/api/documents/${documentId}?user_id=${encodeURIComponent(userId)}`
    : `${API_URL}/api/documents/${documentId}`;
  const res = await fetch(url);
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to fetch document: ${res.statusText}`);
  }
  return res.json();
}

export interface UpdateDocumentPayload {
  title?: string;
  content?: string;
}

export async function updateDocument(
  documentId: string,
  userId: string,
  data: UpdateDocumentPayload
): Promise<DocumentItem> {
  const res = await fetch(`${API_URL}/api/documents/${documentId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: userId,
      ...data,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to update document: ${res.statusText}`);
  }
  return res.json();
}

export async function importDocument(
  userId: string,
  file: File
): Promise<DocumentItem> {
  const formData = new FormData();
  formData.append("user_id", userId);
  formData.append("file", file);

  const res = await fetch(`${API_URL}/api/documents/import`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Failed to import document: ${res.statusText}`);
  }
  return res.json();
}


