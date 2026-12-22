import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactEventHandler } from 'react';

interface SmoothImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Mark above-the-fold hero images eager with high fetchPriority; everything else lazy-loads cleanly */
  priority?: boolean;
  /** Disable shimmer placeholder (useful for secondary hover-swap layers stacked on top of a primary image) */
  noSkeleton?: boolean;
  /** Additional classes applied to the positioning wrapper */
  wrapperClassName?: string;
}

export function SmoothImage({
  src,
  alt,
  className = '',
  wrapperClassName = 'relative w-full h-full overflow-hidden',
  priority = false,
  noSkeleton = false,
  referrerPolicy = 'no-referrer',
  onLoad,
  onError,
  ...rest
}: SmoothImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) {
      setReady(false);
      return;
    }

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        let cancelled = false;
        img
          .decode()
          .catch(() => {})
          .finally(() => {
            if (!cancelled) setReady(true);
          });
        return () => {
          cancelled = true;
        };
      }
      setReady(true);
      return;
    }

    setReady(false);
  }, [src]);

  const handleLoad: ReactEventHandler<HTMLImageElement> = (e) => {
    const img = e.currentTarget;
    const finish = () => setReady(true);
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {}).finally(finish);
    } else {
      finish();
    }
    onLoad?.(e);
  };

  const handleError: ReactEventHandler<HTMLImageElement> = (e) => {
    setReady(true);
    onError?.(e);
  };

  return (
    <span className={`block ${wrapperClassName}`}>
      {!noSkeleton && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 animate-image-shimmer transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            ready ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        referrerPolicy={referrerPolicy}
        onLoad={handleLoad}
        onError={handleError}
        className={`${className} transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] ${
          ready ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.015]'
        }`}
        {...rest}
      />
    </span>
  );
}
