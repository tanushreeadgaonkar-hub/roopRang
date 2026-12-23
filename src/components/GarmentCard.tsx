import { useState } from 'react';
import { Pencil, Shirt } from 'lucide-react';
import { GARMENT_CATEGORIES, type Garment } from '../types';

interface GarmentCardProps {
  garment: Garment;
  onSelect: (garment: Garment) => void;
}

export function GarmentCard({ garment, onSelect }: GarmentCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const categoryLabel =
    GARMENT_CATEGORIES.find((c) => c.id === garment.category)?.label ?? garment.category;
  const primarySeason = garment.seasons[0] ?? 'All Seasons';

  return (
    <button
      type="button"
      onClick={() => onSelect(garment)}
      className="group text-left w-full flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e44d2e] rounded-2xl cursor-pointer"
    >
      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#f4f3ef] transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
        {!imgFailed && garment.imageUrl ? (
          <img
            src={garment.imageUrl}
            alt={garment.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain p-3 transition-transform duration-200 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#5c5955] gap-2">
            <Shirt className="w-8 h-8 opacity-60" />
            <span className="text-xs font-medium text-center line-clamp-2">
              {garment.title}
            </span>
          </div>
        )}
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 text-[#161514] flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity shadow-sm"
        >
          <Pencil className="w-3.5 h-3.5" />
        </span>
      </div>

      <div className="pt-2.5 px-0.5 space-y-0.5">
        <h3 className="text-sm font-semibold text-[#161514] truncate">{garment.title}</h3>
        <p className="text-xs text-[#5c5955] truncate">
          <span>{categoryLabel}</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{garment.color}</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{primarySeason}</span>
        </p>
      </div>
    </button>
  );
}
