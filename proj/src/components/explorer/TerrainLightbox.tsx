import { X } from 'lucide-react';
import { useEffect } from 'react';
import type { SiteImageAsset } from '../../types/space';
import { ResponsiveImage } from '../ResponsiveImage';

interface TerrainLightboxProps {
  image: SiteImageAsset;
  onClose: () => void;
}

export function TerrainLightbox({ image, onClose }: TerrainLightboxProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista ampliada de ${image.title}`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#05070C]/95 p-4 sm:p-8"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">{image.title}</h3>
          <p className="text-xs text-slate-400">{image.caption}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista ampliada"
          className="rounded border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center overflow-hidden py-4">
        <ResponsiveImage
          src={image.url}
          alt={image.title}
          priority
          className="max-h-full max-w-full rounded border border-slate-800 object-contain"
        />
      </div>
      <p className="text-center text-xs text-slate-400">
        Crédito: {image.credit} · Licencia: {image.license}
      </p>
    </div>
  );
}
