import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EngineExperience } from "@/components/engine/EngineExperience";

export const metadata: Metadata = {
  title: "Engine",
  description:
    "Give it a real problem and watch it design an architecture, cite the real experience behind each decision, and tell you what you don't need.",
};

export default function EnginePage() {
  return (
    <>
      <PageHeader
        path="/engine"
        title="Engine"
        description="Give it a problem. Watch it think."
      />
      {/* EngineExperience reads `?b=` via useSearchParams (resumable builds),
          which requires a Suspense boundary for static rendering. */}
      <Suspense fallback={null}>
        <EngineExperience />
      </Suspense>
    </>
  );
}
