import solo from "../assets/ui/roles/solo.svg";
import rockerboy from "../assets/ui/roles/rockerboy.svg";
import netrunner from "../assets/ui/roles/netrunner.svg";
import tech from "../assets/ui/roles/tech.svg";
import medtech from "../assets/ui/roles/medtech.svg";
import media from "../assets/ui/roles/media.svg";
import lawman from "../assets/ui/roles/lawman.svg";
import exec from "../assets/ui/roles/exec.svg";
import fixer from "../assets/ui/roles/fixer.svg";
import nomad from "../assets/ui/roles/nomad.svg";

export const ROLE_ICONS: Record<string, string> = {
  Solo: solo,
  Rockerboy: rockerboy,
  Netrunner: netrunner,
  Tech: tech,
  Medtech: medtech,
  Media: media,
  Lawman: lawman,
  Exec: exec,
  Fixer: fixer,
  Nomad: nomad,
};

export function roleIconFor(name: string | null | undefined): string {
  if (!name) return solo;
  return ROLE_ICONS[name] ?? solo;
}
