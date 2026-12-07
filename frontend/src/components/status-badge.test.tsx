import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { messages } from "@/constants/messages";
import { StatusBadge, type BadgeKind } from "./status-badge";

const KINDS: BadgeKind[] = [
  "pending_review",
  "reviewed",
  "failed",
  "processing",
  "tumor_suspected",
  "no_tumor_suspected",
  "low_confidence",
];

describe("StatusBadge", () => {
  it.each(KINDS)("shows a text label for %s, not colour alone", (kind) => {
    const { container } = render(<StatusBadge kind={kind} />);
    expect(screen.getByText(messages.status[kind])).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
