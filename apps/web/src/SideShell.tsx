import type { ReactNode } from "react";

export type SideTab = "detail" | "lives" | "journal";

const TABS: readonly { id: SideTab; label: string }[] = [
  { id: "detail", label: "Fiche" },
  { id: "lives", label: "Vies" },
  { id: "journal", label: "Journal" },
];

interface SideShellProps {
  tab: SideTab;
  onTab: (tab: SideTab) => void;
  detailBadge?: boolean;
  detail: ReactNode;
  lives: ReactNode;
  journal: ReactNode;
}

/** Anchored right column with exclusive tabs (Pass B — no map overlays). */
export function SideShell({
  tab,
  onTab,
  detailBadge = false,
  detail,
  lives,
  journal,
}: SideShellProps) {
  const focusTab = (id: SideTab) => {
    onTab(id);
    queueMicrotask(() => {
      document.getElementById(`side-tab-${id}`)?.focus();
    });
  };

  return (
    <div className="side-stack">
      <div className="side-tabs" role="tablist" aria-label="Panneau latéral">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`side-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="side-panel-active"
            tabIndex={tab === id ? 0 : -1}
            className={tab === id ? "side-tab is-active" : "side-tab"}
            onClick={() => onTab(id)}
            onKeyDown={(e) => {
              const i = TABS.findIndex((t) => t.id === tab);
              if (i < 0) return;
              let next = -1;
              if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % TABS.length;
              if (e.key === "ArrowLeft" || e.key === "ArrowUp")
                next = (i - 1 + TABS.length) % TABS.length;
              if (e.key === "Home") next = 0;
              if (e.key === "End") next = TABS.length - 1;
              if (next < 0) return;
              e.preventDefault();
              focusTab(TABS[next]!.id);
            }}
          >
            {label}
            {id === "detail" && detailBadge ? (
              <span className="side-tab-dot" aria-hidden />
            ) : null}
          </button>
        ))}
      </div>
      <div
        className="side-tab-body"
        role="tabpanel"
        id="side-panel-active"
        aria-labelledby={`side-tab-${tab}`}
      >
        {tab === "detail" ? detail : null}
        {tab === "lives" ? lives : null}
        {tab === "journal" ? journal : null}
      </div>
    </div>
  );
}
