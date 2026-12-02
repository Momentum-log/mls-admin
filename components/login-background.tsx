"use client";

import React from "react";

/**
 * Minimal flat geometric backdrop for the brand-blue login rail.
 * Uses only solid brand tokens (no gradients, no raw hexes).
 */
export const LoginBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-brand-blue"
    >
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-primary-foreground/10" />
      <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full border border-primary-foreground/10" />
    </div>
  );
};
