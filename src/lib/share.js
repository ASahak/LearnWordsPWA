export const APP_SHARE_TEXT = "I'm learning new words with LearnWords. Try it, it's free:";

// Opens the phone's share sheet with a link to the app, or copies the link where
// sharing isn't supported (most desktop browsers). Returns "shared" | "copied" | "cancelled".
export async function shareApp(url = window.location.origin) {
  const data = { title: "LearnWords", text: APP_SHARE_TEXT, url };
  if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") return "cancelled";
      // Some browsers expose share() but refuse it; fall back to copying.
    }
  }
  await navigator.clipboard.writeText(`${APP_SHARE_TEXT} ${url}`);
  return "copied";
}
