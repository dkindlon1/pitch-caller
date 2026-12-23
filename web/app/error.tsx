"use client";
import { Broke } from "./components/Broke";

// the public site and the single screens (sign-in, join, terms)
export default function SiteError({ error }: { error: unknown }) {
  return <Broke error={error} home={{ href: "/", label: "Back to PitchIQ" }} />;
}
