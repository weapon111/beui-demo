import { useState } from "react";
import { Button } from "./components/beui/motion/button/base";
import { PromptInput } from "./components/beui/agents/prompt-input";
import { AnimatedToastStack, useAnimatedToastStack } from "./components/beui/motion/animated-toast-stack";

const models = [{ value: "beui-demo-fast", label: "快速模型" }, { value: "beui-demo-pro", label: "专业模型" }];
const commands = [{ value: "总结", label: "总结", description: "提炼当前内容的重点" }, { value: "改写", label: "改写", description: "用更口语化的方式重写" }];

export default function App() {
  const [count, setCount] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(models[0].value);
  const [loading, setLoading] = useState(false);
  const { toasts, showToast, dismissToast } = useAnimatedToastStack({ defaultDuration: 3600, limit: 3 });
  const handleSubmit = (value, selectedModel) => {
    if (!value.trim()) { showToast({ title: "请先输入内容", description: "AI 输入框不能为空。", status: "error" }); return; }
    setLoading(true);
    showToast({ title: "已提交演示请求", description: `模型：${selectedModel ?? model}；这是本地前端演示，不会真实调用模型。`, status: "success", duration: 4200 });
    window.setTimeout(() => { setLoading(false); setPrompt(""); }, 900);
  };
  return <main className="min-h-screen px-5 py-12 text-foreground"><div className="mx-auto flex w-full max-w-3xl flex-col gap-8"><header className="text-center"><p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">beUI Local Demo</p><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">组件接入成功</h1><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground">已接入 Button、Animated Toast Stack 和 Prompt Input。Toast 会在右下角弹出；Prompt Input 支持模型选择、斜杠命令、回车提交和加载状态。</p></header><section className="rounded-2xl border border-border bg-card p-6"><h2 className="mb-4 text-lg font-semibold">基础按钮</h2><div className="flex flex-wrap items-center gap-3"><Button onClick={() => setCount(v => v + 1)}>点击计数：{count}</Button><Button variant="secondary" onClick={() => setCount(0)}>重置</Button><Button variant="ghost" onClick={() => showToast({ title: "提示", description: "这是一条普通通知。", status: "info" })}>显示 Toast</Button></div></section><section className="rounded-2xl border border-border bg-card p-6"><h2 className="mb-4 text-lg font-semibold">AI 输入框</h2><PromptInput value={prompt} onValueChange={setPrompt} models={models} model={model} onModelChange={setModel} commands={commands} loading={loading} onStop={() => setLoading(false)} onSubmit={handleSubmit} labels={{ placeholder: "输入你想让 AI 处理的内容…", send: "发送", stop: "停止", chooseModel: "选择模型", commands: "快捷命令" }} /><p className="mt-3 text-xs text-muted-foreground">提示：输入斜杠可看到快捷命令；当前没有后端，提交只会演示 Toast 和加载状态。</p></section><section className="rounded-2xl border border-border bg-card p-6 text-sm leading-6 text-muted-foreground"><p>组件路径：src/components/beui/</p><p>新增依赖：@floating-ui/dom、@types/node</p><p>许可证：MIT；正式分发时保留版权与许可声明。</p></section></div><AnimatedToastStack toasts={toasts} onDismiss={dismissToast} position="bottom-right" fixed labels={{ dismiss: "关闭通知", region: "通知" }} /></main>;
}
