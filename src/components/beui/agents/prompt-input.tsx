"use client";

import {
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { FloatingPortal, useFloating, useDismiss, useInteractions, useListNavigation, useRole, useClick, useTypeahead, offset, flip, size, autoUpdate } from "@floating-ui/react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../../lib/utils";
import { EASE_OUT, SPRING_MORPH } from "../../lib/ease";
import { ClipResizeFrame } from "./clip-resize-frame";

export interface PromptInputModel {
  value: string;
  label: string;
  description?: string;
}

export interface PromptInputCommand {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

export interface PromptInputLabels {
  placeholder?: string;
  send?: string;
  stop?: string;
  chooseModel?: string;
  commands?: string;
  noCommands?: string;
  modelLabel?: string;
  commandLabel?: string;
}

export interface PromptInputProps {
  value: string;
  onValueChange: (value: string) => void;
  models?: PromptInputModel[];
  model?: string;
  onModelChange?: (value: string) => void;
  commands?: PromptInputCommand[];
  loading?: boolean;
  onStop?: () => void;
  onSubmit: (value: string, model?: string) => void;
  labels?: PromptInputLabels;
  className?: string;
  disabled?: boolean;
  maxLength?: number;
}

const DEFAULT_LABELS: Required<PromptInputLabels> = {
  placeholder: "Ask anything…",
  send: "Send",
  stop: "Stop",
  chooseModel: "Choose model",
  commands: "Commands",
  noCommands: "No matching commands",
  modelLabel: "Model",
  commandLabel: "Command",
};

export function PromptInput({
  value,
  onValueChange,
  models = [],
  model,
  onModelChange,
  commands = [],
  loading = false,
  onStop,
  onSubmit,
  labels,
  className,
  disabled = false,
  maxLength,
}: PromptInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [commandQuery, setCommandQuery] = useState("");
  const [caret, setCaret] = useState(0);
  const mergedLabels = { ...DEFAULT_LABELS, ...labels };

  const filteredCommands = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();
    if (!query) return commands;
    return commands.filter((item) =>
      [item.label, item.value, item.description].some((field) => field?.toLowerCase().includes(query)),
    );
  }, [commands, commandQuery]);

  const selectedModel = models.find((item) => item.value === model);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const nextHeight = Math.min(textarea.scrollHeight, 220);
    textarea.style.height = nextHeight + "px";
  }, [value]);

  const openCommands = useCallback((nextCaret: number) => {
    setCaret(nextCaret);
    setCommandQuery("");
    setActiveIndex(0);
    setCommandOpen(true);
  }, []);

  const closeCommands = useCallback(() => setCommandOpen(false), []);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    onValueChange(next);
    const position = event.target.selectionStart;
    setCaret(position);
    const before = next.slice(0, position);
    const slashMatch = before.match(/(?:^|\s)\/([^\s\/]*)$/);
    if (slashMatch) {
      setCommandQuery(slashMatch[1] ?? "");
      setActiveIndex(0);
      setCommandOpen(true);
    } else {
      setCommandOpen(false);
    }
  };

  const submit = useCallback(() => {
    if (loading || disabled || !value.trim()) return;
    onSubmit(value.trim(), model);
  }, [disabled, loading, model, onSubmit, value]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (commandOpen && filteredCommands.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % filteredCommands.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + filteredCommands.length) % filteredCommands.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        const command = filteredCommands[activeIndex];
        if (command) {
          const before = value.slice(0, caret);
          const after = value.slice(caret);
          const slashIndex = before.lastIndexOf("/");
          const replacement = slashIndex >= 0 ? before.slice(0, slashIndex) + command.value + " " : command.value + " ";
          onValueChange(replacement + after);
          setCommandOpen(false);
          requestAnimationFrame(() => textareaRef.current?.focus());
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setCommandOpen(false);
        return;
      }
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className={cn("prompt-input relative rounded-[22px] border border-border bg-card p-3 shadow-sm", className)}>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (value.slice(0, caret).endsWith("/")) openCommands(caret);
        }}
        rows={1}
        maxLength={maxLength}
        disabled={disabled}
        placeholder={mergedLabels.placeholder}
        aria-label={mergedLabels.placeholder}
        className="max-h-[220px] min-h-[52px] w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 text-foreground outline-none placeholder:text-muted-foreground"
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <ModelSelect
          models={models}
          value={model}
          onChange={onModelChange}
          labels={mergedLabels}
          disabled={disabled || loading}
        />
        <div className="flex items-center gap-2">
          {loading && onStop ? (
            <button type="button" onClick={onStop} className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground transition hover:bg-secondary/80">
              <span className="h-2 w-2 rounded-full bg-current" />{mergedLabels.stop}
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={disabled || loading || !value.trim()} aria-label={mergedLabels.send} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13V3M8 3L3.5 7.5M8 3l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
        </div>
      </div>
      <CommandMenu
        open={commandOpen}
        commands={filteredCommands}
        activeIndex={activeIndex}
        onSelect={(command) => {
          const before = value.slice(0, caret);
          const after = value.slice(caret);
          const slashIndex = before.lastIndexOf("/");
          const replacement = slashIndex >= 0 ? before.slice(0, slashIndex) + command.value + " " : command.value + " ";
          onValueChange(replacement + after);
          setCommandOpen(false);
          textareaRef.current?.focus();
        }}
        onHover={setActiveIndex}
        labels={mergedLabels}
      />
    </div>
  );
}

interface ModelSelectProps {
  models: PromptInputModel[];
  value?: string;
  onChange?: (value: string) => void;
  labels: Required<PromptInputLabels>;
  disabled?: boolean;
}

function ModelSelect({ models, value, onChange, labels, disabled }: ModelSelectProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const selected = models.find((item) => item.value === value);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: "top-start",
    middleware: [offset(8), flip(), size({ apply({ availableWidth, elements }) { elements.floating.style.width = Math.min(280, availableWidth) + "px"; } })],
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([useClick(context), useDismiss(context), useRole(context, { role: "listbox" }), useListNavigation(context), useTypeahead(context)]);

  if (models.length === 0) return null;
  return (
    <>
      <button ref={refs.setReference(buttonRef)} type="button" disabled={disabled} {...getReferenceProps()} className="inline-flex h-9 max-w-[220px] items-center gap-2 rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-accent disabled:opacity-50">
        <span className="truncate">{selected?.label ?? labels.chooseModel}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <FloatingPortal>
        <AnimatePresence>
          {open && (
            <motion.div ref={refs.setFloating} style={floatingStyles} initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4, scale: 0.98 }} transition={{ duration: 0.18, ease: EASE_OUT }} className="z-50 overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl" {...getFloatingProps()}>
              {models.map((item, index) => (
                <button key={item.value} type="button" onClick={() => { onChange?.(item.value); setOpen(false); }} className={cn("flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-accent", index === 0 && "bg-accent/50")}>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.label}</span>
                    {item.description && <span className="mt-0.5 block text-xs text-muted-foreground">{item.description}</span>}
                  </span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </FloatingPortal>
    </>
  );
}

interface CommandMenuProps {
  open: boolean;
  commands: PromptInputCommand[];
  activeIndex: number;
  onSelect: (command: PromptInputCommand) => void;
  onHover: (index: number) => void;
  labels: Required<PromptInputLabels>;
}

function CommandMenu({ open, commands, activeIndex, onSelect, onHover, labels }: CommandMenuProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        const textarea = document.querySelector<HTMLTextAreaElement>("textarea");
        if (textarea && !textarea.contains(event.target as Node)) {
          const closeEvent = new CustomEvent("prompt-input-close-commands");
          textarea.dispatchEvent(closeEvent);
        }
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div ref={ref} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.2, ease: EASE_OUT }} className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-full max-w-[360px] overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl">
          <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">{labels.commands}</div>
          {commands.length === 0 ? (
            <div className="px-3 py-3 text-sm text-muted-foreground">{labels.noCommands}</div>
          ) : commands.map((command, index) => (
            <button key={command.value} type="button" onMouseEnter={() => onHover(index)} onClick={() => onSelect(command)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition", activeIndex === index ? "bg-accent" : "hover:bg-accent/60")}>
              {command.icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">{command.icon}</span>}
              <span className="min-w-0">
                <span className="block text-sm font-medium">{command.label}</span>
                {command.description && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{command.description}</span>}
              </span>
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
