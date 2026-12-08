import React from 'react';
import { X, MapPin, Check, Truck } from 'lucide-react';
import { DeliveryZone, getActiveDeliveryZones } from '../services/deliveryZonesService';

interface DeliveryAreaSheetProps {
  isOpen: boolean;
  onClose: () => void;
  deliveryZones: DeliveryZone[];
  selectedAreaName: string;
  onSelectArea: (zone: DeliveryZone) => void;
}

export const DeliveryAreaSheet: React.FC<DeliveryAreaSheetProps> = ({
  isOpen,
  onClose,
  deliveryZones,
  selectedAreaName,
  onSelectArea,
}) => {
  if (!isOpen) return null;

  const activeZones = getActiveDeliveryZones(deliveryZones);
  const normalizedSelected = selectedAreaName.trim().toLowerCase();

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Select Delivery Area"
    >
      <div
        className="w-full max-w-md bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl border border-[#E5EFE8] overflow-hidden animate-in slide-in-from-bottom-4 duration-200 max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Handle (mobile) */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-stone-200" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-3.5 border-b border-stone-100 flex items-center justify-between gap-3 bg-gradient-to-b from-[#E8F8EE]/70 to-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#FFF3B0] text-[#8A5A00] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 stroke-[2.4]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-heading font-bold text-base text-[#111827] leading-tight">
                Select Delivery Area
              </h3>
              <p className="text-xs text-stone-500 mt-0.5 truncate">
                अपना एरिया चुनें — डिलीवरी चार्ज अपने आप अपडेट होगा
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close area selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Zone List */}
        <div className="p-3.5 overflow-y-auto space-y-2 flex-1">
          {activeZones.map((zone) => {
            const isSelected = zone.name.trim().toLowerCase() === normalizedSelected;
            const hasFreeThreshold =
              zone.freeDeliveryAbove !== null && Number(zone.freeDeliveryAbove) > 0;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  onSelectArea(zone);
                  onClose();
                }}
                className={`w-full text-left px-3.5 py-3 rounded-[16px] border transition-all flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] ${
                  isSelected
                    ? 'bg-[#ECF9F1] border-[#0E7A35] ring-1 ring-[#0E7A35]/20'
                    : 'bg-white hover:bg-[#F7FAF8] border-stone-200/80'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-bold text-sm text-[#111827] truncate">
                      {zone.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-stone-500 font-medium">
                    <Truck className="w-3 h-3 text-[#0E7A35] shrink-0" />
                    {hasFreeThreshold ? (
                      <span>
                        <strong className="text-[#0E7A35]">
                          FREE above ₹{zone.freeDeliveryAbove}
                        </strong>{' '}
                        · ₹{zone.baseCharge} below
                      </span>
                    ) : (
                      <span>Delivery fee: ₹{zone.baseCharge}</span>
                    )}
                  </div>
                </div>

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#0E7A35] text-white'
                      : 'border border-stone-300 bg-white'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
