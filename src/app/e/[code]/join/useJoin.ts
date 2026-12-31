"use client";
import { useCallback, useEffect, useState } from "react";
import { ApiError, apiFetch } from "@/lib/client";
import { blobToDataUrl, dataUrlToBlob, forgetProfile, getSavedProfile, saveProfile, trackStep, type SavedProfile } from "@/lib/device";

export type JoinProfile = { displayName: string; instagram: string; photo: Blob | null; photoDataUrl?: string | null };

/**
 * Joining a party with an Instagram username, shared by the normal party
 * screen and the flyer invite. Remembers the profile on this phone so the
 * next party is one tap.
 */
export function useJoin({ code, from, onJoined }: { code: string; from?: string; onJoined: () => void }) {
  const [saved, setSaved] = useState<SavedProfile | null>(null);
  const [useSaved, setUseSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = getSavedProfile();
    if (p) {
      setSaved(p);
      setUseSaved(true);
    }
  }, []);

  const join = async (profile: JoinProfile) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ guest: { instagram: string; displayName: string } }>(`/api/e/${code}/join`, {
        method: "POST",
        json: { displayName: profile.displayName, instagram: profile.instagram, from },
      });
      trackStep(code, "profile");
      if (profile.photo) {
        await fetch(`/api/e/${code}/me/avatar`, { method: "POST", body: profile.photo, headers: { "Content-Type": "image/jpeg" } }).catch(() => {});
      }
      // Remember this profile on this phone so the next party is one tap.
      const photoDataUrl = profile.photoDataUrl ?? (profile.photo ? await blobToDataUrl(profile.photo).catch(() => null) : null);
      saveProfile({ displayName: res.guest.displayName, instagram: res.guest.instagram, photo: photoDataUrl });
      onJoined();
    } catch (err) {
      const e = err as ApiError;
      setError(
        e.code === "instagram_taken" && useSaved
          ? `${e.message} Or join with a different handle below.`
          : e.message,
      );
      if (e.code === "instagram_taken") setUseSaved(false);
      setBusy(false);
    }
  };

  const joinSaved = async () => {
    if (!saved) return;
    const blob = saved.photo ? await dataUrlToBlob(saved.photo).catch(() => null) : null;
    await join({ displayName: saved.displayName, instagram: saved.instagram, photo: blob, photoDataUrl: saved.photo });
  };

  const useAnother = useCallback(() => {
    setUseSaved(false);
    setError(null);
  }, []);

  const forget = () => {
    forgetProfile();
    setSaved(null);
  };

  return { saved, showSaved: useSaved && saved !== null, busy, error, setError, join, joinSaved, useAnother, forget };
}
