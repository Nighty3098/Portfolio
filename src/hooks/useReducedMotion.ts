import { useState, useEffect } from "react";
import { shouldReduceMotion } from "../utils/motion";

export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(shouldReduceMotion);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = () => setReduce(shouldReduceMotion());
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduce;
}
