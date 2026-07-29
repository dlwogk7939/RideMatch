"use client";

import { useState } from "react";

export function ShareButton({
  title,
  text,
  url,
}: {
  title: string;
  text: string;
  url?: string;
}) {
  const [shared, setShared] = useState(false);
  return (
    <button
      type="button"
      className="button button-secondary"
      onClick={async () => {
        if (navigator.share) await navigator.share({ title, text, url });
        else await navigator.clipboard.writeText([text, url].filter(Boolean).join("\n"));
        setShared(true);
        window.setTimeout(() => setShared(false), 1800);
      }}
    >
      {shared ? "Ready to share" : "Share"}
    </button>
  );
}
