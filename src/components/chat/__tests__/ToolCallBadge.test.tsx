import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { getToolLabel, ToolCallBadge } from "../ToolCallBadge";

afterEach(() => {
  cleanup();
});

// --- getToolLabel unit tests ---

test("str_replace_editor create", () => {
  expect(getToolLabel("str_replace_editor", { command: "create", path: "/App.jsx" })).toBe("Creating App.jsx");
});

test("str_replace_editor str_replace", () => {
  expect(getToolLabel("str_replace_editor", { command: "str_replace", path: "/src/Button.tsx" })).toBe("Editing Button.tsx");
});

test("str_replace_editor insert", () => {
  expect(getToolLabel("str_replace_editor", { command: "insert", path: "/src/Card.tsx" })).toBe("Editing Card.tsx");
});

test("str_replace_editor view", () => {
  expect(getToolLabel("str_replace_editor", { command: "view", path: "/src/index.ts" })).toBe("Reading index.ts");
});

test("str_replace_editor undo_edit", () => {
  expect(getToolLabel("str_replace_editor", { command: "undo_edit", path: "/App.jsx" })).toBe("Undoing edit to App.jsx");
});

test("str_replace_editor no command with path falls back to Editing", () => {
  expect(getToolLabel("str_replace_editor", { path: "/App.jsx" })).toBe("Editing App.jsx");
});

test("str_replace_editor no args falls back to tool name", () => {
  expect(getToolLabel("str_replace_editor", {})).toBe("str_replace_editor");
});

test("file_manager rename", () => {
  expect(
    getToolLabel("file_manager", { command: "rename", path: "/App.jsx", new_path: "/NewApp.jsx" })
  ).toBe("Renaming App.jsx → NewApp.jsx");
});

test("file_manager delete", () => {
  expect(getToolLabel("file_manager", { command: "delete", path: "/App.jsx" })).toBe("Deleting App.jsx");
});

test("unknown tool name returns tool name", () => {
  expect(getToolLabel("some_other_tool", { command: "foo" })).toBe("some_other_tool");
});

// --- ToolCallBadge rendering tests ---

test("ToolCallBadge shows spinner when state is call", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolCallId: "1",
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "call",
      }}
    />
  );
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  // Spinner: no green dot element
  const badge = screen.getByText("Creating App.jsx").closest("div");
  expect(badge?.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge shows green dot when state is result", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolCallId: "1",
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "result",
        result: "Success",
      }}
    />
  );
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  const badge = screen.getByText("Creating App.jsx").closest("div");
  expect(badge?.querySelector(".bg-emerald-500")).toBeDefined();
});

test("ToolCallBadge renders label text", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolCallId: "1",
        toolName: "str_replace_editor",
        args: { command: "str_replace", path: "/src/Button.tsx" },
        state: "result",
        result: "done",
      }}
    />
  );
  expect(screen.getByText("Editing Button.tsx")).toBeDefined();
});
