import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { labExperiments, getExperiment } from "@/lib/content/lab";
import { LabExperimentShell } from "@/components/lab/LabExperimentShell";

export function generateStaticParams() {
  return labExperiments.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata(props: PageProps<"/lab/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const experiment = getExperiment(slug);
  if (!experiment) return { title: "Experiment" };
  return {
    title: experiment.name,
    description: experiment.tagline,
    openGraph: { title: `${experiment.name} · Tushar Agarwal`, description: experiment.tagline },
    twitter: { title: `${experiment.name} · Tushar Agarwal`, description: experiment.tagline },
  };
}

export default async function LabExperimentPage(props: PageProps<"/lab/[slug]">) {
  const { slug } = await props.params;
  const experiment = getExperiment(slug);
  if (!experiment) notFound();

  return <LabExperimentShell experiment={experiment} />;
}
