import "./intelligence.css";
import "./clients.css";
import type { Metadata } from "next";
import "./globals.css";
import "./commercial.css";
import "./productivity.css";

export const metadata: Metadata = {
  title: { default: "Consultoria CRM", template: "%s | Consultoria CRM" },
  description: "Organize o relacionamento comercial da sua consultoria online.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
