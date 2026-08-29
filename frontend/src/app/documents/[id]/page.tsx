"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { DocumentItem, fetchDocument, updateDocument, User } from "@/lib/api";

export default function DocumentEditorPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = params?.id;
  const id = typeof rawId === "string" ? rawId : Array.isArray(rawId) ? rawId[0] : "";

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [title, setTitle] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const docLoadedRef = useRef<string | null>(null);

  // Initialize TipTap Editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
    ],
    content: "",
    editable: false,
    immediatelyRender: false,
  });

  // Read current mock user
  useEffect(() => {
    const savedUserStr = localStorage.getItem("paperly_user");
    if (savedUserStr) {
      try {
        const user = JSON.parse(savedUserStr);
        if (user && user.id) {
          setCurrentUser(user);
        }
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // Fetch document
  useEffect(() => {
    if (!id) return;

    const loadDoc = async () => {
      setLoading(true);
      setError(null);
      try {
        const savedUserStr = localStorage.getItem("paperly_user");
        const userId = savedUserStr ? JSON.parse(savedUserStr)?.id : undefined;
        const data = await fetchDocument(id, userId);
        setDoc(data);
        setTitle(data.title);
      } catch (err: any) {
        setError(err.message || "Failed to load document");
      } finally {
        setLoading(false);
      }
    };

    loadDoc();
  }, [id]);

  // Sync TipTap content and editability once document and editor are ready
  useEffect(() => {
    if (doc && editor && docLoadedRef.current !== doc.id) {
      docLoadedRef.current = doc.id;
      editor.commands.setContent(doc.content || "");
      editor.setEditable(doc.access_type === "owned");
    }
  }, [doc, editor]);

  // Save handler
  const handleSave = async () => {
    if (!doc || !currentUser || !editor) return;
    setSaveStatus("saving");
    setSaveError(null);

    try {
      const htmlContent = editor.getHTML();
      const cleanTitle = title.trim() ? title.trim() : "Untitled Document";
      const updated = await updateDocument(doc.id, currentUser.id, {
        title: cleanTitle,
        content: htmlContent,
      });

      setDoc(updated);
      setTitle(updated.title);
      setSaveStatus("saved");

      setTimeout(() => {
        setSaveStatus("idle");
      }, 2500);
    } catch (err: any) {
      setSaveStatus("error");
      setSaveError(err.message || "Save failed");
    }
  };

  const isOwner = doc?.access_type === "owned";

  return (
    <div>
      {/* App Header */}
      <header className="app-header">
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <Link
            href="/"
            className="btn btn-secondary btn-sm"
            id="back-to-dashboard-btn"
          >
            ← Back to Dashboard
          </Link>
          <Link href="/" className="brand-logo">
            <span className="brand-icon">📄</span>
            <span>Paperly</span>
          </Link>
        </div>

        {currentUser && (
          <div className="header-user-info">
            <div className="user-badge" id="current-user-badge">
              <div className="user-avatar">{currentUser.name.charAt(0)}</div>
              <span>{currentUser.name}</span>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                localStorage.removeItem("paperly_user");
                router.push("/");
              }}
              id="switch-user-btn"
            >
              Switch User
            </button>
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="editor-page-container">
        {loading && (
          <div style={{ textAlign: "center", padding: "48px 0", color: "var(--text-secondary)" }}>
            Loading document...
          </div>
        )}

        {/* Access Denied / Error State */}
        {!loading && error && (
          <div className="access-denied-container">
            <div className="access-denied-card" id="access-denied-box">
              <div className="access-denied-icon">🔒</div>
              <h2 className="access-denied-title">Access Denied</h2>
              <p className="access-denied-text">
                {error.includes("403") || error.toLowerCase().includes("forbidden")
                  ? "You do not have permission to view or edit this document."
                  : error}
              </p>
              <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
                <Link href="/" className="btn btn-primary" id="denied-back-btn">
                  ← Return to Dashboard
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Document Editor View */}
        {!loading && !error && doc && (
          <div>
            {saveError && (
              <div className="alert-error" style={{ marginBottom: "16px" }} id="save-error-banner">
                {saveError}
              </div>
            )}

            {/* Document Header & Metadata */}
            <div className="editor-header-meta">
              <div className="editor-title-container">
                {isOwner ? (
                  <input
                    type="text"
                    className="editor-title-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Untitled Document"
                    id="doc-title-input"
                  />
                ) : (
                  <div className="editor-title-readonly" id="doc-title-readonly">
                    {title || "Untitled Document"}
                  </div>
                )}
                <div className="editor-meta-badges">
                  <span>Owner: <strong>{doc.owner_name}</strong></span>
                  <span>•</span>
                  <span
                    className={`badge-pill ${isOwner ? "badge-owned" : "badge-shared"}`}
                    id="doc-access-badge"
                  >
                    {isOwner ? "Owner (Full Access)" : "Shared (View Only)"}
                  </span>
                </div>
              </div>

              <div className="editor-actions-group">
                {saveStatus === "saving" && (
                  <span className="save-status-indicator status-saving" id="save-status-saving">
                    Saving...
                  </span>
                )}
                {saveStatus === "saved" && (
                  <span className="save-status-indicator status-saved" id="save-status-saved">
                    ✓ Saved
                  </span>
                )}
                {saveStatus === "error" && (
                  <span className="save-status-indicator status-error" id="save-status-error">
                    ⚠️ Save failed
                  </span>
                )}

                {isOwner ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={saveStatus === "saving"}
                    id="save-doc-btn"
                  >
                    Save
                  </button>
                ) : (
                  <span
                    style={{
                      fontSize: "13px",
                      color: "var(--text-secondary)",
                      backgroundColor: "var(--border-color)",
                      padding: "6px 12px",
                      borderRadius: "var(--radius)",
                      fontWeight: 500,
                    }}
                    id="view-only-indicator"
                  >
                    View Only
                  </span>
                )}
              </div>
            </div>

            {/* TipTap Editor Card */}
            <div className="editor-card">
              {/* Toolbar */}
              <div className="editor-toolbar" id="editor-toolbar">
                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("bold") ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  disabled={!isOwner || !editor}
                  title="Bold"
                  id="toolbar-bold-btn"
                >
                  <strong>B</strong>
                </button>
                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("italic") ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  disabled={!isOwner || !editor}
                  title="Italic"
                  id="toolbar-italic-btn"
                >
                  <em>I</em>
                </button>
                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("underline") ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleUnderline().run()}
                  disabled={!isOwner || !editor}
                  title="Underline"
                  id="toolbar-underline-btn"
                >
                  <u>U</u>
                </button>

                <div className="toolbar-divider" />

                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("heading", { level: 1 }) ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                  disabled={!isOwner || !editor}
                  title="Heading 1"
                  id="toolbar-h1-btn"
                >
                  H1
                </button>
                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("heading", { level: 2 }) ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                  disabled={!isOwner || !editor}
                  title="Heading 2"
                  id="toolbar-h2-btn"
                >
                  H2
                </button>
                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("heading", { level: 3 }) ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                  disabled={!isOwner || !editor}
                  title="Heading 3"
                  id="toolbar-h3-btn"
                >
                  H3
                </button>

                <div className="toolbar-divider" />

                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("bulletList") ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  disabled={!isOwner || !editor}
                  title="Bullet List"
                  id="toolbar-bullet-list-btn"
                >
                  • List
                </button>
                <button
                  type="button"
                  className={`toolbar-btn ${editor?.isActive("orderedList") ? "is-active" : ""}`}
                  onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                  disabled={!isOwner || !editor}
                  title="Numbered List"
                  id="toolbar-ordered-list-btn"
                >
                  1. List
                </button>

                <div className="toolbar-divider" />

                <button
                  type="button"
                  className="toolbar-btn"
                  onClick={() => editor?.chain().focus().undo().run()}
                  disabled={!isOwner || !editor || !editor.can().undo()}
                  title="Undo"
                  id="toolbar-undo-btn"
                >
                  ↺
                </button>
                <button
                  type="button"
                  className="toolbar-btn"
                  onClick={() => editor?.chain().focus().redo().run()}
                  disabled={!isOwner || !editor || !editor.can().redo()}
                  title="Redo"
                  id="toolbar-redo-btn"
                >
                  ↻
                </button>
              </div>

              {/* Editor Content Area */}
              <div
                className="tiptap-container"
                onClick={() => {
                  if (isOwner && editor && !editor.isFocused) {
                    editor.commands.focus();
                  }
                }}
                id="editor-content-area"
              >
                <EditorContent editor={editor} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
