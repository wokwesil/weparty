"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import { apiFetch, resizeImageFit } from "@/lib/client";

/** Upload, change or remove the party flyer. */
export function FlyerUpload({ eventId, coverUrl, onSaved, onRemoved }: { eventId: string; coverUrl: string | null; onSaved: () => void; onRemoved?: () => void }) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const blob = await resizeImageFit(file);
      const res = await fetch(`/api/host/events/${eventId}/cover`, { method: "POST", body: blob, headers: { "Content-Type": "image/jpeg" } });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Upload failed. Try again.");
      toast("Flyer uploaded.", "success");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const remove = async () => {
    try {
      await apiFetch(`/api/host/events/${eventId}/cover`, { method: "DELETE" });
      onRemoved?.();
      toast("Flyer removed.", "success");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="flex items-center gap-3">
      {coverUrl ? (
        <img src={coverUrl} alt="Your flyer" className="aspect-[4/5] w-20 rounded-xl object-cover ring-1 ring-white/15" />
      ) : (
        <span className="grid aspect-[4/5] w-20 place-items-center rounded-xl border-2 border-dashed border-line text-2xl text-muted" aria-hidden>🖼</span>
      )}
      <div className="flex flex-col gap-2">
        <button type="button" className="btn btn-ghost px-4 py-2 text-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? "Uploading…" : coverUrl ? "Change flyer" : "Upload flyer"}
        </button>
        {coverUrl && (
          <button type="button" className="text-xs text-muted underline hover:text-white" onClick={remove}>
            Remove flyer
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Flyer image" onChange={(e) => upload(e.target.files?.[0])} />
    </div>
  );
}
