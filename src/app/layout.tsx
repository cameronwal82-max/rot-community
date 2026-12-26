import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const sans = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export const metadata: Metadata = {
  title: "ROT Community",
  description:
    "ROT Community is a place for friends to discover movies at River Oaks Theater, share which showings they're going to, and chat about films. ROT stands for River Oaks Theater.",
};

const pagesBuild =
  process.env.GITHUB_PAGES === "1" || (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "") === "/rot-community";
const coverImage = pagesBuild
  ? "https://cameronwal82-max.github.io/rot-community/rot-community-cover.jpg"
  : "https://rot-community.apps.grok.bot/rot-community-cover.jpg";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta property="og:title" content="ROT Community" />
        <meta property="og:image" content={coverImage} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={coverImage} />
      </head>
      <body className={`${display.variable} ${sans.variable}`}>
        <a className="skip-link" href="#main">
          Skip to movies
        </a>
        {children}
      </body>
    </html>
  );
}
