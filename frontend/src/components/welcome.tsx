"use client";

import { useEffect, useState } from "react";
import { messages } from "@/constants/messages";
import { DONE } from "./brain-art";
import "./welcome.css";

export function Welcome() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem("welcome")) return;
    setShow(true);
    const timer = setTimeout(() => {
      sessionStorage.removeItem("welcome");
      setShow(false);
    }, 2200);
    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;
  return (
    <div className="welcome" role="status">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={DONE} alt="" />
      <p className="welcome-title">Welcome Back!</p>
      <p>{messages.app.name}</p>
    </div>
  );
}
