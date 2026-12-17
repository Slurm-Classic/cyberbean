import { useState } from "react";
import type { CatalogItem, Character } from "../types";
import { resolveInventory, woundLabel } from "../lib/rules";
import {
  petArmor,
  petAttacks,
  petAttributes,
  petCurrentHp,
  petDeathSave,
  petHp,
  petLevel,
  petSeriouslyWounded,
  petSkills,
  petWoundState,
  type PetAttack,
  type PetSkill,
} from "../lib/pets";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  byId: Map<string, CatalogItem>;
  onSetDamage: (item: CatalogItem, damage: number) => void;
  onHeal: (item: CatalogItem) => void;
  onAttack: (item: CatalogItem, attack: PetAttack, dv: number | null) => void;
  onSkill: (item: CatalogItem, skill: PetSkill) => void;
  onDeathSave: (item: CatalogItem) => void;
}

function traitList(item: CatalogItem, key: "abilities" | "cyberware"): string[] {
  const value = item.system?.[key];
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

export function PetsPanel({
  character,
  byId,
  onSetDamage,
  onHeal,
  onAttack,
  onSkill,
  onDeathSave,
}: Props) {
  const [dv, setDv] = useState("");

  const pets = resolveInventory(character.inventory ?? [], byId)
    .map((row) => row.item)
    .filter((item) => item.type === "cyberpet");

  const parsedDv = dv.trim() === "" ? null : Math.floor(Number(dv));
  const dvValue = parsedDv !== null && Number.isFinite(parsedDv) ? Math.max(0, parsedDv) : null;

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Cyberpets</h2>
        <span className="muted small">
          {pets.length} pet{pets.length === 1 ? "" : "s"}
        </span>
      </div>

      <p className="muted small">
        Stats and Combat Numbers are printed in <em>Your New Best Friend</em>. Attacks and skills
        roll 1d10 plus the listed number; this sheet does not invent commands.
      </p>

      <div className="panel-toolbar">
        <label className="inline-field">
          Attack DV
          <input
            type="number"
            min={0}
            placeholder="manual"
            value={dv}
            onChange={(e) => setDv(e.target.value)}
            aria-label="Pet attack DV"
          />
        </label>
      </div>

      {pets.length === 0 ? (
        <p className="muted">No cyberpets. Add them from Gear → Cyberpets.</p>
      ) : (
        <ul className="pet-list">
          {pets.map((item) => {
            const damage = character.petDamage?.[item.id] ?? 0;
            const hp = petHp(item);
            const current = petCurrentHp(item, damage);
            const state = petWoundState(item, damage);
            const abilities = traitList(item, "abilities");
            const cyberware = traitList(item, "cyberware");

            return (
              <li className="pet" key={item.id}>
                <div className="pet-head">
                  <span className="pet-name">{item.name}</span>
                  <span className="muted small">{petLevel(item)}</span>
                  <SourceBadge item={item} />
                </div>

                <div className="pet-stats">
                  <span>
                    HP {current} / {hp}
                  </span>
                  <span>SW {petSeriouslyWounded(item)}</span>
                  <span>Death Save {petDeathSave(item)}</span>
                  <span>Armor H {petArmor(item, "head")} / B {petArmor(item, "body")}</span>
                  <span>Slots {Number(item.system?.cyberwareSlots ?? 0) || 0}</span>
                  <span className={`wound-state ${state}`}>{woundLabel(state)}</span>
                </div>

                <div className="pet-damage">
                  <label className="inline-field">
                    Damage
                    <input
                      type="number"
                      min={0}
                      max={hp}
                      value={Math.max(0, Math.min(hp, damage))}
                      onChange={(e) => onSetDamage(item, Number(e.target.value))}
                      aria-label={`${item.name} damage taken`}
                    />
                  </label>
                  <button type="button" className="ghost" onClick={() => onHeal(item)}>
                    Heal all
                  </button>
                  <button type="button" className="ghost" onClick={() => onDeathSave(item)}>
                    Death Save
                  </button>
                </div>

                <div className="pet-attrs">
                  {petAttributes(item).map((attr) => (
                    <span key={attr.key}>
                      <b>{attr.key}</b> {attr.value}
                    </span>
                  ))}
                </div>

                <div className="pet-attacks">
                  {petAttacks(item).map((attack) => (
                    <button
                      type="button"
                      key={attack.name}
                      onClick={() => onAttack(item, attack, dvValue)}
                    >
                      {attack.name} · CN {attack.combatNumber}
                      {attack.rof ? ` · ROF ${attack.rof}` : ""}
                      {attack.damage ? ` · ${attack.damage}` : ""}
                    </button>
                  ))}
                </div>

                <div className="pet-skills">
                  {petSkills(item).map((skill) => (
                    <button
                      type="button"
                      className="ghost pet-skill"
                      key={skill.name}
                      onClick={() => onSkill(item, skill)}
                    >
                      {skill.name} {skill.total}
                    </button>
                  ))}
                </div>

                {abilities.length > 0 || cyberware.length > 0 ? (
                  <details className="pet-traits">
                    <summary>Traits</summary>
                    {abilities.length > 0 ? (
                      <ul>
                        {abilities.map((entry) => (
                          <li key={entry}>{entry}</li>
                        ))}
                      </ul>
                    ) : null}
                    {cyberware.length > 0 ? (
                      <p className="muted small">Cyberware: {cyberware.join("; ")}</p>
                    ) : null}
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
