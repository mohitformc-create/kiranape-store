import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { isMasterAdminPin } from '../config/adminConfig';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
  onSecretAdminTrigger?: () => void;
  onOpenVoiceModal?: () => void;
  onOpenParchiModal?: () => void;
  onOpenDigitalParchiModal?: () => void;
  className?: string;
}

const ROTATING_SEARCH_TERMS = ['Atta', 'Mustard Oil', 'Dal', 'Biscuits'];

export const SearchBar: React.FC<SearchBarProps> = ({
  searchQuery,
  onSearchChange,
  placeholder,
  onSecretAdminTrigger,
  className = '',
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [termIndex, setTermIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    if (placeholder || searchQuery) return;
    const interval = setInterval(() => {
      setIsFading(true);
      const swapTimer = setTimeout(() => {
        setTermIndex((prev) => (prev + 1) % ROTATING_SEARCH_TERMS.length);
        setIsFading(false);
      }, 180);
      return () => clearTimeout(swapTimer);
    }, 2600);

    return () => clearInterval(interval);
  }, [placeholder, searchQuery]);

  const currentTerm = ROTATING_SEARCH_TERMS[termIndex];

  return (
    <div className={`w-full relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isMasterAdminPin(searchQuery)) {
            onSearchChange('');
            searchInputRef.current?.blur();
            onSecretAdminTrigger?.();
            return;
          }
        }}
        className="relative flex items-center"
      >
        {/* Left Search Icon */}
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none z-10">
          <Search className="w-4 h-4 text-[#4B5563] stroke-[2.2]" />
        </div>

        {/* Animated Rotating Placeholder Overlay when input is empty */}
        {!searchQuery && !placeholder && (
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-10 right-10 flex items-center pointer-events-none overflow-hidden"
          >
            <span className="text-[13px] sm:text-sm text-[#6B7280] font-normal whitespace-nowrap truncate">
              Search for{' '}
              <span
                className={`inline-block font-semibold text-[#374151] transition-all duration-200 ${
                  isFading ? 'opacity-0 translate-y-1' : 'opacity-100 translate-y-0'
                }`}
              >
                &ldquo;{currentTerm}&rdquo;
              </span>
            </span>
          </div>
        )}

        {/* Clean White Rounded Search Input */}
        <input
          id="search-input"
          ref={searchInputRef}
          type="search"
          value={searchQuery}
          onChange={(e) => {
            const val = e.target.value;
            if (isMasterAdminPin(val)) {
              onSearchChange('');
              searchInputRef.current?.blur();
              onSecretAdminTrigger?.();
              return;
            }
            onSearchChange(val);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (isMasterAdminPin(searchQuery)) {
                e.preventDefault();
                onSearchChange('');
                searchInputRef.current?.blur();
                onSecretAdminTrigger?.();
                return;
              }
            }
          }}
          placeholder={placeholder || ''}
          aria-label={`Search for ${currentTerm}`}
          className="w-full h-11 pl-10 pr-10 bg-white text-[#111827] placeholder:text-[#6B7280] text-[13px] sm:text-sm rounded-2xl border border-[#DCEAE1] focus:border-[#0E7A35] focus:ring-2 focus:ring-[#0E7A35]/15 transition-all shadow-[0_2px_10px_rgba(16,68,36,0.06)] font-medium focus:outline-hidden"
        />

        {/* Clear Button */}
        {searchQuery ? (
          <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center z-10">
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              className="w-7 h-7 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-800 flex items-center justify-center cursor-pointer transition-colors"
              title="Clear search"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
};
