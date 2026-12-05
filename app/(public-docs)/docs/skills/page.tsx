import type { Metadata } from "next";
import { ResourcesClient } from "@/resources/resources-client";

export const metadata: Metadata = {
  title: "Agent skills",
  description: "Explore Gathos agent skills and creative API workflows. Installable agent skills are coming soon.",
  alternates: { canonical: "/docs/skills" },
};

export default function Page() { return <ResourcesClient initialTab="skills" />; }
