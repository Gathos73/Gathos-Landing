import type { Metadata } from "next";
import { redirect } from "@/dashboard/lib/redirect";

import { getCurrentUser } from "@/dashboard/lib/server-user";
import { selectedCheckout } from "@/dashboard/lib/purchase";
import { PaymentSuccess } from "./payment-success";

export const metadata: Metadata = { title: "Payment confirmation" };

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; offer?: string }>;
}) {
  const parameters = await searchParams;
  const checkout = selectedCheckout(parameters.checkout);
  if (!checkout) redirect("/subscription");
  const user = await getCurrentUser();
  if (!user) redirect("/login?checkout=" + encodeURIComponent(checkout));
  return <PaymentSuccess checkout={checkout} returnHome={parameters.offer === "1"} />;
}
