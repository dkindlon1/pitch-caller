import { headers } from "next/headers";
import { isAppAgent } from "./in_app";

export const inApp = async () => isAppAgent((await headers()).get("user-agent"));
