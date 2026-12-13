import { useState } from "react";
import { Button } from "./beui/motion/button/base";
import { PhoneControl } from "../lib/phone";
import { validateWebhookPlugin, type Plugin } from "../lib/plugins";

type Notice = (title: string, description: string, status: "success" | "error" | "info") => void;

type Props = {
  open: boolean;
  enabled: boolean;
  plugins: Plugin[];
  onClose: () => void;
  onEnabledChange: (enabled: boolean) => void;
  onPluginsChange: (plugins: Plugin[]) => void;
  onNotice: Notice;
};

const EXAMPLE_PLUGIN = `{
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
}`;

export function CreativePanel({ open, enabled, plugins, onClose, onEnabledChange, onPluginsChange, onNotice }: Props) {
  const [json, setJson] = useState(EXAMPLE_PLUGIN);
  const [busy, setBusy] = useState<string | null>(null);
  const [screenTree, setScreenTree] = useState("");
  const [screenImage, setScreenImage] = useState("");

  if (!open) return null;

  const runPhone = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    try {
      await action();
    } catch (error) {
      onNotice("操作失败", error instanceof Error ? error.message : "未知错误", "error");
    } finally {
      setBusy(null);
    }
  };

  const addPlugin = () => {
    try {
      const plugin = validateWebhookPlugin(json);
      if (plugins.some((item) => item.id === plugin.id)) {
        onNotice("插件 ID 已存在", "请修改 id 后再添加", "error");
        return;
      }
      onPluginsChange([...plugins, plugin]);
    } catch (error) {
      onNotice("插件 JSON 无效", error instanceof Error ? error.message : "未知错误", "error");
    }
  };

  return (
    <div className="settings-overlay" role="dialog" aria-modal="true" aria-label="创造模式">
      <div className="settings-card creative-card">
        <div className="settings-head">
          <div>
            <h2>创造模式</h2>
            <p>启用手机工具和 Webhook 插件。点击、滑动、全局操作需要先在系统设置中开启本应用的无障碍服务。</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="关闭创造模式" onClick={onClose}>
            ×
          </Button>
        </div>

        <section className="creative-section">
          <label className="switch switch-large">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => onEnabledChange(event.target.checked)}
            />
            <span>{enabled ? "创造模式已开启：AI 可调用已启用工具" : "创造模式已关闭"}</span>
          </label>
        </section>

        <section className="creative-section">
          <h3>手机能力</h3>
          <div className="tool-grid">
            <Button variant="secondary" disabled={busy === "info"} onClick={() => runPhone("info", async () => {
              const info = await PhoneControl.getDeviceInfo();
              onNotice("设备信息", JSON.stringify(info), "info");
            })}>
              读取设备信息
            </Button>
            <Button variant="secondary" disabled={busy === "access"} onClick={() => runPhone("access", () => PhoneControl.openAccessibilitySettings())}>
              开启无障碍
            </Button>
            <Button variant="secondary" disabled={busy === "tree"} onClick={() => runPhone("tree", async () => {
              const result = await PhoneControl.readScreen();
              setScreenTree(result.tree);
            })}>
              读取屏幕节点
            </Button>
            <Button variant="secondary" disabled={busy === "shot"} onClick={() => runPhone("shot", async () => {
              const result = await PhoneControl.captureScreenshot();
              setScreenImage(result.image);
            })}>
              截图识别
            </Button>
            <Button variant="secondary" disabled={busy === "back"} onClick={() => runPhone("back", () => PhoneControl.performGlobalAction({ action: "back" }))}>
              返回
            </Button>
            <Button variant="secondary" disabled={busy === "home"} onClick={() => runPhone("home", () => PhoneControl.performGlobalAction({ action: "home" }))}>
              主页
            </Button>
            <Button variant="secondary" disabled={busy === "recent"} onClick={() => runPhone("recent", () => PhoneControl.performGlobalAction({ action: "recent" }))}>
              最近任务
            </Button>
          </div>
          {screenImage && (
            <div className="screen-preview">
              <img src={screenImage} alt="当前屏幕截图" />
            </div>
          )}
          {screenTree && (
            <pre className="screen-tree">{screenTree.slice(0, 6000)}</pre>
          )}
          <p className="settings-note">
            节点树可识别文字、控件类型和坐标；截图使用 Android 无障碍截图能力，需要 Android 11+。自绘界面、游戏画面可能没有文本节点，此时以截图视觉识别为主。
          </p>
        </section>

        <section className="creative-section">
          <h3>已安装插件</h3>
          <div className="plugin-list">
            {plugins.map((plugin) => (
              <div key={plugin.id} className="plugin-item">
                <div>
                  <strong>{plugin.name}</strong>
                  <p>{plugin.description}</p>
                  <small>{plugin.tools.length} 个工具 · {plugin.kind === "webhook" ? plugin.baseUrl : "内置"}</small>
                </div>
                <div className="plugin-actions">
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={plugin.enabled}
                      onChange={() => onPluginsChange(plugins.map((item) => item.id === plugin.id ? { ...item, enabled: !item.enabled } : item))}
                    />
                    <span>{plugin.enabled ? "已启用" : "已停用"}</span>
                  </label>
                  {plugin.kind === "webhook" && (
                    <Button variant="ghost" size="icon" aria-label="删除插件" onClick={() => onPluginsChange(plugins.filter((item) => item.id !== plugin.id))}>
                      删除
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="creative-section">
          <h3>添加 Webhook 插件</h3>
          <textarea
            className="plugin-editor"
            value={json}
            onChange={(event) => setJson(event.target.value)}
            spellCheck={false}
          />
          <div className="settings-actions">
            <Button variant="primary" onClick={addPlugin}>
              校验并添加
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
