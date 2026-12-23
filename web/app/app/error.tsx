"use client";
import { Broke } from "../components/Broke";

// the portal
export default function PortalError({ error }: { error: unknown }) {
  return <Broke error={error} home={{ href: "/app", label: "Your teams" }} />;
}
