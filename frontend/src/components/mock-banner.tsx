"use client";

import { useEffect, useState } from "react";
import { messages } from "@/constants/messages";
import { isMockActive, MOCK_EVENT } from "@/lib/mock/store";
import { Notice } from "./states";

/** Tells testers they are looking at sample data, not a real backend result. */
export function MockBanner() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    setActive(isMockActive());
    const on = () => setActive(true);
    window.addEventListener(MOCK_EVENT, on);
    return () => window.removeEventListener(MOCK_EVENT, on);
  }, []);
  return active ? <Notice tone="info">{messages.app.mockNotice}</Notice> : null;
}
