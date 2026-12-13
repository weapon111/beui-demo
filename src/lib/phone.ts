import { registerPlugin } from "@capacitor/core";

export type DeviceInfo = {
  brand?: string;
  manufacturer?: string;
  model?: string;
  androidVersion?: string;
  sdkInt?: number;
  packageName?: string;
  screenWidth?: number;
  screenHeight?: number;
  density?: number;
  accessibilityEnabled?: boolean;
};

export type PhoneControlPlugin = {
  getDeviceInfo: () => Promise<DeviceInfo>;
  openApp: (options: { packageName: string }) => Promise<void>;
  openUrl: (options: { url: string }) => Promise<void>;
  copyText: (options: { text: string }) => Promise<void>;
  shareText: (options: { text: string }) => Promise<void>;
  openAccessibilitySettings: () => Promise<void>;
  performGlobalAction: (options: { action: "back" | "home" | "recent" | "notifications" | "quick_settings" }) => Promise<void>;
  readScreen: () => Promise<{ tree: string }>;
  captureScreenshot: () => Promise<{ image: string }>;
  tap: (options: { x: number; y: number }) => Promise<void>;
  swipe: (options: { x1: number; y1: number; x2: number; y2: number; duration?: number }) => Promise<void>;
};

export const PhoneControl = registerPlugin<PhoneControlPlugin>("PhoneControl");

export async function phoneAvailable() {
  try {
    await PhoneControl.getDeviceInfo();
    return true;
  } catch {
    return false;
  }
}
