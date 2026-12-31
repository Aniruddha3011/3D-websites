import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KTM Bikeville — The Showroom",
  description: "A one-page 3D KTM motorcycle showroom. Scrolling is walking in.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {/* Saira variable font — weight and width axes (reference design system) */}
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
          crossOrigin=""
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Saira:wght@100..900;wdth@50..125&display=swap"
        />
      </head>
      <body className="min-h-full">
        {children}
        <noscript>
          <p className="visually-hidden">
            This experience requires JavaScript for scrolling, animation and the
            3D showroom.
          </p>
        </noscript>
      </body>
    </html>
  );
}
