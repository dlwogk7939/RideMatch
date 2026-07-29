"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, MapPin } from "lucide-react";
import type { MapPoint } from "@/components/quick-rider-dashboard";

type Suggestion = MapPoint & { label: string };

type AddressAutocompleteProps = {
  id: string;
  value: string;
  placeholder: string;
  required?: boolean;
  onChange: (value: string) => void;
  onSelect: (suggestion: Suggestion) => void;
  onFocus?: () => void;
};

export function AddressAutocomplete({
  id,
  value,
  placeholder,
  required,
  onChange,
  onSelect,
  onFocus,
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const selectedValue = useRef("");

  useEffect(() => {
    const query = value.trim();
    if (query.length < 3 || query === selectedValue.current) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/address-search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = (await response.json()) as { suggestions?: Suggestion[] };
        setSuggestions(data.suggestions ?? []);
        setOpen(true);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 600);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  return (
    <div className="autocomplete">
      <div className="quick-input">
        <MapPin size={18} aria-hidden="true" />
        <input
          id={id}
          value={value}
          onChange={(event) => {
            selectedValue.current = "";
            onChange(event.target.value);
          }}
          onFocus={() => {
            onFocus?.();
            if (suggestions.length) setOpen(true);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          autoComplete="off"
          required={required}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={`${id}-suggestions`}
        />
        {loading && <LoaderCircle className="autocomplete-spinner" size={17} aria-label="Searching" />}
      </div>

      {open && suggestions.length > 0 && (
        <ul id={`${id}-suggestions`} className="autocomplete-results" role="listbox">
          {suggestions.map((suggestion) => (
            <li key={`${suggestion.latitude}-${suggestion.longitude}-${suggestion.label}`}>
              <button
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  selectedValue.current = suggestion.label;
                  onChange(suggestion.label);
                  onSelect(suggestion);
                  setSuggestions([]);
                  setOpen(false);
                }}
              >
                <MapPin size={15} />
                <span>{suggestion.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
