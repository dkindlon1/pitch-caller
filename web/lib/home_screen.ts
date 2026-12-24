import type { Metadata } from "next";

// The portal on an iPad's home screen: its own full-screen window (public/app.webmanifest). The game app's manifest has the
// same scope, the whole site, so going from one to the other stays in that window whichever icon opened it.
export const homeScreen: Metadata = {
  manifest: "/app.webmanifest",
  appleWebApp: { capable: true, title: "PitchIQ", statusBarStyle: "black" },
  icons: { apple: "/app/game/apple-touch-icon.png" },
};
