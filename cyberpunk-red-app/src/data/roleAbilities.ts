export interface RoleRankBand {
  min: number;
  max: number;
  label: string;
}

export interface RoleAbilityOverride {
  name: string;
  stat: string;
  skill: string;
  hasRoll: boolean;
  rollMode: "none" | "rank" | "threshold" | "passive";
  summary: string;
  resource?: string;
  ranks: RoleRankBand[];
}

/**
 * Curated, policy-safe summaries for the six roles whose Foundry data has no
 * structured abilities. Mechanical summaries only; no reproduced book prose.
 */
export const ROLE_ABILITY_OVERRIDES: Record<string, RoleAbilityOverride[]> = {
  Exec: [
    {
      name: "Teamwork",
      stat: "--",
      skill: "--",
      hasRoll: false,
      rollMode: "none",
      summary: "Rank gates corporate perks and Team Members; no roll.",
      resource:
        "Team Members: 1 at ranks 3-4, 2 at 5-8, 3 at 9-10. Loyalty starts at 1d6+1.",
      ranks: [
        { min: 1, max: 1, label: "Corporate ID and signing bonus." },
        { min: 2, max: 2, label: "Free corporate conapt." },
        { min: 3, max: 4, label: "One Team Member." },
        { min: 5, max: 5, label: "Second Team Member." },
        { min: 6, max: 6, label: "Trauma Team Silver coverage." },
        { min: 7, max: 7, label: "Executive Zone house." },
        { min: 8, max: 8, label: "Trauma Team Executive coverage." },
        { min: 9, max: 9, label: "Third Team Member." },
        { min: 10, max: 10, label: "Luxury corporate housing." },
      ],
    },
  ],
  Lawman: [
    {
      name: "Backup",
      stat: "--",
      skill: "--",
      hasRoll: true,
      rollMode: "threshold",
      summary: "Call backup with a d10 under Backup Rank; rank sets the squad tier.",
      resource:
        "Tiers: 1-2 corporate security, 3-4 beat cops, 5-7 deputies, 8 marshal, 9 C-SWAT, 10 national.",
      ranks: [
        { min: 1, max: 2, label: "4 corporate security on foot." },
        { min: 3, max: 4, label: "4 beat cops in 2 groundcars." },
        { min: 5, max: 7, label: "2 sheriff's deputies in a fast groundcar." },
        { min: 8, max: 8, label: "1 Recovery Zone Marshal on a superbike." },
        { min: 9, max: 9, label: "2 C-SWAT in an AV-4." },
        { min: 10, max: 10, label: "2 national/Interpol agents in an AV-4." },
      ],
    },
  ],
  Media: [
    {
      name: "Credibility",
      stat: "--",
      skill: "--",
      hasRoll: true,
      rollMode: "rank",
      summary: "Rank + 1d10 for rumors; rank sets audience and believability.",
      resource:
        "Believability 2/10 at ranks 1-2 up to 7/10 at rank 10; audience grows from neighborhood to worldwide.",
      ranks: [
        { min: 1, max: 2, label: "Neighborhood audience; 2/10 believability; small change." },
        { min: 3, max: 4, label: "Local screamsheet; 3/10; local arrests or removals." },
        { min: 5, max: 6, label: "Citywide audience; 4/10; city laws and higher targets." },
        { min: 7, max: 8, label: "Statewide minor celebrity; 5/10; multi-city change." },
        { min: 9, max: 9, label: "National audience; 6/10; national change." },
        { min: 10, max: 10, label: "Worldwide; 7/10; global upheaval." },
      ],
    },
  ],
  Netrunner: [
    {
      name: "Interface",
      stat: "--",
      skill: "Interface",
      hasRoll: true,
      rollMode: "rank",
      summary: "Interface Rank + 1d10 vs DV; rank sets NET Actions per Turn.",
      resource: "Deck and programs gate available tools; all Interface Abilities unlock at rank 1.",
      ranks: [
        { min: 1, max: 3, label: "2 NET Actions per Turn." },
        { min: 4, max: 6, label: "3 NET Actions per Turn." },
        { min: 7, max: 9, label: "4 NET Actions per Turn." },
        { min: 10, max: 10, label: "5 NET Actions per Turn." },
      ],
    },
  ],
  Nomad: [
    {
      name: "Moto",
      stat: "REF/TECH",
      skill: "Drive / Pilot / Vehicle Tech",
      hasRoll: false,
      rollMode: "passive",
      summary: "Add Moto Rank to vehicle checks; each rank adds a vehicle or upgrade.",
      resource:
        "Motorpool: compact car/gyro/jetski/bike at low ranks, up to AVs and yachts at high ranks.",
      ranks: [
        { min: 1, max: 4, label: "Compact Groundcar, Gyrocopter, Jetski, or Roadbike." },
        { min: 5, max: 6, label: "Helicopter, High Performance Groundcar, or Speedboat." },
        { min: 7, max: 8, label: "AV-4, Cabin Cruiser, or Superbike." },
        { min: 9, max: 10, label: "Aerozep, AV-9, Super Groundcar, or Yacht; rank 10 may field all." },
      ],
    },
  ],
  Rockerboy: [
    {
      name: "Charismatic Impact",
      stat: "--",
      skill: "--",
      hasRoll: true,
      rollMode: "rank",
      summary: "Rank + 1d10 vs DV 8/10/12; rank gates fan favors and venue size.",
      resource:
        "Fans only; failure blocks the same favor from those fans for one week.",
      ranks: [
        { min: 1, max: 2, label: "Small clubs; single small favor." },
        { min: 3, max: 4, label: "Well-known clubs; single major favor." },
        { min: 5, max: 6, label: "Large clubs; single minor crime." },
        { min: 7, max: 8, label: "Small concert halls; single risk of life." },
        { min: 9, max: 9, label: "Large halls; single major crime." },
        { min: 10, max: 10, label: "Stadiums; single self-sacrifice; worldwide fans." },
      ],
    },
  ],
};

export function roleAbilityOverrides(roleName: string | undefined): RoleAbilityOverride[] {
  return roleName ? ROLE_ABILITY_OVERRIDES[roleName] ?? [] : [];
}
