import { Fragment, useEffect, useState } from "react";
import type {
  CatalogItem,
  Character,
  DerivedStats,
  PendingDamage,
} from "../types";
import {
  ammoAblation,
  ammoFitsWeapon,
  ammoIsArmorPiercing,
  armorLocationSP,
  armorSummary,
  attackBonus,
  formatMod,
  resolveEquipped,
  resolveInventory,
  resolveItems,
  selectedAmmo,
  shieldHitPoints,
  weaponDamageFormula,
  weaponLoaded,
  weaponMagazine,
  weaponRangeDV,
  weaponRof,
} from "../lib/rules";
import { effectiveItem, installedIds } from "../lib/upgrades";
import { InstalledItems } from "./InstalledItems";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  byId: Map<string, CatalogItem>;
  skills: CatalogItem[];
  derived: DerivedStats;
  pending: PendingDamage | null;
  tables: CatalogItem[];
  onRoll: (label: string, modifier: number) => void;
  onDamage: (
    label: string,
    formula: string,
    meta?: { isMelee?: boolean; armorPiercing?: boolean; ablationValue?: number },
  ) => void;
  onFire: (item: CatalogItem, modifier: number, shots: number, dv?: number) => void;
  onAutofire: (item: CatalogItem, modifier: number, dv: number) => void;
  onSuppress: (item: CatalogItem, modifier: number, dv?: number) => void;
  onReload: (item: CatalogItem) => void;
  onSetAmmo: (weaponId: string, ammoId: string | null) => void;
  onSetLoaded: (item: CatalogItem, loaded: number) => void;
  onApplyDamage: (
    location: "head" | "body",
    isMelee: boolean,
    armorPiercing: boolean,
    ablationValue: number,
  ) => void;
  onCancelDamage: () => void;
  onRepairArmor: (id?: string) => void;
  onInstall: (hostId: string, upgradeId: string) => void;
  onUninstall: (hostId: string, upgradeId: string) => void;
}

export function CombatPanel({
  character,
  byId,
  skills,
  derived,
  pending,
  tables,
  onRoll,
  onDamage,
  onFire,
  onAutofire,
  onSuppress,
  onReload,
  onSetAmmo,
  onSetLoaded,
  onApplyDamage,
  onCancelDamage,
  onRepairArmor,
  onInstall,
  onUninstall,
}: Props) {
  const weapons = resolveEquipped(character.weapons, byId);
  const armor = resolveItems(character.armor, byId);
  const ablation = character.armorAblation ?? {};
  const shieldDamage = character.shieldDamage ?? {};
  const sp = armorSummary(armor, ablation);
  const ownedAmmo = resolveInventory(character.inventory ?? [], byId)
    .filter(({ entry, item }) => entry.equipped !== false && item.type === "ammo")
    .map(({ item }) => item);

  const [range, setRange] = useState(6);
  const [manualDV, setManualDV] = useState(15);
  const [location, setLocation] = useState<"head" | "body">("body");
  const [melee, setMelee] = useState(false);
  const [armorPiercing, setArmorPiercing] = useState(false);
  const [ablationValue, setAblationValue] = useState(1);

  useEffect(() => {
    if (!pending) return;
    setMelee(pending.isMelee);
    setArmorPiercing(pending.armorPiercing);
    setAblationValue(pending.ablationValue);
  }, [pending]);

  return (
    <>
      {pending && (
        <section className="panel pending-damage">
          <div className="panel-head">
            <h2>Apply Damage</h2>
            <span className="pending-total">{pending.total}</span>
          </div>
          <p className="muted small">
            {pending.label} · {pending.formula} = <strong>{pending.total}</strong>
          </p>

          <div className="toolbar damage-options">
            <label className="inline-field">
              Location
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value as "head" | "body")}
              >
                <option value="body">Body</option>
                <option value="head">Head</option>
              </select>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={melee}
                onChange={(e) => setMelee(e.target.checked)}
              />
              Melee (half SP)
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={armorPiercing}
                onChange={(e) => setArmorPiercing(e.target.checked)}
              />
              Armor-piercing (half SP)
            </label>
            <label className="inline-field">
              Ablation
              <input
                type="number"
                min={1}
                max={5}
                value={ablationValue}
                onChange={(e) =>
                  setAblationValue(Math.max(1, Math.min(5, Number(e.target.value) || 1)))
                }
              />
            </label>
          </div>

          <div className="row-buttons">
            <button
              type="button"
              onClick={() => onApplyDamage(location, melee, armorPiercing, ablationValue)}
            >
              Apply {pending.total} damage
            </button>
            <button type="button" className="ghost" onClick={onCancelDamage}>
              Cancel
            </button>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Weapons</h2>
          <span className="muted">
            SP {sp.head} head / {sp.body} body
          </span>
        </div>

        <div className="combat-toolbar">
          <label className="inline-field">
            Range (m/yds)
            <input
              type="number"
              min={0}
              max={800}
              value={range}
              onChange={(e) =>
                setRange(Math.max(0, Math.min(800, Number(e.target.value) || 0)))
              }
            />
          </label>
          <label className="inline-field">
            Manual DV
            <input
              type="number"
              min={1}
              max={40}
              value={manualDV}
              onChange={(e) =>
                setManualDV(Math.max(1, Math.min(40, Number(e.target.value) || 1)))
              }
            />
          </label>
          <span className="muted small">
            Range DV comes from the weapon's DV table; manual DV is the fallback.
          </span>
        </div>

        {weapons.length === 0 && (
          <p className="muted">Add weapons from the Gear tab.</p>
        )}

        <div className="combat-list">
          {weapons.map(({ entry, item }) => {
            const effective = effectiveItem(
              item,
              installedIds(character, item.id),
              byId,
            );
            const attack = attackBonus(character, effective, skills, derived);
            const ammo = selectedAmmo(character, effective, byId);
            const ammoBoxes = ammo
              ? (character.inventory ?? [])
                  .filter((entry) => entry.catalogId === ammo.id)
                  .reduce((sum, entry) => sum + entry.qty, 0)
              : 0;
            const ammoLoose = ammo ? character.ammoRounds?.[ammo.id] ?? 0 : 0;
            const compatibleAmmo = ownedAmmo.filter((candidate) =>
              ammoFitsWeapon(effective, candidate),
            );
            if (ammo && !compatibleAmmo.some((candidate) => candidate.id === ammo.id)) {
              compatibleAmmo.unshift(ammo);
            }
            const damage = weaponDamageFormula(effective, ammo);
            const mag = weaponMagazine(effective);
            const loaded = weaponLoaded(character, effective);
            const rof = weaponRof(effective);
            const autoFire = Number(effective.system?.fireModes?.autoFire ?? 0) || 0;
            const suppressive = effective.system?.fireModes?.suppressiveFire === true;
            const isMelee = effective.system?.isRanged !== true;
            const normalDV = isMelee ? null : weaponRangeDV(effective, range, tables);
            const autoDV = isMelee ? null : weaponRangeDV(effective, range, tables, true);
            const attackDV = isMelee ? undefined : normalDV?.dv ?? manualDV;
            const autofireDV = autoDV?.dv ?? normalDV?.dv ?? manualDV;
            const dvLabel = isMelee
              ? ""
              : normalDV
                ? ` · DV ${normalDV.dv} @ ${normalDV.min}-${normalDV.max}m`
                : ` · DV ${manualDV} (manual)`;
            const damageMeta = {
              isMelee,
              armorPiercing: ammoIsArmorPiercing(ammo),
              ablationValue: ammoAblation(ammo),
            };

            return (
              <div className="combat-row" key={item.id}>
                <div className="combat-main">
                  <div className="catalog-name">
                    {item.name}
                    {entry.qty > 1 && <span className="qty">×{entry.qty}</span>}
                    <SourceBadge item={item} />
                  </div>
                  <div className="muted small">
                    {damage} damage · ROF {rof}
                    {dvLabel} · {attack.skillName || "no skill"}:
                    {" "}
                    {attack.found
                      ? `${formatMod(attack.stat)} stat ${formatMod(attack.skill)} skill${
                          attack.weaponMod ? ` ${formatMod(attack.weaponMod)} weapon` : ""
                        } = ${formatMod(attack.total)}`
                      : "skill not found"}
                  </div>

                  {mag > 0 && (
                    <div className="weapon-controls">
                      <span className="mag-readout">
                        {loaded}/{mag}
                      </span>
                      <input
                        className="tiny-input"
                        type="number"
                        min={0}
                        max={mag}
                        value={loaded}
                        aria-label={`Rounds loaded in ${item.name}`}
                        onChange={(e) => onSetLoaded(effective, Number(e.target.value))}
                      />
                      <button type="button" className="ghost" onClick={() => onReload(effective)}>
                        Reload
                      </button>
                    </div>
                  )}

                  <div className="weapon-controls">
                    <select
                      className="ammo-select"
                      value={ammo ? character.weaponAmmo?.[item.id] ?? "" : ""}
                      aria-label={`Ammo for ${item.name}`}
                      onChange={(e) => onSetAmmo(item.id, e.target.value || null)}
                    >
                      <option value="">Basic ammo (unlimited)</option>
                      {compatibleAmmo.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    {ammo && (
                      <span className="ammo-stock">
                        {ammoBoxes} box{ammoBoxes === 1 ? "" : "es"} · {ammoLoose} loose
                      </span>
                    )}
                  </div>

                  <InstalledItems
                    character={character}
                    host={item}
                    byId={byId}
                    onInstall={onInstall}
                    onUninstall={onUninstall}
                  />
                </div>

                <div className="row-buttons weapon-actions">
                  <button
                    type="button"
                    disabled={!attack.found}
                    onClick={() => onFire(effective, attack.total, 1, attackDV)}
                  >
                    Attack
                  </button>
                  {rof > 1 && (
                    <button
                      type="button"
                      disabled={!attack.found}
                      onClick={() => onFire(effective, attack.total, rof, attackDV)}
                    >
                      Fire ROF {rof}
                    </button>
                  )}
                  {autoFire > 0 && (
                    <button
                      type="button"
                      disabled={!attack.found}
                      onClick={() => onAutofire(effective, attack.total, autofireDV)}
                      title={`Autofire DV ${autofireDV}`}
                    >
                      Autofire
                    </button>
                  )}
                  {suppressive && (
                    <button
                      type="button"
                      disabled={!attack.found}
                      onClick={() => onSuppress(effective, attack.total, autofireDV)}
                    >
                      Suppress
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDamage(`${item.name} damage`, damage, damageMeta)}
                  >
                    Damage
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => onRoll(`${item.name} attack`, attack.total)}
                  >
                    Skill check
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Armor</h2>
          <span className="muted">
            SP {sp.head} head / {sp.body} body
          </span>
        </div>
        {armor.length === 0 && <p className="muted">No armor equipped.</p>}

        <ul className="equip-list">
          {armor.map((item) => {
            const effective = effectiveItem(
              item,
              installedIds(character, item.id),
              byId,
            );
            const shield = shieldHitPoints(effective, shieldDamage);
            const isShield = effective.system?.isShield === true;
            const head = armorLocationSP(effective, "head", ablation);
            const body = armorLocationSP(effective, "body", ablation);
            const ablationCount = Math.max(
              Number(ablation[item.id] ?? 0) || 0,
              Number(shieldDamage[item.id] ?? 0) || 0,
            );

            return (
              <Fragment key={item.id}>
                <li>
                  <span>
                    {item.name}
                    <SourceBadge item={item} />
                  </span>
                  <span className="muted small">
                    {isShield
                      ? `Shield HP ${shield.current}/${shield.max} · SP ${Math.max(head, body)}`
                      : `SP ${head} head / ${body} body`}
                    {ablationCount > 0 && !isShield ? ` · ablated ${ablationCount}` : ""}
                  </span>
                  <button
                    type="button"
                    className="ghost"
                    aria-label={`Repair ${item.name}`}
                    onClick={() => onRepairArmor(item.id)}
                  >
                    repair
                  </button>
                </li>
                <li className="installed-row">
                  <InstalledItems
                    character={character}
                    host={item}
                    byId={byId}
                    onInstall={onInstall}
                    onUninstall={onUninstall}
                  />
                </li>
              </Fragment>
            );
          })}
        </ul>

        {armor.length > 0 && (
          <div className="row-buttons">
            <button type="button" className="ghost" onClick={() => onRepairArmor()}>
              Repair all armor
            </button>
          </div>
        )}
      </section>
    </>
  );
}
