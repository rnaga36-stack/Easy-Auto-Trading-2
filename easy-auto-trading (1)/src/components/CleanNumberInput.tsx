import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface CleanNumberInputProps {
  id?: string;
  value: number;
  onValueChange: (next: number) => void;
  allowDecimal?: boolean;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Numeric text input backed by local string state so Backspace/Delete cleanly
 * clears every digit (including the last zero) without snapping back to "0".
 * Includes a one-tap clear button so mobile users can clear the entire field instantly.
 */
export function CleanNumberInput({
  id,
  value,
  onValueChange,
  allowDecimal = false,
  disabled = false,
  placeholder,
  ariaLabel,
  className = '',
}: CleanNumberInputProps) {
  const [rawText, setRawText] = useState<string>(() =>
    Number.isFinite(value) ? String(value) : ''
  );
  const lastEmittedRef = useRef<number>(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      setRawText(Number.isFinite(value) ? String(value) : '');
    }
  }, [value]);

  const handleChange = (input: string) => {
    const cleaned = allowDecimal
      ? input.replace(/[^0-9.]/g, '')
      : input.replace(/[^0-9]/g, '');

    let normalized = cleaned;
    if (allowDecimal) {
      const firstDot = cleaned.indexOf('.');
      if (firstDot !== -1) {
        normalized =
          cleaned.slice(0, firstDot + 1) +
          cleaned.slice(firstDot + 1).replace(/\./g, '');
      }
      if (/^0\d/.test(normalized)) {
        normalized = normalized.replace(/^0+(?=\d)/, '');
      }
    } else if (/^0\d/.test(normalized)) {
      normalized = normalized.replace(/^0+(?=\d)/, '');
    }

    setRawText(normalized);

    if (normalized === '' || normalized === '.') {
      lastEmittedRef.current = 0;
      onValueChange(0);
      return;
    }

    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      lastEmittedRef.current = parsed;
      onValueChange(parsed);
    }
  };

  const handleClear = () => {
    setRawText('');
    lastEmittedRef.current = 0;
    onValueChange(0);
    inputRef.current?.focus();
  };

  const handleBlur = () => {
    if (rawText.trim() === '') return;
    const parsed = Number(rawText);
    if (Number.isFinite(parsed)) {
      const formatted = String(parsed);
      setRawText(formatted);
      lastEmittedRef.current = parsed;
    }
  };

  return (
    <div className="relative w-full">
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        disabled={disabled}
        value={rawText}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        className={`${className} pr-8`}
      />
      {rawText.length > 0 && !disabled && (
        <button
          type="button"
          tabIndex={-1}
          onClick={handleClear}
          aria-label="Clear"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-[#7E8C86] transition-colors hover:bg-[#E2E8E5] hover:text-[#111917] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
