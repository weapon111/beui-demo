# beUI AI Chat Demo

基于 React + TypeScript + Vite + Tailwind CSS v4 + beUI 组件的手机端 AI 聊天应用，使用 Capacitor 7 打包 Android APK。

## 功能

- 极简工具风聊天界面，适配状态栏、键盘弹起和底部安全区。
- 本地聊天历史、停止生成、错误提示和侧栏抽屉；常规回复完成不弹多余通知。
- OpenAI 兼容模型接入：Base URL、API Key、模型 ID、连接测试。
- OpenAI Function Calling 工具循环，最多 5 轮。
- 创造模式：手机控制、无障碍节点树读取、屏幕截图识别、Webhook 插件。
- Android 无障碍服务支持返回、主页、最近任务、通知、快速设置、坐标点击和滑动。
- 截图可在聊天中预览，并作为视觉消息发送给支持图片输入的模型。

## 下载 APK

最新 Release 资产：

[beui-chat-demo-v1.0.0.apk](https://github.com/weapon111/beui-demo/releases/latest/download/beui-chat-demo-v1.0.0.apk)

若 Release 尚未发布或资产名称变化，以 [Releases 页面](https://github.com/weapon111/beui-demo/releases) 为准。

APK 信息：包名 `ai.beui.chat.demo`，应用名 `beUI Chat`，versionName `1.0`，versionCode `1`，minSdk 23，targetSdk 35。

## 本地运行

```bash
npm install
npm run dev
npm run build
```

## 构建 Android

建议 Node.js 22+、JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0。

```bash
npm run build
npx cap sync android
gradle -p android assembleDebug
```

也可以用 Android Studio 打开 `android/` 目录运行。若仓库没有 Gradle Wrapper Jar，可安装 Gradle 8.11.1 后执行 `gradle wrapper --gradle-version 8.11.1` 重新生成。

APK 输出：`android/app/build/outputs/apk/debug/app-debug.apk`。

## 模型与安全

API Key 仅保存在当前设备 localStorage。前端直连要求模型网关允许 CORS；正式发布或多人使用应改为后端代理。非只读手机操作会请求确认，节点树和截图属于敏感屏幕数据。

## 手机工具

- `phone_get_device_info`：设备、系统、屏幕和无障碍状态。
- `phone_read_screen`：读取当前窗口无障碍节点树。
- `phone_capture_screenshot`：无障碍截图并压缩为 JPEG。
- `phone_open_url`、`phone_open_app`、`phone_copy_text`、`phone_share_text`。
- `phone_open_accessibility_settings`：打开无障碍设置。
- `phone_global_action`：返回、主页、最近任务、通知、快速设置。
- `phone_tap`、`phone_swipe`：归一化坐标点击和滑动。

Webhook 插件可在创造模式中添加 JSON 配置，把工具调用转发到用户自己的服务。

## 目录

```text
src/App.tsx                 聊天界面、消息状态和工具循环
src/index.css               极简主题与安全区适配
src/lib/ai.ts               OpenAI 兼容客户端
src/lib/plugins.ts          插件清单、Schema 和执行分发
src/lib/phone.ts            Capacitor PhoneControl 封装
src/components/             设置弹窗和创造模式面板
android/                    Capacitor 插件、无障碍服务和资源
```

## 已知限制

- 尚未实现后端代理、账号体系、密钥托管和服务端审计。
- 真机全量回归尚未完成；状态栏、键盘、CORS、Function Calling、无障碍手势和截图需在目标手机验证。
- Debug APK 使用默认调试签名，不能直接作为正式上架包。
- 仓库不包含 node_modules、dist、Android 构建产物和本地 SDK 路径。
