import { AppAnalytics } from "@/shared/app-analytics";
import type { Metadata } from "next";
import Link from "next/link";
import { Instrument_Serif, Plus_Jakarta_Sans, Space_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "../(dashboard)/dashboard/globals.css";
import "./public-docs.css";
import "@/shared/page-scrollbars.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", variable: "--font-plus-jakarta" });
const serif = Instrument_Serif({ subsets: ["latin"], display: "swap", variable: "--font-instrument-serif", weight: "400", style: ["normal", "italic"] });
const mono = Space_Mono({ subsets: ["latin"], display: "swap", variable: "--font-space-mono", weight: ["400", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://gathos.com"),
  title: { default: "Developer resources · Gathos", template: "%s · Gathos" },
  robots: { index: true, follow: true },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}><body>
    <AppAnalytics />
    <a className="skip-link" href="#public-docs-main">Skip to main content</a>
    <header className="public-docs-header">
      <Link className="public-docs-brand" href="/">Gathos</Link>
      <nav aria-label="Public site navigation">
        <Link href="/docs">Documentation</Link><Link href="/docs/mcp">MCP</Link><Link href="/docs/skills">Agent skills</Link><Link href="/#pricing">Pricing</Link><Link className="button button-primary" href="/dashboard">Open dashboard</Link>
      </nav>
    </header>
    <main className="public-docs-main" id="public-docs-main">{children}</main>
    <footer className="public-docs-footer"><Link href="/">Gathos home</Link><Link href="/skills">Workflow guides</Link><Link href="/legal?tab=privacy">Privacy</Link><Link href="/legal?tab=terms">Terms</Link><a href="mailto:hello@gathos.com">Contact</a></footer>
  </body></html>;
}
