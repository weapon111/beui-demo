export function isFocusable(element: HTMLElement | null): boolean {
  if (!element) return false;
  if (element.hasAttribute("disabled")) return false;
  const tag = element.tagName;
  return tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || element.getAttribute("tabindex") !== null;
}
