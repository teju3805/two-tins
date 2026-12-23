import type { Metadata, Viewport } from "next";
import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource/caveat/latin-600.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./globals.css";
import "./fun.css";
import "./social.css";
import { Nav } from "@/components/Nav";
import { Fx } from "@/components/Fun";
import { SocialProvider } from "@/components/Social";
import { Footer } from "@/components/Footer";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: "Two Tins. Different places, same chaos.",
  description: "Play games, take pictures and hang out with your people, wherever they are. No download, no signup.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#FDF6EE" };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body><Fx><SocialProvider><Nav />{children}<Footer /></SocialProvider></Fx></body></html>; }
