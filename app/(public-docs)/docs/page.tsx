import type { Metadata } from "next";
import { ResourcesClient } from "@/resources/resources-client";

export const metadata: Metadata = {
  title: "API documentation",
  description: "Integrate Gathos image, voice, and video APIs with quickstarts, authentication guides, and copyable request examples.",
  alternates: { canonical: "/docs" },
};

export default function Page() { return <ResourcesClient initialTab="docs" />; }
