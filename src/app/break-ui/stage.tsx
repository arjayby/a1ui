"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useRouter } from "next/navigation";
import { Component, useEffect, type ReactNode } from "react";

import { HydrationMarker } from "@/components/hydration-marker";

import registry from "../../../registry.json";

import { cases } from "./cases";
import { fixtures, stateLabels, states, type DataState } from "./fixtures";

// Said on the page, so a new item without a case is not mistaken for one that held up.
const covered = new Set(cases.flatMap(({ id, items = [id] }) => items));
const uncovered = registry.items.filter(({ name }) => !covered.has(name)).map(({ title }) => title);

/** One component that throws on its data must not hide the rest. The message is a finding. */
class CaseBoundary extends Component<{ children: ReactNode }, { message?: string }> {
  state: { message?: string } = {};
  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) };
  }
  render() {
    return this.state.message === undefined ? (
      this.props.children
    ) : (
      <p data-break-crash="" style={{ color: "crimson", font: "13px monospace" }}>
        Threw: {this.state.message}
      </p>
    );
  }
}

// The switch is chrome, not part of the design under test: system font, gray track, white pill.
const bar = {
  position: "fixed",
  bottom: 12,
  left: "50%",
  transform: "translateX(-50%)",
  zIndex: 2147483647,
  display: "flex",
  maxWidth: "calc(100vw - 16px)",
  overflowX: "auto",
  gap: 2,
  padding: 2,
  borderRadius: 8,
  background: "#d4d4d4",
  font: "12px system-ui",
} as const;

export function BreakStage({
  data,
  only,
  width,
  direction,
}: {
  data?: string;
  only?: string;
  width?: string;
  direction?: string;
}) {
  const router = useRouter();
  const state: DataState = states.find((name) => name === data) ?? "demo";
  const rtl = direction === "rtl";
  const picked = only?.split(",");
  const shown = picked ? cases.filter(({ id }) => picked.includes(id)) : cases;

  // Popups render in a portal on body, so the direction has to sit on the document.
  useEffect(() => {
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    return () => document.documentElement.removeAttribute("dir");
  }, [rtl]);

  const choose = (next: DataState) => {
    const query = new URLSearchParams(window.location.search);
    query.set("data", next);
    router.replace(`/break-ui?${query}`, { scroll: false });
  };

  return (
    <DirectionProvider direction={rtl ? "rtl" : "ltr"}>
      <HydrationMarker />
      <main
        style={{ width: "100%", maxWidth: Number(width) || 640, margin: "0 auto", padding: "16px 0 96px" }}
      >
        {/* A new key per state: uncontrolled components must start from the new fixture. */}
        {shown.map(({ id, title, render: Render }) => (
          <section key={`${id}-${state}`} data-case={id} style={{ padding: "0 16px 40px" }}>
            <h2 style={{ font: "11px system-ui", opacity: 0.6, margin: "0 0 8px" }}>{title}</h2>
            <CaseBoundary>
              <div data-case-body="">
                <Render data={fixtures[state]} />
              </div>
            </CaseBoundary>
          </section>
        ))}
        {!picked && uncovered.length > 0 && (
          <p style={{ font: "11px system-ui", opacity: 0.6, padding: "0 16px" }}>
            No case yet: {uncovered.join(", ")}
          </p>
        )}
      </main>
      <div role="group" aria-label="Fixture" data-break-toggle="" dir="ltr" style={bar}>
        {states.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === state}
            onClick={() => choose(name)}
            style={{
              flex: "none",
              padding: "4px 10px",
              borderRadius: 6,
              color: "#171717",
              background: name === state ? "#fff" : "transparent",
            }}
          >
            {stateLabels[name]}
          </button>
        ))}
      </div>
    </DirectionProvider>
  );
}
