/**
 * Today's date in Android's notification bar (.arch/0015). The app keeps only
 * the choice (settings.json); the widget's receiver posts the notification,
 * and redraws it at each Nepal midnight (DateNotification.kt).
 */
import { PermissionsAndroid, Platform } from "react-native";
import { reloadWidget } from "../modules/patro-widget";
import { saveNotification, savedNotification } from "./storage";

export const notificationAvailable = Platform.OS === "android";

/** Android 13 and later ask the reader before an app may post a notification. */
async function allowed(ask: boolean): Promise<boolean> {
  if (Platform.OS !== "android" || Platform.Version < 33) return true;
  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  if (await PermissionsAndroid.check(permission)) return true;
  return ask && (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED;
}

/** On only while both the setting and the phone's permission are. */
export async function notificationOn(): Promise<boolean> {
  return savedNotification() && (await allowed(false));
}

/** Turns it on or off; false if the reader declined the permission. */
export async function setNotification(on: boolean): Promise<boolean> {
  if (on && !(await allowed(true))) return false;
  saveNotification(on);
  reloadWidget();
  return true;
}
