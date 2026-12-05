import { ImageOff } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

interface ResponsiveImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  priority?: boolean;
  preferSmall?: boolean;
  sizes?: string;
  draggable?: boolean;
  fallbackLabel?: string;
}

export function deriveWebpSources(src: string): {
  webpFull: string | null;
  webpSmall: string | null;
} {
  if (!src.startsWith('/assets/') || !/\.(jpg|jpeg)$/i.test(src)) {
    return { webpFull: null, webpSmall: null };
  }
  const base = src.replace(/\.(jpg|jpeg)$/i, '');
  return {
    webpFull: `${base}.webp`,
    webpSmall: `${base}-sm.webp`,
  };
}

export function ResponsiveImage({
  src,
  alt,
  className = '',
  style,
  priority = false,
  preferSmall = false,
  sizes = '(max-width: 640px) 640px, 100vw',
  draggable,
  fallbackLabel,
}: ResponsiveImageProps) {
  const [failed, setFailed] = useState(false);
  const { webpFull, webpSmall } = deriveWebpSources(src);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1.5 bg-[#090D16] text-slate-400 border border-slate-800/80 p-3 text-center ${className}`}
        style={style}
      >
        <ImageOff className="h-5 w-5 text-[#38BDF8]/70" />
        <span className="text-[11px] leading-tight line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <picture className="contents">
      {webpFull && webpSmall && (
        <source
          type="image/webp"
          srcSet={preferSmall ? `${webpSmall} 640w` : `${webpSmall} 640w, ${webpFull} 1600w`}
          sizes={preferSmall ? '320px' : sizes}
        />
      )}
      <img
        src={src}
        alt={alt}
        className={className}
        style={style}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        draggable={draggable}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </picture>
  );
}
