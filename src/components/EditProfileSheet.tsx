"use client";

import { useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useSocial } from "@/lib/useSocial";
import { USERNAME_RE, changeUsername, imageToAvatar, updateProfile } from "@/lib/social";
import Avatar from "@/components/Avatar";
import { BottomSheet, ClaimUsername, socialError } from "@/components/FriendsSheet";

export default function EditProfileSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const { profile } = useSocial();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [photo, setPhoto] = useState<string | undefined>(profile?.photo || undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  if (!profile)
    return (
      <BottomSheet title="Set up your profile" onClose={onClose}>
        <ClaimUsername onDone={onClose} />
      </BottomSheet>
    );

  async function pick(f: File | undefined) {
    if (!f) return;
    try {
      setPhoto(await imageToAvatar(f));
    } catch {
      setError("Couldn't read that image.");
    }
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      if (username !== profile!.username) await changeUsername(user!.uid, profile!.username, username);
      await updateProfile(user!.uid, { display_name: name || username, photo: photo ?? "" });
      onClose();
    } catch (e) {
      setError(socialError(e));
      setBusy(false);
    }
  }

  return (
    <BottomSheet title="Edit profile" onClose={onClose}>
      <div className="mb-5 flex flex-col items-center gap-3">
        <Avatar name={name || username} photo={photo ?? user?.photoURL} size={88} />
        <div className="flex gap-4 text-sm font-semibold">
          <button onClick={() => file.current?.click()} className="text-accent">
            {photo ? "Change photo" : "Add photo"}
          </button>
          {photo && (
            <button onClick={() => setPhoto(undefined)} className="text-muted">
              Remove
            </button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>

      <label className="block">
        <span className="eyebrow">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 40))}
          aria-label="Name"
          className="mt-1.5 h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-[15px] outline-none focus:border-accent"
        />
      </label>
      <label className="mt-3 block">
        <span className="eyebrow">Username</span>
        <div className="mt-1.5 flex items-center rounded-2xl border border-line bg-surface-2 px-4 focus-within:border-accent">
          <span className="text-muted">@</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))}
            autoCapitalize="none"
            autoCorrect="off"
            aria-label="Username"
            className="h-12 w-full bg-transparent pl-1 text-[15px] outline-none"
          />
        </div>
      </label>
      {error && <p className="mt-3 text-sm text-fail">{error}</p>}
      <button
        onClick={save}
        disabled={busy || !USERNAME_RE.test(username)}
        className="mt-5 h-12 w-full rounded-2xl bg-accent text-[15px] font-semibold text-on-accent disabled:opacity-40"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </BottomSheet>
  );
}
