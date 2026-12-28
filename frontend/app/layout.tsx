import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/contexts/ToastContext";
import ContentBootstrap from "@/components/ContentBootstrap";
import { getServerContent } from "@/lib/serverContent";
import { SITE_NAME, SITE_URL, TITLE_TEMPLATE } from "@/lib/pageMetadata";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// The church website is now what lives at the root. The media-team app
// overrides this from app/media/layout.tsx. Each church page sets its own title
// and description from a layout.tsx beside it (see lib/pageMetadata.ts).
const description =
  "ACK Mombasa Memorial Cathedral — the mother church of the Diocese of Mombasa, serving the coastal region of Kenya since 1904.";

export const metadata: Metadata = {
  // Link previews need full addresses, so relative image paths resolve here.
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: TITLE_TEMPLATE },
  description,
  openGraph: {
    title: SITE_NAME,
    description,
    url: "/",
    siteName: SITE_NAME,
    locale: "en_KE",
    type: "website",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description, images: ["/og-image.jpg"] },
  icons: {
    icon: "/logo_1.jpeg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Fetched on the server so pages are rendered with the live CMS copy. Without
  // this the HTML would carry the bundled fallback, which is what search
  // engines and link previews would see.
  const content = await getServerContent();

  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased font-sans`}>
        <ToastProvider>
          {/* Must precede children: it fills the stores during render. */}
          <ContentBootstrap initial={content} />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
