import { AD_UNITS, ADS_ENABLED } from "@/lib/ads";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";
import { Platform } from "react-native";

export function AdBanner() {
  if (!ADS_ENABLED) return null;
  return (
    <BannerAd
      unitId={Platform.OS === "ios" ? AD_UNITS.iosBanner : AD_UNITS.androidBanner}
      size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
    />
  );
}
