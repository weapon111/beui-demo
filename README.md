# beUI 本地接入演示

最小 React + TypeScript + Vite + Tailwind CSS v4 项目，演示从本地 beUI 知识库复制 Button 组件并接入主题。

## 运行

```bash
npm install
npm run dev
```

生产构建：

```bash
npm run build
```

## 已接入内容

- `src/components/beui/button.tsx`：beUI Button 源码（MIT）。
- `src/components/beui/lib/`：动画 token、`cn` 工具、音效上下文。
- `src/components/beui/sounds/`：按钮音效引擎。
- `src/index.css`：Tailwind v4 主题变量，包含浅色/深色模式。

## 说明

- 组件源码来自 `../knowledge/beui/ui-components`，保留 MIT 许可声明。
- 这是最小可运行示例，不包含 beUI Pro 付费组件。
- 后续可继续接入 Toast、Dialog、AI Prompt Input、Agent Activity 等组件。

## 2026-12-12 新增组件

- `AnimatedToastStack` + `useAnimatedToastStack`：右下角固定通知，支持成功/错误/信息状态、自动关闭、手动关闭。
- `PromptInput`：AI 输入框，支持模型选择、斜杠命令、回车提交、加载/停止状态。
- 新增依赖：`@floating-ui/dom`、`@types/node`。
- 已通过 `npm run build`，并在浏览器中验证 Toast 弹出与页面渲染。

注意：Prompt Input 当前只做前端交互演示，没有连接真实模型；接入后端时把 `onSubmit` 改成实际请求即可。
