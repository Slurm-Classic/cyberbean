import type { CatalogItem, Character } from "../types";
import { RoleIcon } from "./RoleIcon";

interface Props {
  character: Character;
  roles: CatalogItem[];
  onChange: (patch: Partial<Character>) => void;
}

export function CharacterHeader({ character, roles, onChange }: Props) {
  const roleName = roles.find((role) => role.id === character.roleId)?.name;
  return (
    <div className="char-header">
      <label className="field">
        <span>Name</span>
        <input
          value={character.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="Street name"
        />
      </label>

      <label className="field">
        <span>Handle</span>
        <input
          value={character.handle}
          onChange={(e) => onChange({ handle: e.target.value })}
          placeholder="Alias"
        />
      </label>

      <label className="field">
        <span>Role</span>
        <div className="role-select-row">
          <RoleIcon role={roleName} size={24} />
          <select
            value={character.roleId ?? ""}
            onChange={(e) => onChange({ roleId: e.target.value || null })}
          >
            <option value="">— none —</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
        </div>
      </label>

      <label className="field narrow">
        <span>Rank</span>
        <input
          type="number"
          min={1}
          max={10}
          value={character.roleRank}
          onChange={(e) =>
            onChange({ roleRank: Math.max(1, Math.min(10, Number(e.target.value))) })
          }
        />
      </label>

      <label className="field narrow">
        <span>Eurobucks</span>
        <input
          type="number"
          min={0}
          value={character.eurobucks}
          onChange={(e) => onChange({ eurobucks: Math.max(0, Number(e.target.value)) })}
        />
      </label>
    </div>
  );
}
