import { PhoneControl } from "./phone.ts";

export type ToolRisk = "read" | "action" | "danger";

export type ToolDefinition = {
  name: string;
  description: string;
  parameters?: Record<string, unknown>;
  risk?: ToolRisk;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path?: string;
};

export type Plugin = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  kind: "builtin" | "webhook";
  baseUrl?: string;
  tools: ToolDefinition[];
};

export type ToolExecutionResult = {
  text: string;
  imageUrl?: string;
};

const STORAGE_KEY = "beui-creative-plugins-v1";

const phoneTools: ToolDefinition[] = [
  {
    name: "phone_get_device_info",
    description: "读取手机型号、系统版本、屏幕尺寸和无障碍服务状态。",
    risk: "read",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "phone_read_screen",
    description: "读取当前屏幕的无障碍节点树，包括文本、控件类型、可点击状态和归一化坐标。需要开启无障碍服务。",
    risk: "read",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "phone_capture_screenshot",
    description: "截取当前屏幕并返回压缩后的 JPEG 图片；仅在用户确认后执行，图片不会上传到除模型网关外的位置。",
    risk: "action",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "phone_open_url",
    description: "在手机浏览器打开指定 URL。",
    risk: "action",
    parameters: {
      type: "object",
      properties: { url: { type: "string", description: "要打开的完整网址" } },
      required: ["url"],
    },
  },
  {
    name: "phone_open_app",
    description: "按 Android 包名启动已安装应用，例如 com.android.chrome。",
    risk: "action",
    parameters: {
      type: "object",
      properties: { packageName: { type: "string" } },
      required: ["packageName"],
    },
  },
  {
    name: "phone_copy_text",
    description: "把文本复制到手机剪贴板。",
    risk: "action",
    parameters: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
  {
    name: "phone_share_text",
    description: "调起系统分享面板分享文本。",
    risk: "action",
    parameters: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
  {
    name: "phone_open_accessibility_settings",
    description: "打开系统无障碍设置，让用户开启创造模式手势权限。",
    risk: "action",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "phone_global_action",
    description: "执行系统全局操作：back、home、recent、notifications、quick_settings。",
    risk: "danger",
    parameters: {
      type: "object",
      properties: {
        action: {
          type: "string",
          enum: ["back", "home", "recent", "notifications", "quick_settings"],
        },
      },
      required: ["action"],
    },
  },
  {
    name: "phone_tap",
    description: "按归一化坐标点击屏幕，x/y 均为 0 到 1 的比例值。",
    risk: "danger",
    parameters: {
      type: "object",
      properties: {
        x: { type: "number", minimum: 0, maximum: 1 },
        y: { type: "number", minimum: 0, maximum: 1 },
      },
      required: ["x", "y"],
    },
  },
  {
    name: "phone_swipe",
    description: "按归一化坐标滑动屏幕，x1/y1 为起点，x2/y2 为终点。",
    risk: "danger",
    parameters: {
      type: "object",
      properties: {
        x1: { type: "number", minimum: 0, maximum: 1 },
        y1: { type: "number", minimum: 0, maximum: 1 },
        x2: { type: "number", minimum: 0, maximum: 1 },
        y2: { type: "number", minimum: 0, maximum: 1 },
        duration: { type: "number", minimum: 120, maximum: 2000 },
      },
      required: ["x1", "y1", "x2", "y2"],
    },
  },
];

export const DEFAULT_PLUGINS: Plugin[] = [
  {
    id: "phone-control",
    name: "手机控制",
    description: "打开网址/应用、剪贴板、分享、全局操作、点击和滑动。点击与滑动需要开启无障碍服务。",
    enabled: false,
    kind: "builtin",
    tools: phoneTools,
  },
];

export function loadPlugins(): Plugin[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLUGINS;
    const parsed = JSON.parse(raw) as Plugin[];
    if (!Array.isArray(parsed)) return DEFAULT_PLUGINS;
    const hasPhone = parsed.some((plugin) => plugin.id === "phone-control");
    return hasPhone ? parsed : [...parsed, ...DEFAULT_PLUGINS];
  } catch {
    return DEFAULT_PLUGINS;
  }
}

export function savePlugins(plugins: Plugin[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plugins));
}

export function enabledTools(plugins: Plugin[]) {
  return plugins
    .filter((plugin) => plugin.enabled)
    .flatMap((plugin) => plugin.tools.map((tool) => ({ plugin, tool })));
}

export function toolSchemas(plugins: Plugin[]) {
  return enabledTools(plugins).map(({ tool }) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters ?? { type: "object", properties: {} },
    },
  }));
}

export function findTool(plugins: Plugin[], name: string) {
  return enabledTools(plugins).find((item) => item.tool.name === name);
}

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

export async function executeTool(
  plugins: Plugin[],
  name: string,
  args: Record<string, unknown>,
): Promise<string | ToolExecutionResult> {
  const match = findTool(plugins, name);
  if (!match) throw new Error(`未找到已启用工具：${name}`);
  const { plugin, tool } = match;

  if (plugin.kind === "webhook") {
    if (!plugin.baseUrl || !tool.path) {
      throw new Error("Webhook 插件缺少 baseUrl 或 tool.path");
    }
    const url = `${plugin.baseUrl.replace(/\/+$/, "")}${tool.path}`;
    const method = tool.method ?? "POST";
    const init: RequestInit = { method, headers: { "Content-Type": "application/json" } };
    if (method !== "GET") init.body = JSON.stringify(args);
    const response = await fetch(url, init);
    const text = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status}：${text.slice(0, 300)}`);
    return text.slice(0, 4000) || "执行成功，无返回内容";
  }

  switch (name) {
    case "phone_get_device_info":
      return JSON.stringify(await PhoneControl.getDeviceInfo());
    case "phone_read_screen": {
      const { tree } = await PhoneControl.readScreen();
      return { text: tree.slice(0, 12000) };
    }
    case "phone_capture_screenshot": {
      const { image } = await PhoneControl.captureScreenshot();
      return { text: "截图已生成，可作为视觉输入发送给模型。", imageUrl: image };
    }
    case "phone_open_url":
      await PhoneControl.openUrl({ url: asString(args.url) });
      return "已打开网址";
    case "phone_open_app":
      await PhoneControl.openApp({ packageName: asString(args.packageName) });
      return "已尝试启动应用";
    case "phone_copy_text":
      await PhoneControl.copyText({ text: asString(args.text) });
      return "已复制到剪贴板";
    case "phone_share_text":
      await PhoneControl.shareText({ text: asString(args.text) });
      return "已调起分享";
    case "phone_open_accessibility_settings":
      await PhoneControl.openAccessibilitySettings();
      return "已打开无障碍设置";
    case "phone_global_action":
      await PhoneControl.performGlobalAction({
        action: asString(args.action, "back") as "back" | "home" | "recent" | "notifications" | "quick_settings",
      });
      return "全局操作已执行";
    case "phone_tap":
      await PhoneControl.tap({
        x: Number(args.x),
        y: Number(args.y),
      });
      return "点击手势已执行";
    case "phone_swipe":
      await PhoneControl.swipe({
        x1: Number(args.x1),
        y1: Number(args.y1),
        x2: Number(args.x2),
        y2: Number(args.y2),
        duration: args.duration === undefined ? undefined : Number(args.duration),
      });
      return "滑动手势已执行";
    default:
      throw new Error(`不支持的内置工具：${name}`);
  }
}

export function validateWebhookPlugin(json: string): Plugin {
  const data = JSON.parse(json) as Partial<Plugin>;
  if (!data.id || !data.name || !Array.isArray(data.tools) || data.tools.length === 0) {
    throw new Error("插件必须包含 id、name 和至少一个 tools");
  }
  if (!data.baseUrl) throw new Error("Webhook 插件必须包含 baseUrl");
  const tools = data.tools.map((tool) => {
    if (!tool.name || !tool.description || !tool.path) {
      throw new Error("每个工具必须包含 name、description 和 path");
    }
    return {
      name: tool.name,
      description: tool.description,
      path: tool.path,
      method: tool.method ?? "POST",
      parameters: tool.parameters ?? { type: "object", properties: {} },
      risk: tool.risk ?? "action",
    };
  });
  return {
    id: data.id,
    name: data.name,
    description: data.description ?? "",
    enabled: data.enabled ?? true,
    kind: "webhook",
    baseUrl: data.baseUrl,
    tools,
  };
}
