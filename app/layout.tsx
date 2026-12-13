import type { Metadata } from "next";
import { Inter, Libre_Baskerville } from "next/font/google";
import { AuthProvider } from "./context/AuthContext";
import ChatRobot from "./components/ChatRobot";
import UnderTangoTracker from "./components/UnderTangoTracker";
import PanelShortcut from "./components/PanelShortcut";

import "./styles/index.css";
import "./styles/footer.css";
import "./styles/navbar.css";
import "./styles/timeline.css";
import "./styles/pilars.css";
import "./styles/burguer.css";
import "./styles/home-current.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-undertango-sans",
});

const libreBaskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-undertango-editorial",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.undertangoclub.com"),
  title: "Ø UnderTango Club | Tango en Puerto Iguazú",
  description:
    "Shows y experiencias de tango, clases privadas y grupales, milongas y producción artística para hoteles, gastronomía y eventos en la Triple Frontera.",
  applicationName: "Ø UnderTango Club",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Ø UnderTango Club | Tango en Puerto Iguazú",
    description:
      "Mirá tango, aprendé tango o contratá una producción artística en Puerto Iguazú y la Triple Frontera.",
    url: "https://www.undertangoclub.com",
    siteName: "Ø UnderTango Club",
    locale: "es_AR",
    type: "website",
    images: [{ url: "/marca/esmeralda-social.jpg", width: 600, height: 600, alt: "Ø UnderTango Club — emblema esmeralda" }],
  },
  icons: {
    icon: [
      { url: "/marca/undertango-busqueda-96.png", type: "image/png", sizes: "96x96" },
      { url: "/marca/undertango-tab-16.png", type: "image/png", sizes: "16x16" },
      { url: "/marca/undertango-tab-32.png", type: "image/png", sizes: "32x32" },
    ],
    apple: "/marca/logo-esmeralda.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={`${inter.variable} ${libreBaskerville.variable}`}>
        <AuthProvider>{children}</AuthProvider>
        <UnderTangoTracker />
        <ChatRobot />
        <PanelShortcut />
      </body>
    </html>
  );
}
