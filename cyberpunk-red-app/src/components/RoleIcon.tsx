import { RoleEmblem } from "./RoleEmblem";

interface Props {
  role: string | null | undefined;
  size?: number;
  className?: string;
}

export function RoleIcon({ role, size = 28, className = "" }: Props) {
  return <RoleEmblem role={role} size={size} className={className} />;
}
