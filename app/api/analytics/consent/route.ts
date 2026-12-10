import { analyticsConsentPolicy } from "@/shared/analytics-policy";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return Response.json(analyticsConsentPolicy(request.headers, process.env), {
    headers: { "Cache-Control": "private, no-store", "Vary": "*" },
  });
}
