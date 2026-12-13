import { useState } from 'react';

/** Pointer hover for a `Pressable` (web and iPad pointers); always `false` on touch. */
export function useHover() {
  const [isHovered, setIsHovered] = useState(false);
  return {
    isHovered,
    hoverProps: { onHoverIn: () => setIsHovered(true), onHoverOut: () => setIsHovered(false) },
  };
}
