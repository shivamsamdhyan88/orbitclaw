"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

export function ThemeEditorClient({ basePath }: { basePath: string }) {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const loadFiles = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/frontend/files");
      if (!res.ok) throw new Error("Failed to load files");
      const data = (await res.json()) as { files?: string[] };
      setFiles(data.files ?? []);
      if (data.files?.length && !selectedFile) {
        setSelectedFile(data.files[0]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
      setFiles([]);
    }
  }, []);

  const loadFile = useCallback(async (filePath: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/frontend/file?path=${encodeURIComponent(filePath)}`
      );
      if (!res.ok) throw new Error("Failed to load");
      const data = (await res.json()) as { content?: string };
      setContent(data.content ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
      setContent("");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  useEffect(() => {
    if (selectedFile) {
      loadFile(selectedFile);
    } else {
      setContent("");
      setLoading(false);
    }
  }, [selectedFile, loadFile]);

  async function handleSave() {
    if (!selectedFile) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/frontend/file", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: selectedFile, content }),
      });
      if (!res.ok) throw new Error("Failed to save");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  function getLanguage(filePath: string): string {
    const ext = filePath.split(".").pop()?.toLowerCase();
    if (ext === "json") return "json";
    if (ext === "css") return "css";
    if (ext === "html") return "html";
    if (ext === "tsx" || ext === "ts") return "typescript";
    if (ext === "jsx" || ext === "js") return "javascript";
    return "plaintext";
  }

  const filteredFiles = searchQuery
    ? files.filter((f) => f.toLowerCase().includes(searchQuery.toLowerCase()))
    : files;

  const groupedFiles = filteredFiles.reduce<Record<string, string[]>>((acc, f) => {
    const parts = f.split("/");
    const group = parts.length > 1 ? parts[0] : "root";
    if (!acc[group]) acc[group] = [];
    acc[group].push(f);
    return acc;
  }, {});

  function getFileLabel(filePath: string, group: string): string {
    if (group === "root") return filePath;
    const prefix = group + "/";
    return filePath.startsWith(prefix) ? filePath.slice(prefix.length) : filePath;
  }

  return (
    <div className="admin-card overflow-hidden p-0">
      <div className="flex h-[650px]">
        <div
          className="w-64 shrink-0 border-r flex flex-col"
          style={{ borderColor: "var(--admin-separator)", background: "var(--admin-bg-input)" }}
        >
          <div
            className="px-4 py-3 border-b flex items-center gap-2"
            style={{ borderColor: "var(--admin-separator)" }}
          >
            <span className="text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>
              Files
            </span>
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded border"
              style={{
                background: "var(--admin-input-bg)",
                borderColor: "var(--admin-input-border)",
                color: "var(--admin-text)",
              }}
            />
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {Object.entries(groupedFiles).map(([group, groupFiles]) => (
              <div key={group} className="mb-2">
                {group !== "root" && (
                  <div
                    className="px-2 py-1 text-[10px] font-medium uppercase"
                    style={{ color: "var(--admin-text-muted)" }}
                  >
                    {group}
                  </div>
                )}
                {groupFiles.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setSelectedFile(f)}
                    className={`w-full text-left px-3 py-2 rounded text-sm transition truncate block ${
                      selectedFile === f ? "bg-white/10" : "hover:bg-white/5"
                    }`}
                    style={{ color: selectedFile === f ? "var(--admin-text)" : "var(--admin-text-muted)" }}
                    title={f}
                  >
                    {getFileLabel(f, group)}
                  </button>
                ))}
              </div>
            ))}
            {filteredFiles.length === 0 && (
              <div className="px-3 py-4 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                No files found
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <div
            className="flex items-center justify-between px-4 py-2 border-b gap-2"
            style={{ borderColor: "var(--admin-separator)", background: "var(--admin-bg-input)" }}
          >
            <span className="text-sm font-medium truncate" style={{ color: "var(--admin-text)" }}>
              {selectedFile ?? "Select a file"}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <Link href={`/${basePath}/appearance`} className="admin-btn px-3 py-1.5 text-xs">
                Back
              </Link>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !selectedFile}
                className="admin-btn-primary px-3 py-1.5 text-xs"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0">
            {!selectedFile ? (
              <div
                className="flex items-center justify-center h-full"
                style={{ color: "var(--admin-text-muted)" }}
              >
                Select a file from the left
              </div>
            ) : loading ? (
              <div
                className="flex items-center justify-center h-full"
                style={{ color: "var(--admin-text-muted)" }}
              >
                Loading...
              </div>
            ) : (
              <MonacoEditor
                height="100%"
                language={getLanguage(selectedFile)}
                value={content}
                onChange={(v) => setContent(v ?? "")}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  lineNumbers: "on",
                  wordWrap: "on",
                  padding: { top: 16 },
                }}
              />
            )}
          </div>
        </div>
      </div>
      {error && (
        <div
          className="px-4 py-3 border-t"
          style={{ borderColor: "var(--admin-separator)", background: "rgba(239,68,68,0.1)" }}
        >
          <span className="text-sm text-red-200">{error}</span>
        </div>
      )}
    </div>
  );
}
