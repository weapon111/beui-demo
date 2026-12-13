import { useEffect, useState } from "react";
import { Button } from "./beui/motion/button/base";
import {
  PROVIDER_PRESETS,
  type AiProvider,
  type AiSettings,
} from "../lib/ai";

type Props = {
  open: boolean;
  settings: AiSettings;
  onClose: () => void;
  onSave: (settings: AiSettings) => void;
  onTest: (settings: AiSettings) => Promise<void>;
  testing: boolean;
};

export function SettingsDialog({ open, settings, onClose, onSave, onTest, testing }: Props) {
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  if (!open) return null;

  const update = (patch: Partial<AiSettings>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const changeProvider = (provider: AiProvider) => {
    const preset = PROVIDER_PRESETS[provider];
    setDraft((prev) => ({
      ...prev,
      provider,
      baseUrl: preset.baseUrl || prev.baseUrl,
      model: preset.model || prev.model,
    }));
  };

  return (
    <div className="settings-overlay" role="dialog" aria-modal="true" aria-label="模型接入设置">
      <div className="settings-card">
        <div className="settings-head">
          <div>
            <h2>OpenAI 兼容接入</h2>
            <p>密钥只保存在当前设备浏览器本地，不会写进代码或随 APK 分发。</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="关闭设置" onClick={onClose}>
            ×
          </Button>
        </div>

        <label className="field">
          <span>服务类型</span>
          <select value={draft.provider} onChange={(e) => changeProvider(e.target.value as AiProvider)}>
            <option value="openai">OpenAI 兼容接口</option>
            <option value="experiential">Experiential Labs</option>
            <option value="custom">自定义网关</option>
          </select>
        </label>

        <label className="field">
          <span>Base URL</span>
          <input
            value={draft.baseUrl}
            onChange={(e) => update({ baseUrl: e.target.value })}
            placeholder="https://api.example.com/v1"
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span>API Key</span>
          <input
            type="password"
            value={draft.apiKey}
            onChange={(e) => update({ apiKey: e.target.value })}
            placeholder="sk-..."
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span>模型 ID</span>
          <input
            value={draft.model}
            onChange={(e) => update({ model: e.target.value })}
            placeholder="例如 gpt-4o-mini、qwen3.8-27b"
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <p className="settings-note">
          直连模式要求网关允许浏览器跨域（CORS）。若接口不允许浏览器调用，需要另搭后端代理；不要把生产密钥放进公开前端。
        </p>

        <div className="settings-actions">
          <Button variant="secondary" onClick={() => onTest(draft)} disabled={testing}>
            {testing ? "测试中…" : "测试连接"}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
          >
            保存
          </Button>
        </div>
      </div>
    </div>
  );
}
