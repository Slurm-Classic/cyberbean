import type { CatalogItem, StatKey } from "../types";
import { STAT_LABELS } from "../types";
import { ROLE_RANK_NOTES } from "../data/roleNotes";
import { themeForRole } from "../data/roleThemes";
import { RoleIcon } from "./RoleIcon";
import { SourceBadge } from "./SourceBadge";

interface Props {
  role: CatalogItem | undefined;
  rank: number;
  stats: Record<StatKey, number>;
  onRankChange: (rank: number) => void;
  onRoll: (label: string, modifier: number) => void;
}

export function RolePanel({ role, rank, stats, onRankChange, onRoll }: Props) {
  if (!role) {
    return (
      <section className="panel">
        <h2>Role</h2>
        <p className="muted">Pick a Role in the header.</p>
      </section>
    );
  }

  const abilities = (role.system?.abilities ?? []) as Array<Record<string, any>>;
  const statKey = (role.system?.stat ?? "cool") as StatKey;
  const statLabel = STAT_LABELS[statKey] ?? String(role.system?.stat ?? "—");
  const page = role.system?.sources?.[0]?.page;
  const note = ROLE_RANK_NOTES[role.name];
  const theme = themeForRole(role.name);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>
          <RoleIcon role={role.name} size={26} />
          {role.name}
          <span className="role-swatches" aria-hidden="true">
            <i style={{ background: theme.accent }} />
            <i style={{ background: theme.accent2 }} />
          </span>
        </h2>
        <SourceBadge item={role} all />
      </div>

      <p className="role-main">
        <strong>{role.system?.mainRoleAbility}</strong>
        {role.system?.stat && role.system.stat !== "--" ? (
          <span className="muted"> · {statLabel}</span>
        ) : null}
      </p>

      <label className="inline-field">
        Role rank
        <input
          type="number"
          min={1}
          max={10}
          value={rank}
          onChange={(e) => onRankChange(Math.max(1, Math.min(10, Number(e.target.value))))}
        />
      </label>

      {note ? <p className="role-note muted small">{note}</p> : null}

      {abilities.length > 0 ? (
        <ul className="ability-list">
          {abilities.map((ability, index) => {
            const multiplier = Number(ability.multiplier ?? 1) || 1;
            const value = multiplier < 1 ? Math.floor(rank * multiplier) : rank;
            const abilityStat = (ability.stat ?? "--") as string;
            return (
              <li key={`${ability.name}-${index}`} className="ability">
                <div>
                  <span className="ability-name">{ability.name}</span>
                  <span className="muted">
                    {" "}
                    · rank {value}
                    {ability.bonusRatio ? ` · ratio ${ability.bonusRatio}` : ""}
                    {ability.skill && ability.skill !== "--" ? ` · ${ability.skill}` : ""}
                  </span>
                </div>
                {ability.hasRoll && abilityStat !== "--" && (
                  <button
                    type="button"
                    onClick={() =>
                      onRoll(
                        `${role.name}: ${ability.name}`,
                        value + (stats[abilityStat as StatKey] ?? 0),
                      )
                    }
                  >
                    Roll
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : !note ? (
        <p className="muted">
          This Role's ability is narrative/rank-based; rank scales its power and scope.
        </p>
      ) : null}

      {page ? (
        <p className="muted small role-page">
          Rank table: {role.sourceBook ?? "core book"} p. {page}
        </p>
      ) : null}
    </section>
  );
}
