"use client";

import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { CONSENT_EVENT, getStoredConsent } from "@/components/legal/CookieBanner";

export default function AudienceInsights() {
  const [measureAudience, setMeasureAudience] = useState(false);

  useEffect(() => {
    const sync = () => setMeasureAudience(getStoredConsent() === "all");
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  return (
    <>
      <SpeedInsights />
      {measureAudience ? <Analytics /> : null}
    </>
  );
}
