"use client";

import React from "react";

export function JsonView({ data, maxHeight = "240px" }: { data: unknown; maxHeight?: string }) {
  if (data === undefined || data === null) {
    return <span className="text-xs text-gray-500 italic">null</span>;
  }
  const formatted = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  return (
    <pre
      style={{ maxHeight }}
      className="overflow-auto rounded-md bg-[#080c14] p-2.5 text-[11px] leading-relaxed text-emerald-300 border border-[#1e293b] font-mono"
    >
      {formatted}
    </pre>
  );
}
