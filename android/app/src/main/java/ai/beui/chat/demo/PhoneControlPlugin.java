package ai.beui.chat.demo;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Point;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.Display;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PhoneControl")
public class PhoneControlPlugin extends Plugin {

    @PluginMethod
    public void getDeviceInfo(PluginCall call) {
        JSObject info = new JSObject();
        info.put("brand", Build.BRAND);
        info.put("manufacturer", Build.MANUFACTURER);
        info.put("model", Build.MODEL);
        info.put("androidVersion", Build.VERSION.RELEASE);
        info.put("sdkInt", Build.VERSION.SDK_INT);
        info.put("packageName", getContext().getPackageName());

        WindowManager wm = (WindowManager) getContext().getSystemService(Context.WINDOW_SERVICE);
        Display display = wm.getDefaultDisplay();
        Point size = new Point();
        display.getRealSize(size);
        info.put("screenWidth", size.x);
        info.put("screenHeight", size.y);
        info.put("density", getContext().getResources().getDisplayMetrics().density);
        info.put("accessibilityEnabled", isAccessibilityEnabled());
        call.resolve(info);
    }

    @PluginMethod
    public void openApp(PluginCall call) {
        String packageName = call.getString("packageName");
        if (packageName == null || packageName.trim().isEmpty()) {
            call.reject("packageName is required");
            return;
        }
        Intent intent = getContext().getPackageManager().getLaunchIntentForPackage(packageName.trim());
        if (intent == null) {
            call.reject("App not found: " + packageName);
            return;
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.trim().isEmpty()) {
            call.reject("url is required");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url.trim()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void copyText(PluginCall call) {
        String text = call.getString("text", "");
        ClipboardManager clipboard = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
        clipboard.setPrimaryClip(ClipData.newPlainText("beUI Chat", text));
        call.resolve();
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        String text = call.getString("text", "");
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("text/plain");
        intent.putExtra(Intent.EXTRA_TEXT, text);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(Intent.createChooser(intent, "分享文本"));
        call.resolve();
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void readScreen(PluginCall call) {
        if (PhoneAccessibilityService.instance == null) {
            call.reject("Accessibility service is not enabled");
            return;
        }
        try {
            String tree = PhoneAccessibilityService.instance.dumpScreenTree();
            JSObject result = new JSObject();
            result.put("tree", tree);
            call.resolve(result);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void captureScreenshot(PluginCall call) {
        if (PhoneAccessibilityService.instance == null) {
            call.reject("Accessibility service is not enabled");
            return;
        }
        PhoneAccessibilityService.instance.captureScreenshot(new PhoneAccessibilityService.ScreenshotCallback() {
            @Override
            public void onSuccess(String dataUrl) {
                JSObject result = new JSObject();
                result.put("image", dataUrl);
                call.resolve(result);
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void performGlobalAction(PluginCall call) {
        String action = call.getString("action", "back");
        if (PhoneAccessibilityService.instance == null) {
            call.reject("Accessibility service is not enabled");
            return;
        }
        int code;
        switch (action) {
            case "home":
                code = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_HOME;
                break;
            case "recent":
                code = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_RECENTS;
                break;
            case "notifications":
                code = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS;
                break;
            case "quick_settings":
                code = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_QUICK_SETTINGS;
                break;
            case "back":
            default:
                code = android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_BACK;
                break;
        }
        boolean ok = PhoneAccessibilityService.instance.performGlobalAction(code);
        if (!ok) call.reject("Global action failed");
        else call.resolve();
    }

    @PluginMethod
    public void tap(PluginCall call) {
        if (PhoneAccessibilityService.instance == null) {
            call.reject("Accessibility service is not enabled");
            return;
        }
        Double x = call.getDouble("x");
        Double y = call.getDouble("y");
        if (x == null || y == null) {
            call.reject("x and y normalized coordinates are required");
            return;
        }
        PhoneAccessibilityService.instance.tapNormalized(x, y, result -> {
            if (result) call.resolve();
            else call.reject("Gesture failed");
        });
    }

    @PluginMethod
    public void swipe(PluginCall call) {
        if (PhoneAccessibilityService.instance == null) {
            call.reject("Accessibility service is not enabled");
            return;
        }
        Double x1 = call.getDouble("x1");
        Double y1 = call.getDouble("y1");
        Double x2 = call.getDouble("x2");
        Double y2 = call.getDouble("y2");
        if (x1 == null || y1 == null || x2 == null || y2 == null) {
            call.reject("x1,y1,x2,y2 normalized coordinates are required");
            return;
        }
        Long duration = call.getLong("duration", 350L);
        PhoneAccessibilityService.instance.swipeNormalized(x1, y1, x2, y2, duration, result -> {
            if (result) call.resolve();
            else call.reject("Gesture failed");
        });
    }

    private boolean isAccessibilityEnabled() {
        String enabled = Settings.Secure.getString(
                getContext().getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        );
        return enabled != null && enabled.contains(getContext().getPackageName() + "/" + PhoneAccessibilityService.class.getName());
    }
}
