/** Google test ad unit IDs — swap for your real IDs before Play Store release. */
export const AD_UNITS = {
  androidBanner: "ca-app-pub-3940256099942544/6300978111",
  iosBanner: "ca-app-pub-3940256099942544/2934735716",
} as const;

export const ADS_ENABLED =
  process.env.EXPO_PUBLIC_ADS_ENABLED === "true" &&
  !!process.env.EXPO_PUBLIC_SUPABASE_URL; // implies env file was set up
