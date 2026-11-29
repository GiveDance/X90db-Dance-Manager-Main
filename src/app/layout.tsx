import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { TooltipProvider } from "@/components/TooltipProvider";
import { LanguageProvider } from "@/i18n/LanguageProvider";

export const metadata: Metadata = {
  title: "Dance Manager",
  description: "从练习到演出，用节拍数据完成舞蹈学习、编排与视频制作。",
  manifest: "./manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Dance Manager",
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0913",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className="h-full antialiased"
    >
      <body className="h-full">
        <LanguageProvider>
          <ServiceWorkerRegister />
          {children}
          <TooltipProvider />
        </LanguageProvider>
      </body>
    </html>
  );
}
