import { Share } from "react-native";
import { absoluteUrl } from "@gala/core";
import { env } from "./env";

/** Native share sheet with the canonical web URL (opens in-app via Universal/App Links). */
export async function shareLink(path: string, title: string) {
  const url = absoluteUrl(env.siteUrl, path);
  try {
    const res = await Share.share({ title, message: `${title}\n${url}`, url });
    return res.action === Share.sharedAction;
  } catch {
    return false;
  }
}
