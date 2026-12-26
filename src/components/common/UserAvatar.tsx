import { useEffect, useState } from 'react';
import { fetchUserAvatar } from '../../firebase/profileService.ts';

interface UserAvatarProps {
  name: string;
  userId?: string;
  photoURL?: string;
  hasCustomAvatar?: boolean;
  avatarUpdatedAt?: number;
  isOnline?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
} as const;

const DOT_SIZES = {
  xs: 'w-2 h-2 border',
  sm: 'w-2.5 h-2.5 border-[1.5px]',
  md: 'w-3 h-3 border-2',
  lg: 'w-3.5 h-3.5 border-2',
  xl: 'w-4 h-4 border-2',
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({
  name,
  userId,
  photoURL,
  hasCustomAvatar,
  avatarUpdatedAt,
  isOnline,
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const [customDataUrl, setCustomDataUrl] = useState<string | null>(null);
  const [failedExternal, setFailedExternal] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!hasCustomAvatar || !userId) {
      setCustomDataUrl(null);
      return;
    }

    void fetchUserAvatar(userId, avatarUpdatedAt).then((url) => {
      if (active) setCustomDataUrl(url);
    });

    return () => {
      active = false;
    };
  }, [avatarUpdatedAt, hasCustomAvatar, userId]);

  const externalPhoto =
    photoURL && photoURL.startsWith('https://') && failedExternal !== photoURL
      ? photoURL
      : null;
  const resolvedSrc = customDataUrl || externalPhoto;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => {
            if (resolvedSrc === customDataUrl) {
              setCustomDataUrl(null);
            } else {
              setFailedExternal(photoURL || '');
            }
          }}
          className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-slate-200 dark:border-navy-700`}
        />
      ) : (
        <div
          aria-label={name}
          className={`${SIZE_CLASSES[size]} rounded-full bg-blue-600/12 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 font-display font-semibold flex items-center justify-center select-none`}
        >
          {getInitials(name)}
        </div>
      )}

      {isOnline && (
        <span
          aria-label="Online"
          className={`${DOT_SIZES[size]} absolute bottom-0 right-0 rounded-full bg-emerald-500 border-white dark:border-navy-900`}
        />
      )}
    </div>
  );
}
