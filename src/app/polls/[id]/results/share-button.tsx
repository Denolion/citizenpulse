"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ResultsShareButton() {
  const [shared, setShared] = useState(false);

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: document.title, url: window.location.href }).catch(() => {});
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setShared(true);
    window.setTimeout(() => setShared(false), 2500);
  };

  return (
    <Button variant="outline" onClick={handleShare} className="gap-2" aria-label="Share results">
      <Share2 className="h-4 w-4" />
      {shared ? "Link copied" : "Share results"}
    </Button>
  );
}
