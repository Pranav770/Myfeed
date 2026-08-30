import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const DAILY_NUDGE_ID = "daily-resurface-nudge";

/** Ask permission + (Android 13+) grant POST_NOTIFICATIONS. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!Device.isDevice) return false;
  const settings = await Notifications.getPermissionsAsync();
  let granted =
    settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (!granted) {
    const req = await Notifications.requestPermissionsAsync();
    granted = req.granted;
  }
  if (!granted) return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("resurface", {
      name: "Daily resurface",
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: "#4F46E5",
    });
  }
  return true;
}

/**
 * Local daily 9am reminder (v1 path — works without FCM setup).
 * The `daily-resurface` Edge Function is the production push path.
 */
export async function scheduleDailyNudge(hour = 9): Promise<string | null> {
  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_NUDGE_ID);
  } catch {
    // not scheduled yet
  }
  try {
    return await Notifications.scheduleNotificationAsync({
      identifier: DAILY_NUDGE_ID,
      content: {
        title: "Your saved posts miss you",
        body: "Something you saved is due for a quick revisit today.",
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: "resurface" },
    });
  } catch {
    return null;
  }
}

export async function disableDailyNudge(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_NUDGE_ID);
  } catch {
    // ignore
  }
}

/** Expo push token for the production path; null when unavailable in dev. */
export async function getPushToken(): Promise<string | null> {
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId || !Device.isDevice) return null;
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch {
    return null;
  }
}
