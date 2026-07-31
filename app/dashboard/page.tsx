"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, clearToken, downloadVideo } from "@/lib/auth";

interface Format {
  format_id: string;
  ext: string;
  resolution: string | null;
  filesize: number | null;
  format_note: string;
  vcodec: string;
  acodec: string;
  type: string;
  url: string;
}

interface VideoInfo {
  title: string;
  thumbnail: string;
  duration: number | null;
  webpage_url: string;
  uploader: string;
  formats: Format[];
}

function formatDuration(seconds: number | null): string {
  if (!seconds) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

function formatSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatLabel(f: Format): string {
  const parts: string[] = [];
  if (f.format_note) parts.push(f.format_note);
  else if (f.resolution) parts.push(f.resolution);
  if (f.ext) parts.push(f.ext.toUpperCase());
  if (f.type === "audio") parts.push("Audio");
  return parts.join(" ") || f.format_id;
}

export default function DashboardPage() {
  const [url, setUrl] = useState("");
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) router.replace("/");
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    setInfo(null);

    const token = getToken();
    if (!token) {
      router.push("/");
      return;
    }

    try {
      const res = await fetch(`/api/info?url=${encodeURIComponent(url)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        clearToken();
        router.push("/");
        return;
      }

      if (!res.ok) {
        setError(await res.text());
        return;
      }

      setInfo(await res.json());
    } catch {
      setError("Failed to fetch video info");
    } finally {
      setLoading(false);
    }
  }

  function videoFormats() {
    return info?.formats.filter((f) => f.type === "video+audio") ?? [];
  }

  function audioFormats() {
    return info?.formats.filter((f) => f.type === "audio") ?? [];
  }

  async function handleDownload(formatId: string) {
    setDownloadError("");
    setDownloading(true);
    try {
      await downloadVideo(url, formatId);
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <button
          onClick={() => { clearToken(); router.push("/"); }}
          className="text-sm text-muted hover:text-foreground transition"
        >
          Logout
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3 mb-6">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste YouTube URL here..."
          autoFocus
          className="flex-1 rounded-xl bg-surface-2 px-4 py-3 text-foreground outline-none ring-1 ring-inset ring-border transition focus:ring-accent"
        />
        <button
          type="submit"
          disabled={loading || !url}
          className="rounded-xl bg-accent px-6 py-3 font-semibold text-white transition hover:bg-accent-strong disabled:opacity-50"
        >
          {loading ? "Loading..." : "Extract"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl bg-accent/10 border border-accent/30 p-4 text-accent text-sm mb-6">
          {error}
        </div>
      )}

      {info && (
        <div className="flex flex-col gap-6">
          <div className="flex gap-4 rounded-2xl border border-border bg-surface-2/50 p-4">
            {info.thumbnail && (
              <img
                src={info.thumbnail}
                alt={info.title}
                className="w-40 h-24 object-cover rounded-lg shrink-0"
              />
            )}
            <div className="min-w-0">
              <h2 className="font-semibold text-lg truncate">{info.title}</h2>
              {info.uploader && (
                <p className="text-muted text-sm">{info.uploader}</p>
              )}
              {info.duration && (
                <p className="text-muted text-sm">{formatDuration(info.duration)}</p>
              )}
            </div>
          </div>

          {videoFormats().length > 0 && (
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted mb-3">
                Video
              </h3>
              <div className="grid gap-2">
                {videoFormats().map((f) => (
                  <button
                    key={f.format_id}
                    onClick={() => handleDownload(f.format_id)}
                    disabled={downloading}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-surface-2/30 px-4 py-3 text-sm transition hover:bg-surface-2 hover:border-accent/50 disabled:opacity-50"
                  >
                    <span className="font-medium">{formatLabel(f)}</span>
                    <div className="flex items-center gap-3 text-muted">
                      {formatSize(f.filesize) && (
                        <span>{formatSize(f.filesize)}</span>
                      )}
                      <span className="text-xs text-accent">Download &rarr;</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {audioFormats().length > 0 && (
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted mb-3">
                Audio
              </h3>
              <div className="grid gap-2">
                {audioFormats().map((f) => (
                  <button
                    key={f.format_id}
                    onClick={() => handleDownload(f.format_id)}
                    disabled={downloading}
                    className="flex w-full items-center justify-between rounded-xl border border-border bg-surface-2/30 px-4 py-3 text-sm transition hover:bg-surface-2 hover:border-accent/50 disabled:opacity-50"
                  >
                    <span className="font-medium">{formatLabel(f)}</span>
                    <div className="flex items-center gap-3 text-muted">
                      {formatSize(f.filesize) && (
                        <span>{formatSize(f.filesize)}</span>
                      )}
                      <span className="text-xs text-accent">Download &rarr;</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {downloadError && (
            <div className="rounded-xl bg-accent/10 border border-accent/30 p-4 text-accent text-sm">
              {downloadError}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
