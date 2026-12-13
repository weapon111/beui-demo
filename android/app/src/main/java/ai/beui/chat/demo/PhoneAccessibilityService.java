package ai.beui.chat.demo;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Bitmap;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Build;
import android.util.DisplayMetrics;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;

public class PhoneAccessibilityService extends AccessibilityService {
    public static PhoneAccessibilityService instance;

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // Screen tree is read on demand; events are not stored.
    }

    @Override
    public void onInterrupt() {
        instance = null;
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }

    private int screenWidth() {
        DisplayMetrics metrics = getResources().getDisplayMetrics();
        return metrics.widthPixels;
    }

    private int screenHeight() {
        DisplayMetrics metrics = getResources().getDisplayMetrics();
        return metrics.heightPixels;
    }

    private float clamp(float value) {
        return Math.max(0f, Math.min(1f, value));
    }

    public void tapNormalized(double nx, double ny, GestureResult callback) {
        Path path = new Path();
        path.moveTo(clamp((float) nx) * screenWidth(), clamp((float) ny) * screenHeight());
        GestureDescription.StrokeDescription stroke =
                new GestureDescription.StrokeDescription(path, 0, 80);
        dispatchGesture(new GestureDescription.Builder().addStroke(stroke).build(),
                new GestureResultCallback() {
                    @Override
                    public void onCompleted(GestureDescription gestureDescription) {
                        callback.onResult(true);
                    }

                    @Override
                    public void onCancelled(GestureDescription gestureDescription) {
                        callback.onResult(false);
                    }
                }, null);
    }

    public void swipeNormalized(double nx1, double ny1, double nx2, double ny2, long duration, GestureResult callback) {
        Path path = new Path();
        path.moveTo(clamp((float) nx1) * screenWidth(), clamp((float) ny1) * screenHeight());
        path.lineTo(clamp((float) nx2) * screenWidth(), clamp((float) ny2) * screenHeight());
        GestureDescription.StrokeDescription stroke =
                new GestureDescription.StrokeDescription(path, 0, Math.max(120, duration));
        dispatchGesture(new GestureDescription.Builder().addStroke(stroke).build(),
                new GestureResultCallback() {
                    @Override
                    public void onCompleted(GestureDescription gestureDescription) {
                        callback.onResult(true);
                    }

                    @Override
                    public void onCancelled(GestureDescription gestureDescription) {
                        callback.onResult(false);
                    }
                }, null);
    }

    public String dumpScreenTree() throws Exception {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) {
            throw new IllegalStateException("当前没有可读取的活动窗口，请确认无障碍服务已开启且屏幕未锁定");
        }
        JSONObject result = new JSONObject();
        result.put("packageName", root.getPackageName() == null ? "" : root.getPackageName().toString());
        result.put("screenWidth", screenWidth());
        result.put("screenHeight", screenHeight());
        JSONArray nodes = new JSONArray();
        collectNode(root, nodes, 0, 0);
        result.put("nodes", nodes);
        return result.toString();
    }

    private void collectNode(AccessibilityNodeInfo node, JSONArray output, int depth, int count) throws Exception {
        if (node == null || depth > 12 || count >= 220) return;

        Rect bounds = new Rect();
        node.getBoundsInScreen(bounds);
        JSONObject item = new JSONObject();
        item.put("depth", depth);
        item.put("className", node.getClassName() == null ? "" : node.getClassName().toString());
        item.put("text", node.getText() == null ? "" : node.getText().toString());
        item.put("contentDescription", node.getContentDescription() == null ? "" : node.getContentDescription().toString());
        item.put("clickable", node.isClickable());
        item.put("scrollable", node.isScrollable());
        item.put("editable", node.isEditable());
        item.put("enabled", node.isEnabled());
        item.put("focused", node.isFocused());
        item.put("bounds", new JSONObject()
                .put("left", bounds.left)
                .put("top", bounds.top)
                .put("right", bounds.right)
                .put("bottom", bounds.bottom)
                .put("x", bounds.left / (double) screenWidth())
                .put("y", bounds.top / (double) screenHeight())
                .put("w", bounds.width() / (double) screenWidth())
                .put("h", bounds.height() / (double) screenHeight()));
        output.put(item);

        int nextCount = count + 1;
        for (int i = 0; i < node.getChildCount() && nextCount < 220; i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child != null) {
                collectNode(child, output, depth + 1, nextCount);
                nextCount++;
            }
        }
    }

    public void captureScreenshot(ScreenshotCallback callback) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            callback.onError("截图需要 Android 11 及以上");
            return;
        }
        takeScreenshot(0, getMainExecutor(), new TakeScreenshotCallback() {
            @Override
            public void onSuccess(ScreenshotResult screenshot) {
                Bitmap hardwareBitmap = null;
                Bitmap softwareBitmap = null;
                try {
                    hardwareBitmap = Bitmap.wrapHardwareBuffer(screenshot.getHardwareBuffer(), null);
                    if (hardwareBitmap == null) {
                        throw new IllegalStateException("无法包装截图缓冲区");
                    }
                    softwareBitmap = hardwareBitmap.copy(Bitmap.Config.ARGB_8888, false);
                    Bitmap scaled = scaleForVision(softwareBitmap, 1024);
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    scaled.compress(Bitmap.CompressFormat.JPEG, 72, out);
                    callback.onSuccess("data:image/jpeg;base64," +
                            android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP));
                    if (scaled != softwareBitmap) scaled.recycle();
                } catch (Exception e) {
                    callback.onError(e.getMessage() == null ? "截图处理失败" : e.getMessage());
                } finally {
                    if (softwareBitmap != null) softwareBitmap.recycle();
                    screenshot.getHardwareBuffer().close();
                }
            }

            @Override
            public void onFailure(int errorCode) {
                callback.onError("截图失败，错误码：" + errorCode);
            }
        });
    }

    private Bitmap scaleForVision(Bitmap source, int maxEdge) {
        int width = source.getWidth();
        int height = source.getHeight();
        int longest = Math.max(width, height);
        if (longest <= maxEdge) return source;
        float scale = maxEdge / (float) longest;
        return Bitmap.createScaledBitmap(source, Math.round(width * scale), Math.round(height * scale), true);
    }

    public interface GestureResult {
        void onResult(boolean success);
    }

    public interface ScreenshotCallback {
        void onSuccess(String dataUrl);
        void onError(String message);
    }
}
