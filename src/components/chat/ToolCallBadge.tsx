"use client";

import { Loader2 } from "lucide-react";
import type { ToolInvocation } from "ai";

export function getToolLabel(
  toolName: string,
  args: Record<string, unknown>
): string {
  const filename = (args.path as string | undefined)?.split("/").pop();

  if (toolName === "str_replace_editor") {
    const cmd = args.command as string | undefined;
    if (!filename) return toolName;
    switch (cmd) {
      case "create":
        return `Creating ${filename}`;
      case "str_replace":
      case "insert":
        return `Editing ${filename}`;
      case "view":
        return `Reading ${filename}`;
      case "undo_edit":
        return `Undoing edit to ${filename}`;
      default:
        return `Editing ${filename}`;
    }
  }

  if (toolName === "file_manager") {
    const cmd = args.command as string | undefined;
    if (!filename) return toolName;
    if (cmd === "rename") {
      const newFilename = (args.new_path as string | undefined)
        ?.split("/")
        .pop();
      return `Renaming ${filename} → ${newFilename ?? ""}`;
    }
    if (cmd === "delete") return `Deleting ${filename}`;
    return toolName;
  }

  return toolName;
}

interface ToolCallBadgeProps {
  toolInvocation: ToolInvocation;
}

export function ToolCallBadge({ toolInvocation }: ToolCallBadgeProps) {
  const label = getToolLabel(
    toolInvocation.toolName,
    toolInvocation.args as Record<string, unknown>
  );
  const isDone =
    toolInvocation.state === "result" &&
    "result" in toolInvocation &&
    toolInvocation.result;

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
