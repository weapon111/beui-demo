import { useState } from "react";
import { Button } from "./components/beui/motion/button/base";
import { PromptInput } from "./components/beui/agents/prompt-input";
import {
  AnimatedToastStack,
  useAnimatedToastStack,
} from "./components/beui/motion/animated-toast-stack";

const models = [
  { value: "beui-demo-fast", label: "快速模型" },
  { value: "beui-demo-pro", label: "专业模型" },
];

const commands = [
  { value: "总结", label: "总结", description: "提炼当前内容的重点" },
  { value: "改写", label: "改写", description: "调整表达风格" },
  { value: "翻译", label: "翻译", description: "翻译成英文" },
];

export default function App() {
  const [count, setCount] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(models[0].value);
  const [command, setCommand] = useState(commands[0].value);
  const [loading, setLoading] = useState(false);
  const { toasts, push, dismiss } = useAnimatedToastStack();

  const handleSubmit = (value: string) => {
    if (!value.trim()) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      push({
        title: "演示请求已完成",
        description: `模型：${model}；命令：${command}；内容：${value.slice(0, 40)}`,
        status: "success",
      });
    }, 900);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-6 py-16">
        <header className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">beUI local demo</p>
          <h1 className="text-4xl font-semibold tracking-tight">React + Vite + Tailwind</h1>
          <p className="max-w-2xl text-muted-foreground">
            已接入 Button、Animated Toast Stack 和 Prompt Input。Toast 与输入框只做前端交互，未连接真实模型。
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={() => setCount((v) => v + 1)}>
            点击计数：{count}
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              push({
                title: "操作成功",
                description: "这是一条来自 AnimatedToastStack 的通知。",
                status: "success",
              })
            }
          >
            弹出 Toast
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              push({
                title: "提示",
                description: "Prompt Input 支持模型、斜杠命令、加载和停止状态。",
                status: "info",
              })
            }
          >
            查看输入框说明
          </Button>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <PromptInput
            value={prompt}
            onValueChange={setPrompt}
            onSubmit={handleSubmit}
            models={models}
            model={model}
            onModelChange={setModel}
            commands={commands}
            command={command}
            onCommandChange={setCommand}
            loading={loading}
            onStop={() => setLoading(false)}
            placeholder="输入问题，或用 / 选择命令…"
          />
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">Button</h2>
            <p className="mt-2 text-sm text-muted-foreground">主按钮、次按钮、幽灵按钮和按压反馈。</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">Toast</h2>
            <p className="mt-2 text-sm text-muted-foreground">右下角堆叠、自动关闭、手动关闭和状态样式。</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">Prompt Input</h2>
            <p className="mt-2 text-sm text-muted-foreground">模型选择、斜杠命令、提交、加载和停止。</p>
          </div>
        </section>
      </section>
      <AnimatedToastStack toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}
