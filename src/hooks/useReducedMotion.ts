import { shouldReduceMotion } from "../utils/motion";

export function useReducedMotion(): boolean {
  return shouldReduceMotion();
}
