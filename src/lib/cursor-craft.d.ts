export interface CursorOptions {
  root?: Element | Document;
  container?: Element | null;
  size?: number;
  magnet?: number;
  lift?: number;
  attract?: number;
  reach?: number;
  pad?: number;
  spring?: { stiffness: number; damping: number };
  auto?: boolean;
  trail?: boolean | { life?: number; max?: number };
  clock?: "raf" | "manual";
  system?: string;
  maxHighlight?: [number, number];
}
export interface CursorController {
  active: boolean;
  layer?: HTMLElement;
  move(x: number, y: number): void;
  press(down: boolean): void;
  frame(ms: number): boolean;
  refresh(): void;
  hide(): void;
  show(): void;
  destroy(): void;
  readonly state: { mode: string; target?: Element | null; tool?: string | null; drawn?: unknown; pointer?: [number, number] | null };
}
export function cursor(opts?: CursorOptions): CursorController;
export function fine(): boolean;
