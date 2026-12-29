/**
 * Redraws the Home screen widget (modules/patro-widget). A no-op where there
 * is no widget: on iOS until its widget exists, and in the web preview.
 */
import { requireOptionalNativeModule } from "expo";

const native = requireOptionalNativeModule<{ reload(): void; setNightMode?(theme: string): void }>("PatroWidget");

export function reloadWidget(): void {
  native?.reload();
}

/**
 * Tells Android 12 and later the reader's theme ("light", "dark", or null to
 * follow the phone), so the launch screen, which Android draws before the app
 * runs, opens in it too. A no-op elsewhere.
 */
export function setNightMode(theme: "light" | "dark" | null): void {
  try {
    native?.setNightMode?.(theme ?? "auto");
  } catch {
    // Only the launch screen's colour depends on it.
  }
}
