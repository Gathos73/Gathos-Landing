import type { Metadata } from "next";
import { GenerationHistory } from "@/dashboard/components/generation-history";
import type { GenerationList } from "@/dashboard/lib/generations";
import { getServerDashboardData } from "@/dashboard/lib/server-user";
export const metadata: Metadata = { title: "Generations" };
export default async function GenerationsPage() {
  const initialData = await getServerDashboardData<GenerationList>(
    "generations?limit=25&offset=0",
  );
  return <GenerationHistory initialData={initialData} />;
}
