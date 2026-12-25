"use client";

import { useEffect, useState } from "react";

export default function FlashCountdown({ endsAt }: { endsAt: string }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    function tick() {
      const ms = new Date(endsAt).getTime() - Date.now();
      if (ms <= 0) {
        setLabel("");
        return;
      }
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setLabel(h > 24 ? `${Math.floor(h / 24)}j ${h % 24}h` : `${h}h ${m}m ${s}s`);
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (!label) return null;
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
      Flash {label}
    </span>
  );
}
