export const CODEDSTRONG_LOGO_SRC = '/assets/branding/codedstrong-logo.png';

interface CodedStrongLogoProps {
  size?: number;
  className?: string;
}

export function CodedStrongLogo({ size = 32, className = '' }: CodedStrongLogoProps) {
  return (
    <img
      src={CODEDSTRONG_LOGO_SRC}
      alt="Logo oficial CODEDSTRONG · NASA Space Apps Challenge 2026 Argentina"
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`aspect-square shrink-0 object-contain select-none ${className}`}
    />
  );
}
