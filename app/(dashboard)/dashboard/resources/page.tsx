import { permanentRedirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  permanentRedirect(tab === "skills" ? "/docs/skills" : "/docs");
}
