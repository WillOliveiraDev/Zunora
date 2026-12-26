interface ZunoraLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'splash';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ZunoraLogoProps['size']>, string> = {
  xs: 'w-[104px]',
  sm: 'w-[138px]',
  md: 'w-[172px]',
  lg: 'w-[216px]',
  splash: 'w-[264px] sm:w-[328px]',
};

/**
 * Renders the transparent Zunora logo artwork directly without any background box.
 * Uses the original dark-navy artwork on Light Mode and the high-contrast light-ink
 * transparent variant on Dark Mode so every element stays crisp in both themes.
 */
export function ZunoraLogo({ size = 'sm', className = '' }: ZunoraLogoProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/assets/zunora-logo-light.png?v=2"
        alt="Zunora"
        draggable={false}
        width={1576}
        height={838}
        className="block dark:hidden w-full h-auto object-contain"
      />
      <img
        src="/assets/zunora-logo-dark.png?v=2"
        alt="Zunora"
        draggable={false}
        width={1576}
        height={838}
        className="hidden dark:block w-full h-auto object-contain"
      />
    </span>
  );
}
