"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  DocumentItem,
  fetchUsers,
  fetchDocuments,
  createDocument,
  renameDocument,
  importDocument,
} from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // User state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);

  // Documents state
  const [ownedDocs, setOwnedDocs] = useState<DocumentItem[]>([]);
  const [sharedDocs, setSharedDocs] = useState<DocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Import state
  const [importing, setImporting] = useState<boolean>(false);

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>("");
  const [creating, setCreating] = useState<boolean>(false);

  // Rename Modal state
  const [renamingDoc, setRenamingDoc] = useState<DocumentItem | null>(null);
  const [renameTitle, setRenameTitle] = useState<string>("");
  const [renaming, setRenaming] = useState<boolean>(false);

  // Load available users and saved user from localStorage
  useEffect(() => {
    const loadInitialState = async () => {
      try {
        const users = await fetchUsers();
        setAvailableUsers(users);

        const savedUserStr = localStorage.getItem("paperly_user");
        if (savedUserStr) {
          try {
            const savedUser = JSON.parse(savedUserStr);
            if (savedUser && savedUser.id) {
              setCurrentUser(savedUser);
            }
          } catch (e) {
            localStorage.removeItem("paperly_user");
          }
        }
      } catch (err: any) {
        // Fallback seeded users if backend is starting
        setAvailableUsers([
          { id: "alex", name: "Alex" },
          { id: "sam", name: "Sam" },
          { id: "jordan", name: "Jordan" },
        ]);
      } finally {
        setLoadingUsers(false);
      }
    };

    loadInitialState();
  }, []);

  // Fetch documents whenever currentUser changes
  const loadDocuments = useCallback(async (userId: string) => {
    setLoadingDocs(true);
    setError(null);
    try {
      const data = await fetchDocuments(userId);
      setOwnedDocs(data.owned || []);
      setSharedDocs(data.shared || []);
    } catch (err: any) {
      setError(err.message || "Failed to load documents");
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadDocuments(currentUser.id);
    }
  }, [currentUser, loadDocuments]);

  // User Selection Handler
  const handleSelectUser = (user: User) => {
    localStorage.setItem("paperly_user", JSON.stringify(user));
    setCurrentUser(user);
  };

  // Switch User Handler
  const handleSwitchUser = () => {
    localStorage.removeItem("paperly_user");
    setCurrentUser(null);
    setOwnedDocs([]);
    setSharedDocs([]);
  };

  // Create Document Handler
  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setCreating(true);
    setError(null);
    try {
      const doc = await createDocument(currentUser.id, newTitle);
      setOwnedDocs((prev) => [doc, ...prev]);
      setIsCreateOpen(false);
      setNewTitle("");
      router.push(`/documents/${doc.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create document");
    } finally {
      setCreating(false);
    }
  };

  // Start Rename Handler
  const handleOpenRename = (doc: DocumentItem) => {
    setRenamingDoc(doc);
    setRenameTitle(doc.title);
  };

  // Save Rename Handler
  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !renamingDoc) return;

    setRenaming(true);
    setError(null);
    try {
      const updated = await renameDocument(renamingDoc.id, currentUser.id, renameTitle);
      // Update local state without full reload
      setOwnedDocs((prev) =>
        prev.map((d) => (d.id === updated.id ? { ...d, title: updated.title, updated_at: updated.updated_at } : d))
      );
      setRenamingDoc(null);
    } catch (err: any) {
      setError(err.message || "Failed to rename document");
    } finally {
      setRenaming(false);
    }
  };

  // Import Handlers
  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    const filename = file.name.toLowerCase();
    if (!filename.endsWith(".txt") && !filename.endsWith(".md")) {
      setError("Unsupported file format. Only .txt and .md files are supported.");
      return;
    }

    setImporting(true);
    setError(null);
    try {
      const newDoc = await importDocument(currentUser.id, file);
      setOwnedDocs((prev) => [newDoc, ...prev]);
      router.push(`/documents/${newDoc.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to import document");
    } finally {
      setImporting(false);
    }
  };

  // Format date helper
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Just now";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return dateStr;
    }
  };

  // Screen 1: Who are you? (Mock User Selection)
  if (!currentUser) {
    return (
      <div className="login-screen-container">
        <div className="login-card">
          <div style={{ fontSize: "36px", marginBottom: "8px" }}>📄</div>
          <h1 className="login-title">Who are you?</h1>
          <p className="login-subtitle">
            Select a seeded user to explore Paperly with mocked permissions.
          </p>

          {loadingUsers ? (
            <p style={{ color: "var(--text-secondary)" }}>Loading users...</p>
          ) : (
            <div className="user-select-list">
              {availableUsers.map((user) => (
                <button
                  key={user.id}
                  className="user-select-item"
                  onClick={() => handleSelectUser(user)}
                  id={`user-select-${user.id}`}
                >
                  <div className="user-avatar">{user.name.charAt(0)}</div>
                  <span>{user.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Screen 2: Dashboard
  return (
    <div>
      {/* Header */}
      <header className="app-header">
        <div className="brand-logo" onClick={() => router.push("/")}>
          <span className="brand-icon">📄</span>
          <span>Paperly</span>
        </div>

        <div className="header-user-info">
          <div className="user-badge" id="current-user-badge">
            <div className="user-avatar">{currentUser.name.charAt(0)}</div>
            <span>{currentUser.name}</span>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleSwitchUser}
            id="switch-user-btn"
          >
            Switch User
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="dashboard-container">
        {error && <div className="alert-error" id="dashboard-error">{error}</div>}

        <div className="dashboard-toolbar">
          <h1 className="dashboard-heading">Dashboard</h1>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".txt,.md"
              style={{ display: "none" }}
              id="import-file-input"
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleImportClick}
              disabled={importing}
              id="import-doc-btn"
            >
              {importing ? "Importing..." : "📥 Import Document"}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                setNewTitle("");
                setIsCreateOpen(true);
              }}
              id="create-doc-btn"
            >
              + Create Document
            </button>
          </div>
        </div>

        {/* Section: Owned by you */}
        <section className="doc-section">
          <h2 className="section-title">
            <span>Owned by you</span>
            <span className="section-count" id="owned-count">{ownedDocs.length}</span>
          </h2>

          {loadingDocs && ownedDocs.length === 0 ? (
            <div className="empty-state">Loading your documents...</div>
          ) : ownedDocs.length === 0 ? (
            <div className="empty-state" id="owned-empty-state">
              You haven&apos;t created any documents yet. Click <strong>&quot;+ Create Document&quot;</strong> above to get started.
            </div>
          ) : (
            <div className="doc-grid" id="owned-doc-grid">
              {ownedDocs.map((doc) => (
                <div key={doc.id} className="doc-card" id={`doc-card-${doc.id}`}>
                  <div className="doc-card-header">
                    <div className="doc-title" title={doc.title}>
                      {doc.title}
                    </div>
                  </div>
                  <div className="doc-meta">
                    Updated {formatDate(doc.updated_at)}
                  </div>
                  <div className="doc-card-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenRename(doc)}
                      id={`rename-btn-${doc.id}`}
                    >
                      Rename
                    </button>
                    <Link
                      href={`/documents/${doc.id}`}
                      className="btn btn-primary btn-sm"
                      id={`open-btn-${doc.id}`}
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section: Shared with you */}
        <section className="doc-section">
          <h2 className="section-title">
            <span>Shared with you</span>
            <span className="section-count" id="shared-count">{sharedDocs.length}</span>
          </h2>

          {loadingDocs && sharedDocs.length === 0 ? (
            <div className="empty-state">Loading shared documents...</div>
          ) : sharedDocs.length === 0 ? (
            <div className="empty-state" id="shared-empty-state">
              No documents have been shared with you yet.
            </div>
          ) : (
            <div className="doc-grid" id="shared-doc-grid">
              {sharedDocs.map((doc) => (
                <div key={doc.id} className="doc-card" id={`shared-card-${doc.id}`}>
                  <div className="doc-card-header">
                    <div className="doc-title" title={doc.title}>
                      {doc.title}
                    </div>
                  </div>
                  <div className="doc-meta">
                    <span>Shared by <strong>{doc.owner_name}</strong></span> • {formatDate(doc.updated_at)}
                  </div>
                  <div className="doc-card-actions">
                    <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>View-only</div>
                    <Link
                      href={`/documents/${doc.id}`}
                      className="btn btn-primary btn-sm"
                      id={`open-shared-btn-${doc.id}`}
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modal: Create Document */}
      {isCreateOpen && (
        <div className="modal-overlay" onClick={() => setIsCreateOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-header">Create New Document</h2>
            <form onSubmit={handleCreateDocument}>
              <input
                type="text"
                className="modal-input"
                placeholder="Untitled Document"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                autoFocus
                id="create-title-input"
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={creating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                  id="submit-create-btn"
                >
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Rename Document */}
      {renamingDoc && (
        <div className="modal-overlay" onClick={() => setRenamingDoc(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-header">Rename Document</h2>
            <form onSubmit={handleSaveRename}>
              <input
                type="text"
                className="modal-input"
                value={renameTitle}
                onChange={(e) => setRenameTitle(e.target.value)}
                autoFocus
                id="rename-title-input"
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRenamingDoc(null)}
                  disabled={renaming}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={renaming}
                  id="submit-rename-btn"
                >
                  {renaming ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
