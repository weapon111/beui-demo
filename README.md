# beUI AI Chat Demo

[![CI](https://github.com/weapon111/beui-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/weapon111/beui-demo/actions/workflows/ci.yml)

Mobile AI chat agent for Android (React + Capacitor) with OpenAI-compatible models, function calling, accessibility-based phone control, screenshot vision, and webhook plugins.

一个基于 **React + TypeScript + Vite + Tailwind CSS v4 + beUI 组件** 的手机端 AI 聊天应用，并通过 **Capacitor 7** 打包为 Android APK。

<p align="center"><img src="docs/screenshot.png" alt="beUI AI Chat 界面截图" width="320" /></p>

当前版本包含：

- 极简工具风聊天界面，适配手机状态栏、键盘弹起和底部安全区。
- 本地聊天历史、停止生成、错误提示、侧栏抽屉；常规回复完成不弹多余通知。
- OpenAI 兼容模型接入：Base URL、API Key、模型 ID、连接测试。
- OpenAI Function Calling 工具循环，最多 5 轮工具调用。
- 创造模式：手机控制、无障碍节点树读取、屏幕截图识别、Webhook 插件。
- Android 原生无障碍服务：全局返回、主页、最近任务、通知、快速设置、归一化坐标点击和滑动。
- 截图结果可在聊天中预览，并作为视觉消息发送给支持图片输入的模型。

## 下载 Android APK

最新 Release 资产：

[beui-chat-demo-v1.0.2.apk](https://github.com/weapon111/beui-demo/releases/latest/download/beui-chat-demo-v1.0.2.apk)

> 若 Release 尚未发布或资产名称变化，以 [Releases 页面](https://github.com/weapon111/beui-demo/releases) 为准。

APK 信息：

- 包名：`ai.beui.chat.demo`
- 应用名：`beUI Chat`
- versionName：`1.0.2`
- versionCode：`3`
- minSdk：`23`
- targetSdk：`35`
- APK SHA256：`57f69c0fc507e1ade311d2f0b9a15cb6d603a446e40316d006ee56f37ebc8191`

## 本地运行 Web 版本

需要 Node.js 22.18+（见 `package.json` 的 `engines`）。

```bash
npm install
npm run dev
```

检查与测试（CI 同样运行这三项）：

```bash
npm run lint
npm test
npm run build
```

生产构建：

```bash
npm run build
```

构建产物位于 `dist/`。

## 打包 Android APK

当前工程使用 Capacitor 7，建议环境：

- Node.js 22+
- JDK 17
- Android SDK Platform 35
- Android Build Tools 35.0.0

同步 Web 资源并构建 Debug APK：

```bash
npm run build
npx cap sync android
gradle -p android assembleDebug
```

如果使用 Android Studio，直接打开 `android/` 目录并运行 `app` 即可。若仓库中没有 Gradle Wrapper Jar，可在安装 Gradle 8.11.1 后执行 `gradle wrapper --gradle-version 8.11.1` 重新生成。

APK 输出位置：

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

如果使用 JDK 17 而不是 Capacitor 7 默认要求的 JDK 21，需要保留工程中对 `JavaVersion.VERSION_17` 的兼容覆盖。

## 模型接入

在应用设置中填写：

- Provider：OpenAI、Experiential Labs 或自定义 OpenAI 兼容网关。
- Base URL：例如 `https://api.openai.com/v1`
- API Key：仅保存在当前设备的 `localStorage`。
- Model：例如 `gpt-4o-mini`；若要使用工具调用，模型和网关必须支持 OpenAI Function Calling。
- 视觉识别还要求模型支持图片输入。

请求体当前包含 `model`、`messages`，启用工具时会附加 `tools` 和 `tool_choice: "auto"`。

### 安全限制

- 前端直连要求模型网关允许浏览器 CORS。
- API Key 保存在前端本地存储，只适合个人调试；正式发布或多人使用时应改为后端代理，避免 APK 被解包后泄露密钥。
- 工具调用中的非只读操作会弹出确认；只读的设备信息、节点树和截图仍属于敏感屏幕数据，使用前应确认模型网关和隐私政策。

## 创造模式与手机能力

创造模式可在应用内开启。内置「手机控制」插件提供：

| 工具 | 能力 | 风险级别 |
| --- | --- | --- |
| `phone_get_device_info` | 读取设备、系统、屏幕和无障碍状态 | read |
| `phone_read_screen` | 读取当前窗口的无障碍节点树 | read |
| `phone_capture_screenshot` | 通过无障碍截图能力生成 JPEG | action |
| `phone_open_url` | 打开网址 | action |
| `phone_open_app` | 按包名启动应用 | action |
| `phone_copy_text` | 复制文本到剪贴板 | action |
| `phone_share_text` | 调起系统分享 | action |
| `phone_open_accessibility_settings` | 打开系统无障碍设置 | action |
| `phone_global_action` | 返回、主页、最近任务、通知、快速设置 | danger |
| `phone_tap` | 按归一化坐标点击 | danger |
| `phone_swipe` | 按归一化坐标滑动 | danger |

### 屏幕识别说明

- **节点树识别**：依赖无障碍服务读取窗口内容，可获得文字、控件类型、可点击状态、坐标等信息。
- **截图识别**：使用 Android 11+ 的无障碍截图能力，不需要额外的 MediaProjection 录屏授权；截图会压缩到最长边约 1024px。
- 游戏、自绘界面、部分 Flutter/Compose 或受保护窗口可能没有完整文本节点，此时主要依赖截图视觉识别。
- 无障碍服务不能绕过系统权限、锁屏、应用保护或其他应用的安全限制。

## Webhook 插件

创造模式支持通过 JSON 添加 Webhook 插件。每个插件可声明多个工具，工具调用会以 JSON 请求转发到用户配置的服务。

示例：

```json
{
  "id": "my-webhook",
  "name": "我的 Webhook 插件",
  "description": "把工具调用转发到自己的服务",
  "baseUrl": "https://example.com/api",
  "tools": [
    {
      "name": "my_custom_action",
      "description": "执行我的自定义动作",
      "path": "/action",
      "method": "POST",
      "parameters": {
        "type": "object",
        "properties": {
          "input": { "type": "string" }
        },
        "required": ["input"]
      }
    }
  ]
}
```

## 主要目录

```text
src/
  App.tsx                    聊天界面、消息状态、工具循环
  index.css                  极简工具风主题与安全区适配
  lib/ai.ts                  OpenAI 兼容客户端和类型
  lib/plugins.ts             插件清单、Schema、工具执行
  lib/phone.ts               Capacitor PhoneControl 前端封装
  components/
    SettingsDialog.tsx       模型设置弹窗
    CreativePanel.tsx        创造模式、手机能力和插件管理
    beui/                    beUI 组件源码
android/
  app/src/main/java/...      Capacitor 插件与无障碍服务
  app/src/main/res/xml/      无障碍服务配置
tests/                       src/lib 纯函数单元测试（Node 内置 test runner）
.github/workflows/ci.yml     CI：npm ci + lint + test + build
```

## 已知限制

- 尚未实现后端代理、账号体系、密钥托管和服务端审计。
- 尚未做真机全量回归；状态栏、键盘、Toast、模型 CORS、工具调用、无障碍手势和截图均需在目标手机上验证。
- Debug APK 使用 Android 默认调试签名，不能直接作为正式上架包；上架前需要生成并保管 release keystore。
- 仓库不包含 `node_modules/`、`dist/`、Android 构建产物和本地 SDK 路径。

## License

本项目中的 beUI 组件保留其原始许可证；项目自身代码的许可证以仓库根目录许可证文件为准。