"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { DocumentItem, fetchDocument, User } from "@/lib/api";

export default function DocumentPlaceholderPage() {
  const params = useParams();
  const rawId = params?.id;
  const id = typeof rawId === "string" ? rawId : Array.isArray(rawId) ? rawId[0] : "";

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedUserStr = localStorage.getItem("paperly_user");
    if (savedUserStr) {
      try {
        const user = JSON.parse(savedUserStr);
        setCurrentUser(user);
      } catch (e) {
        // ignore
      }
    }
  }, []);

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
      } catch (err: any) {
        setError(err.message || "Failed to load document");
      } finally {
        setLoading(false);
      }
    };

    loadDoc();
  }, [id]);

  return (
    <div>
      {/* Header */}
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
          <div className="user-badge">
            <div className="user-avatar">{currentUser.name.charAt(0)}</div>
            <span>{currentUser.name}</span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="dashboard-container" style={{ maxWidth: "800px" }}>
        {loading && <p style={{ color: "var(--text-secondary)" }}>Loading document...</p>}

        {error && (
          <div className="alert-error" id="doc-error-message">
            <strong>Access Error:</strong> {error}
          </div>
        )}

        {doc && !loading && (
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "24px",
                borderBottom: "1px solid var(--border-color)",
                paddingBottom: "16px",
              }}
            >
              <div>
                <h1 style={{ fontSize: "28px", fontWeight: "700", marginBottom: "6px" }} id="doc-page-title">
                  {doc.title}
                </h1>
                <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                  Owner: <strong>{doc.owner_name}</strong> • Access:{" "}
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 8px",
                      borderRadius: "9999px",
                      backgroundColor: doc.access_type === "owned" ? "var(--accent-light)" : "var(--border-color)",
                      color: doc.access_type === "owned" ? "var(--accent)" : "var(--text-secondary)",
                      fontWeight: 600,
                    }}
                  >
                    {doc.access_type === "owned" ? "Owner (Full Access)" : "Shared (Read Only)"}
                  </span>
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "var(--bg-surface)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius)",
                padding: "32px",
                minHeight: "200px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <div
                style={{
                  padding: "16px",
                  borderRadius: "var(--radius)",
                  backgroundColor: "var(--accent-light)",
                  color: "var(--accent)",
                  fontSize: "14px",
                  marginBottom: "16px",
                }}
              >
                ℹ️ <strong>Stage 2 Document View:</strong> TipTap rich text editor integration will be wired in Stage 3.
              </div>
              <p style={{ color: "var(--text-secondary)", fontStyle: "italic" }}>
                {doc.content ? doc.content : "(Document content is currently empty)"}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
