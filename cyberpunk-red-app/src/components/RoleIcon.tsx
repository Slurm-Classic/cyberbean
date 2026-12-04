import { roleIconFor } from "../data/roleIcons";

interface Props {
  role: string | null | undefined;
  size?: number;
  className?: string;
}

export function RoleIcon({ role, size = 28, className = "" }: Props) {
  const icon = roleIconFor(role);
  return (
    <span
      className={`role-icon ${className}`}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        maskImage: `url(${icon})`,
        WebkitMaskImage: `url(${icon})`,
      }}
    />
  );
}
