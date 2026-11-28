import React from 'react';

export type AngkorPanelVariant = 'glass' | 'solid' | 'pill';

interface AngkorPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AngkorPanelVariant;
  goldAccentTop?: boolean;
  children: React.ReactNode;
}

/**
 * Update 3.8 — Reusable AAA "Angkor Glass & Gold" surface container.
 * Warm dark frosted lacquer (#16110e/82) + crisp 1px antique gold border (#d4af37/45)
 * with subtle inner highlight bevels and optional gilded top hairline.
 */
export const AngkorPanel: React.FC<AngkorPanelProps> = ({
  variant = 'glass',
  goldAccentTop = false,
  className = '',
  children,
  ...rest
}) => {
  const baseClass =
    variant === 'solid'
      ? 'angkor-glass-solid rounded-2xl'
      : variant === 'pill'
        ? 'angkor-glass rounded-full'
        : 'angkor-glass rounded-2xl';

  return (
    <div className={`${baseClass} overflow-hidden ${className}`} {...rest}>
      {goldAccentTop && (
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#d4af37] to-transparent opacity-90" />
      )}
      {children}
    </div>
  );
};
