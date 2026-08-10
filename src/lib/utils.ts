import { clsx, type ClassValue } from "clsx";

/** Small class-name combiner. The only styling utility we need — no CVA, no tailwind-merge. */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
