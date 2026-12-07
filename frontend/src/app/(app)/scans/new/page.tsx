import { Suspense } from "react";
import { PageLoading } from "@/components/states";
import { Wizard } from "./wizard";

export default function NewScanPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Wizard />
    </Suspense>
  );
}
