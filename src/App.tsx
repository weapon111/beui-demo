import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./components/beui/motion/button/base";
import { PromptInput } from "./components/beui/agents/prompt-input";
import {
  AnimatedToastStack,
  useAnimatedToastStack,
} from "./components/beui/motion/animated-toast-stack";
import { SettingsDialog } from "./components/SettingsDialog";
import { CreativePanel } from "./components/CreativePanel";
import {
  createChatCompletion,
  isAiConfigured,
  loadAiSettings,
  saveAiSettings,
  type AiSettings,
  type ChatMessage,
  type ToolCall,
} from "./lib/ai";
import {
  executeTool,
  findTool,
  loadPlugins,
  savePlugins,
  toolSchemas,
  type Plugin,
} from "./lib/plugins";

type Role = "user" | "assistant";
type Message = {
  id: string;
  role: Role | "tool";
  content: string;
  time: string;
  toolCallId?: string;
  toolCalls?: import("./lib/ai").ToolCall[];
  imageUrl?: string;
};

const models = [
  { value: "beui-fast", label: "快速模型" },
  { value: "beui-pro", label: "专业模型" },
];

const commands = [
  { value: "总结", label: "总结", description: "提炼重点" },
  { value: "改写", label: "改写", description: "调整表达" },
  { value: "翻译", label: "翻译", description: "中英互译" },
];

const STORAGE_KEY = "beui-ai-chat-messages-v1";

function nowTime() {
  return new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeReply(text: string, model: string, command: string) {
  const prefix = command ? `【${command}】` : "";
  const modelNote = model === "beui-pro" ? "专业模式" : "快速模式";
  return `${prefix}已收到：“${text}”。\n\n当前是本地演示回复（${modelNote}），还没有连接真实大模型。接入后端后，这里会返回模型生成内容。`;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Message[]) : [
        {
          id: "welcome",
          role: "assistant",
          content: "你好，我是 beUI 聊天助手 Demo。可以输入问题，也可以用 / 选择命令。",
          time: nowTime(),
        },
      ];
    } catch {
      return [];
    }
  });
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(models[0].value);
  const [command, setCommand] = useState(commands[0].value);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creativeOpen, setCreativeOpen] = useState(false);
  const [creativeEnabled, setCreativeEnabled] = useState(false);
  const [plugins, setPlugins] = useState<Plugin[]>(() => loadPlugins());
  const [pendingApproval, setPendingApproval] = useState<{
    toolName: string;
    args: Record<string, unknown>;
    risk: string;
  } | null>(null);
  const approvalResolverRef = useRef<((approved: boolean) => void) | null>(null);
  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings());
  const [testing, setTesting] = useState(false);
  const { toasts, showToast, dismissToast, pause, resume } = useAnimatedToastStack();
  const messageListRef = useRef<HTMLElement>(null);
  const timerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    const list = messageListRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    saveAiSettings(settings);
  }, [settings]);

  useEffect(() => {
    savePlugins(plugins);
  }, [plugins]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const appendAssistant = (content: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-a`,
        role: "assistant",
        content,
        time: nowTime(),
      },
    ]);
  };

  const testConnection = async (nextSettings: AiSettings) => {
    if (!isAiConfigured(nextSettings)) {
      showToast({ title: "请先填写 Base URL、API Key 和模型 ID", status: "error" });
      return;
    }
    setTesting(true);
    try {
      const result = await createChatCompletion(
        nextSettings,
        [{ role: "user", content: "ping" }],
      );
      showToast({
        title: "连接成功",
        description: (result.content ?? "模型已响应").slice(0, 120),
        status: "success",
      });
    } catch (error) {
      showToast({
        title: "连接失败",
        description: error instanceof Error ? error.message : "未知错误",
        status: "error",
      });
    } finally {
      setTesting(false);
    }
  };

  const requestApproval = (toolName: string, args: Record<string, unknown>, risk: string) =>
    new Promise<boolean>((resolve) => {
      approvalResolverRef.current = resolve;
      setPendingApproval({ toolName, args, risk });
    });

  const resolveApproval = (approved: boolean) => {
    setPendingApproval(null);
    approvalResolverRef.current?.(approved);
    approvalResolverRef.current = null;
  };

  const runToolCall = async (call: ToolCall): Promise<{ text: string; imageUrl?: string }> => {
    let args: Record<string, unknown> = {};
    try {
      args = JSON.parse(call.function.arguments || "{}");
    } catch {
      return { text: "工具参数不是合法 JSON，已跳过执行。" };
    }

    const match = findTool(plugins, call.function.name);
    const risk = match?.tool.risk ?? "action";
    if (risk !== "read") {
      const approved = await requestApproval(call.function.name, args, risk);
      if (!approved) return { text: "用户拒绝了该工具调用。" };
    }

    try {
      const result = await executeTool(plugins, call.function.name, args);
      return typeof result === "string" ? { text: result } : result;
    } catch (error) {
      return { text: `工具执行失败：${error instanceof Error ? error.message : "未知错误"}` };
    }
  };

  const send = async (value: string) => {
    const text = value.trim();
    if (!text || loading) return;
    const userMessage: Message = {
      id: `${Date.now()}-u`,
      role: "user",
      content: text,
      time: nowTime(),
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setPrompt("");
    setLoading(true);

    if (!isAiConfigured(settings)) {
      timerRef.current = window.setTimeout(() => {
        appendAssistant(makeReply(text, model, command));
        setLoading(false);
      }, 850);
      return;
    }

    abortRef.current = new AbortController();
    try {
      let apiMessages: ChatMessage[] = nextMessages.map((message) => {
        if (message.role === "tool") {
          return { role: "tool", content: message.content, tool_call_id: message.toolCallId };
        }
        if (message.toolCalls) {
          return { role: "assistant", content: message.content, tool_calls: message.toolCalls };
        }
        if (message.imageUrl) {
          return {
            role: message.role,
            content: [
              { type: "text", text: message.content },
              { type: "image_url", image_url: { url: message.imageUrl } },
            ],
          };
        }
        return { role: message.role, content: message.content };
      });

      for (let step = 0; step < 5; step += 1) {
        const tools = creativeEnabled ? toolSchemas(plugins) : [];
        const result = await createChatCompletion(
          settings,
          apiMessages,
          abortRef.current.signal,
          tools,
        );

        if (result.toolCalls.length === 0) {
          appendAssistant(result.content ?? "（模型没有返回文本）");
          break;
        }

        const assistantMessage: Message = {
          id: `${Date.now()}-a-${step}`,
          role: "assistant",
          content: result.content ?? "",
          time: nowTime(),
          toolCalls: result.toolCalls,
        };
        setMessages((prev) => [...prev, assistantMessage]);
        apiMessages = [
          ...apiMessages,
          { role: "assistant", content: result.content, tool_calls: result.toolCalls },
        ];

        for (const call of result.toolCalls) {
          const toolResult = await runToolCall(call);
          const toolMessage: Message = {
            id: `${Date.now()}-t-${call.id}`,
            role: "tool",
            content: toolResult.text,
            time: nowTime(),
            toolCallId: call.id,
            imageUrl: toolResult.imageUrl,
          };
          setMessages((prev) => [...prev, toolMessage]);
          apiMessages = [
            ...apiMessages,
            { role: "tool", content: toolResult.text, tool_call_id: call.id },
          ];

          if (toolResult.imageUrl) {
            const visionMessage: ChatMessage = {
              role: "user",
              content: [
                { type: "text", text: "这是刚才截取的手机屏幕，请结合截图和无障碍节点信息继续判断。" },
                { type: "image_url", image_url: { url: toolResult.imageUrl } },
              ],
            };
            apiMessages = [...apiMessages, visionMessage];
            setMessages((prev) => [
              ...prev,
              {
                id: `${Date.now()}-vision-${call.id}`,
                role: "user",
                content: "屏幕截图已生成，正在交给模型识别。",
                time: nowTime(),
                imageUrl: toolResult.imageUrl,
              },
            ]);
          }
        }
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        appendAssistant(
          `调用失败：${error instanceof Error ? error.message : "未知错误"}\n\n请检查 Base URL、模型 ID、API Key、网络和网关 CORS 设置。`,
        );
        showToast({
          title: "模型调用失败",
          description: error instanceof Error ? error.message : "未知错误",
          status: "error",
        });
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const stop = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    abortRef.current?.abort();
    setLoading(false);
  };

  const clearChat = () => {
    setMessages([]);
    setSidebarOpen(false);
  };

  const messageCount = useMemo(() => messages.length, [messages]);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">B</div>
          <div>
            <strong>beUI Chat</strong>
            <span>本地演示版</span>
          </div>
        </div>
        <Button variant="primary" className="new-chat" onClick={clearChat}>
          新建对话
        </Button>
        <div className="sidebar-section">
          <p>当前会话</p>
          <div className="session-item active">
            <span>AI 聊天助手</span>
            <small>{messageCount} 条消息</small>
          </div>
        </div>
        <div className="sidebar-footer">
          <p>模型：{isAiConfigured(settings) ? settings.model : "本地模拟"}</p>
          <p>数据保存在浏览器本地</p>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-mask"
          aria-label="关闭侧栏"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="chat-main">
        <header className="chat-header">
          <Button
            variant="ghost"
            size="icon"
            aria-label="打开会话列表"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </Button>
          <div>
            <h1>AI 聊天助手</h1>
            <p>{isAiConfigured(settings) ? `已接入 ${settings.model}` : "本地模拟回复 · 可接入 OpenAI 兼容接口"}</p>
          </div>
          <Button
            variant={creativeEnabled ? "primary" : "ghost"}
            size="icon"
            aria-label="创造模式"
            title="创造模式"
            onClick={() => setCreativeOpen(true)}
          >
            ✦
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="模型接入设置"
            title="模型接入设置"
            onClick={() => setSettingsOpen(true)}
          >
            ⚙
          </Button>
          <Button variant="secondary" onClick={clearChat}>
            清空
          </Button>
        </header>

        <section className="message-list" ref={messageListRef}>
          {messages.map((message) => (
            <article
              key={message.id}
              className={`message-row ${
                message.role === "user" ? "is-user" : message.role === "tool" ? "is-tool" : "is-ai"
              }`}
            >
              <div className="avatar">{message.role === "user" ? "我" : message.role === "tool" ? "工" : "B"}</div>
              <div className="bubble-wrap">
                {message.imageUrl && (
                  <img className="message-image" src={message.imageUrl} alt="屏幕截图" />
                )}
                <div className="bubble">{message.content}</div>
                <time>{message.time}</time>
              </div>
            </article>
          ))}
          {loading && (
            <article className="message-row is-ai">
              <div className="avatar">B</div>
              <div className="bubble typing">
                <span />
                <span />
                <span />
                正在思考…
              </div>
            </article>
          )}
        </section>

        <footer className="composer">
          <PromptInput
            value={prompt}
            onValueChange={setPrompt}
            onSubmit={send}
            models={models}
            model={model}
            onModelChange={setModel}
            commands={commands}
            onCommand={(value) => setCommand(value)}
            loading={loading}
            onStop={stop}
            placeholder="输入消息，或用 / 选择命令…"
          />
          <p className="disclaimer">
            {isAiConfigured(settings)
              ? "消息将直接发送到你配置的模型网关；API Key 仅保存在本机。"
              : "当前为本地模拟回复；点右上角设置接入 OpenAI 兼容接口。"}
          </p>
        </footer>
      </main>

      <AnimatedToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onPause={pause}
        onResume={resume}
        fixed
        position="bottom-center"
        className="w-[calc(100vw-2rem)] max-w-md [bottom:max(1rem,env(safe-area-inset-bottom))]"
      />
      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        testing={testing}
        onClose={() => setSettingsOpen(false)}
        onSave={setSettings}
        onTest={testConnection}
      />
      <CreativePanel
        open={creativeOpen}
        enabled={creativeEnabled}
        plugins={plugins}
        onClose={() => setCreativeOpen(false)}
        onEnabledChange={setCreativeEnabled}
        onPluginsChange={setPlugins}
        onNotice={(title, description, status) => showToast({ title, description, status })}
      />
      {pendingApproval && (
        <div className="settings-overlay" role="dialog" aria-modal="true" aria-label="工具调用确认">
          <div className="settings-card approval-card">
            <h2>允许执行工具？</h2>
            <p>
              <strong>{pendingApproval.toolName}</strong>（{pendingApproval.risk}）
            </p>
            <pre className="approval-args">{JSON.stringify(pendingApproval.args, null, 2)}</pre>
            <div className="settings-actions">
              <Button variant="secondary" onClick={() => resolveApproval(false)}>
                拒绝
              </Button>
              <Button variant="primary" onClick={() => resolveApproval(true)}>
                允许一次
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
