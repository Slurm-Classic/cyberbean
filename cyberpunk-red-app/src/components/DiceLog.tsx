import type { RollEntry } from "../types";

interface Props {
  entries: RollEntry[];
  onClear: () => void;
  compact?: boolean;
}

export function DiceLog({ entries, onClear, compact = false }: Props) {
  return (
    <section className={`panel log-panel ${compact ? "compact" : ""}`}>
      <div className="panel-head">
        <h2>Roll Log</h2>
        {entries.length > 0 && (
          <button type="button" className="ghost" onClick={onClear}>
            clear
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="muted small">No rolls yet. Hit Roll on a skill or weapon.</p>
      ) : (
        <ul className="log" aria-live="polite">
          {entries.map((entry) => (
            <li key={entry.id} className={`log-entry ${entry.crit ?? ""}`}>
              <div className="log-top">
                <span className="log-label">{entry.label}</span>
                <span className="log-total">{entry.total}</span>
              </div>
              <div className="muted small">
                {entry.detail}
                {entry.kind !== "deathSave" && entry.kind !== "rank" && entry.crit === "success" && " · CRIT 10"}
                {entry.kind !== "deathSave" && entry.kind !== "rank" && entry.crit === "failure" && " · CRIT 1"}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
