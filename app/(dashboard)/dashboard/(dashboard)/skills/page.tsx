import { redirect } from "@/dashboard/lib/redirect";

export default function SkillsRedirectPage() {
  redirect("/resources?tab=skills");
}
