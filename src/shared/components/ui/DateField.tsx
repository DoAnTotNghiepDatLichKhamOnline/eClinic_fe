import { useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";

const ISO_DATE = "YYYY-MM-DD";

export interface DateFieldProps {
  /** ISO "YYYY-MM-DD", or "" when empty */
  value: string;
  /** Receives ISO "YYYY-MM-DD", or "" when cleared */
  onChange: (value: string) => void;
  /** Earliest selectable day, ISO */
  min?: string;
  /** Latest selectable day, ISO */
  max?: string;
  id?: string;
  placeholder?: string;
  className?: string;
  invalid?: boolean;
  allowClear?: boolean;
  disabled?: boolean;
  size?: "small" | "middle" | "large";
  "aria-label"?: string;
}

const toDayjs = (value?: string) => {
  if (!value) return undefined;
  const parsed = dayjs(value, ISO_DATE);
  return parsed.isValid() ? parsed : undefined;
};

/**
 * Date input that always shows dd/mm/yyyy, whatever the browser locale (a native
 * `<input type="date">` follows the OS locale, so it can read mm/dd/yyyy). State and payloads stay ISO.
 * Escape that closes the open calendar is marked handled, so it does not also close the modal around it.
 */
export function DateField({
  value,
  onChange,
  min,
  max,
  id,
  placeholder = "dd/mm/yyyy",
  className,
  invalid = false,
  allowClear = true,
  disabled,
  size,
  "aria-label": ariaLabel,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <DatePicker
      id={id}
      value={toDayjs(value) ?? null}
      onChange={(date) => onChange(date ? date.format(ISO_DATE) : "")}
      format="DD/MM/YYYY"
      minDate={toDayjs(min)}
      maxDate={toDayjs(max)}
      placeholder={placeholder}
      status={invalid ? "error" : undefined}
      allowClear={allowClear}
      disabled={disabled}
      size={size}
      aria-label={ariaLabel}
      onOpenChange={setOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) event.preventDefault();
      }}
      className={className}
    />
  );
}
