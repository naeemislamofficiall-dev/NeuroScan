"use client";

import { Brain } from "lucide-react";
import { useState } from "react";
import { messages } from "@/constants/messages";
import { imageUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export function ScanThumb({ scanId, className }: { scanId: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-viewer",
        className,
      )}
    >
      {failed ? (
        <Brain className="h-1/2 w-1/2 text-white/40" aria-label={messages.dashboard.noImage} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(scanId, "image")}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}