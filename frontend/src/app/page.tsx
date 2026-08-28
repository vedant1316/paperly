"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [backendStatus, setBackendStatus] = useState<string>("Checking backend connection...");
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const healthRes = await fetch("http://localhost:8000/api/health");
        if (!healthRes.ok) {
          throw new Error(`Health check failed with status ${healthRes.status}`);
        }
        const healthData = await healthRes.json();
        setBackendStatus(healthData.message || "Connected");

        const usersRes = await fetch("http://localhost:8000/api/users");
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData);
        }
      } catch (err: any) {
        setError(err.message || "Failed to reach backend");
        setBackendStatus("Disconnected");
      }
    };

    checkBackend();
  }, []);

  return (
    <main style={{ padding: "40px", maxWidth: "800px", margin: "0 auto" }}>
      <h1 style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "16px" }}>
        📄 Paperly Scaffold (Stage 1)
      </h1>
      <div
        style={{
          padding: "20px",
          borderRadius: "8px",
          border: "1px solid var(--border-color)",
          backgroundColor: "var(--bg-surface)",
          marginBottom: "20px",
        }}
      >
        <h2 style={{ fontSize: "18px", marginBottom: "10px" }}>Backend Status</h2>
        <p style={{ color: error ? "crimson" : "green", fontWeight: 500 }}>
          {error ? `Error: ${error}` : backendStatus}
        </p>
      </div>

      <div
        style={{
          padding: "20px",
          borderRadius: "8px",
          border: "1px solid var(--border-color)",
          backgroundColor: "var(--bg-surface)",
        }}
      >
        <h2 style={{ fontSize: "18px", marginBottom: "10px" }}>Seeded Users from SQLite</h2>
        {users.length === 0 && !error && <p>Loading users...</p>}
        {users.length > 0 && (
          <ul style={{ paddingLeft: "20px" }}>
            {users.map((u) => (
              <li key={u.id} style={{ margin: "4px 0" }}>
                <strong>{u.name}</strong> (ID: {u.id})
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
