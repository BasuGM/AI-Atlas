import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-face",
  display: "swap",
});

const themeBoot = `(function(){try{var t="dark";var direct=localStorage.getItem("atlas-theme");if(direct==="light"||direct==="dark"||direct==="system"){t=direct;}else{var saved=JSON.parse(localStorage.getItem("ai-atlas")||"null");var theme=saved&&saved.state&&saved.state.theme;if(theme==="light"||theme==="dark"||theme==="system")t=theme;}var dark=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);document.documentElement.style.colorScheme=dark?"dark":"light";}catch(e){document.documentElement.classList.add("dark");}})();`;

export const metadata: Metadata = {
  title: { default: "AI Atlas", template: "%s · AI Atlas" },
  description: "Understand AI. One concept at a time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} dark h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="min-h-full bg-background text-text-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
