import { createContext, useContext, type ReactNode } from "react";

export type Messages = Record<string, string>;
const I18nContext = createContext<Messages>({});

export function I18nProvider({ messages, children }: { messages: Messages; children: ReactNode }) {
  return <I18nContext.Provider value={messages}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function translate(messages: Messages, key: string, fallback?: string) {
  return messages[key] ?? fallback ?? key;
}
