export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
export const SPRING_MORPH = { type: "spring", stiffness: 420, damping: 34, mass: 0.9 } as const;
export const SPRING_SOFT = { type: "spring", stiffness: 260, damping: 28, mass: 1 } as const;
export const SPRING_PRESS = { type: "spring", stiffness: 500, damping: 32, mass: 0.8 } as const;
export const SPRING_PANEL = { type: "spring", stiffness: 380, damping: 32, mass: 0.9 } as const;
export const SPRING_LAYOUT = { type: "spring", stiffness: 420, damping: 36, mass: 0.9 } as const;
