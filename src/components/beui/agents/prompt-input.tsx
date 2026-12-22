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
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { EASE_OUT } from "../lib/ease";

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
  /** Called with the command's value when a slash command is chosen. */
  onCommand?: (value: string) => void;
  loading?: boolean;
  onStop?: () => void;
  onSubmit: (value: string, model?: string) => void;
  /** Convenience override for `labels.placeholder`. */
  placeholder?: string;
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
  onCommand,
  loading = false,
  onStop,
  onSubmit,
  placeholder,
  labels,
  className,
  disabled = false,
  maxLength,
}: PromptInputProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [commandQuery, setCommandQuery] = useState("");
  const [caret, setCaret] = useState(0);
  const mergedLabels = { ...DEFAULT_LABELS, ...labels, ...(placeholder ? { placeholder } : null) };

  const filteredCommands = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();
    if (!query) return commands;
    return commands.filter((item) =>
      [item.label, item.value, item.description].some((field) => field?.toLowerCase().includes(query)),
    );
  }, [commands, commandQuery]);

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

  const selectCommand = useCallback(
    (command: PromptInputCommand) => {
      const before = value.slice(0, caret);
      const after = value.slice(caret);
      const slashIndex = before.lastIndexOf("/");
      const replacement =
        slashIndex >= 0 ? before.slice(0, slashIndex) + command.value + " " : command.value + " ";
      onValueChange(replacement + after);
      onCommand?.(command.value);
      setCommandOpen(false);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [caret, onCommand, onValueChange, value],
  );

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    onValueChange(next);
    const position = event.target.selectionStart;
    setCaret(position);
    const before = next.slice(0, position);
    const slashMatch = before.match(/(?:^|\s)\/([^\s/]*)$/);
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
        if (command) selectCommand(command);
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
    <div
      ref={rootRef}
      className={cn("prompt-input relative rounded-[22px] border border-border bg-card p-3 shadow-sm", className)}
    >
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
        onSelect={selectCommand}
        onHover={setActiveIndex}
        onClose={closeCommands}
        rootRef={rootRef}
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const selected = models.find((item) => item.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (models.length === 0) return null;
  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={labels.modelLabel}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-9 max-w-[220px] items-center gap-2 rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-accent disabled:opacity-50"
      >
        <span className="truncate">{selected?.label ?? labels.chooseModel}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={labels.modelLabel}
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-[min(280px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
          >
            {models.map((item) => (
              <button
                key={item.value}
                type="button"
                role="option"
                aria-selected={item.value === value}
                onClick={() => {
                  onChange?.(item.value);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-accent",
                  item.value === value && "bg-accent/50",
                )}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{item.label}</span>
                  {item.description && <span className="mt-0.5 block text-xs text-muted-foreground">{item.description}</span>}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface CommandMenuProps {
  open: boolean;
  commands: PromptInputCommand[];
  activeIndex: number;
  onSelect: (command: PromptInputCommand) => void;
  onHover: (index: number) => void;
  onClose: () => void;
  rootRef: React.RefObject<HTMLDivElement | null>;
  labels: Required<PromptInputLabels>;
}

function CommandMenu({ open, commands, activeIndex, onSelect, onHover, onClose, rootRef, labels }: CommandMenuProps) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onClose, rootRef]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="listbox"
          aria-label={labels.commandLabel}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.98 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-full max-w-[360px] overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
        >
          <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">{labels.commands}</div>
          {commands.length === 0 ? (
            <div className="px-3 py-3 text-sm text-muted-foreground">{labels.noCommands}</div>
          ) : (
            commands.map((command, index) => (
              <button
                key={command.value}
                type="button"
                role="option"
                aria-selected={activeIndex === index}
                onMouseEnter={() => onHover(index)}
                onClick={() => onSelect(command)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition",
                  activeIndex === index ? "bg-accent" : "hover:bg-accent/60",
                )}
              >
                {command.icon && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">{command.icon}</span>}
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{command.label}</span>
                  {command.description && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{command.description}</span>}
                </span>
              </button>
            ))
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
