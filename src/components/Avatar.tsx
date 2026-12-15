/* eslint-disable @next/next/no-img-element -- avatars are small data URLs / Google photos */
"use client";

/** Round avatar: photo if available, else initials. `ring` = trained recently. */
export default function Avatar({
  name,
  photo,
  size = 36,
  ring = false,
}: {
  name?: string | null;
  photo?: string | null;
  size?: number;
  ring?: boolean;
}) {
  const initials =
    (name ?? "?")
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "?";
  return (
    <span
      className={`grid flex-none place-items-center overflow-hidden rounded-full ${
        ring ? "p-[2px] ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""
      }`}
      style={{ width: size, height: size }}
    >
      {photo ? (
        <img src={photo} alt="" className="h-full w-full rounded-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <span
          className="grid h-full w-full place-items-center rounded-full border border-line bg-surface-2 font-semibold"
          style={{ fontSize: Math.max(10, size * 0.34) }}
        >
          {initials}
        </span>
      )}
    </span>
  );
}
