import solo from "../assets/cp2077/roles/solo.png";
import rockerboy from "../assets/cp2077/roles/rockerboy.png";
import netrunner from "../assets/cp2077/roles/netrunner.png";
import tech from "../assets/cp2077/roles/tech.png";
import medtech from "../assets/cp2077/roles/medtech.png";
import media from "../assets/cp2077/roles/media.png";
import lawman from "../assets/cp2077/roles/lawman.png";
import exec from "../assets/cp2077/roles/exec.png";
import fixer from "../assets/cp2077/roles/fixer.png";
import nomad from "../assets/cp2077/roles/nomad.png";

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
