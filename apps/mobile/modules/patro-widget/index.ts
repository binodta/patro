/**
 * Redraws the Home screen widget (modules/patro-widget). A no-op where there
 * is no widget: on iOS until its widget exists, and in the web preview.
 */
import { requireOptionalNativeModule } from "expo";

const native = requireOptionalNativeModule<{ reload(): void }>("PatroWidget");

export function reloadWidget(): void {
  native?.reload();
}
