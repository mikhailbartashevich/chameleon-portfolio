import { useId } from "react";
import type { Ref } from "react";

interface LineFormProps {
  label: string;
  placeholder: string;
  action: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  ref?: Ref<HTMLInputElement>;
}

/** One line of text and one button. */
export function LineForm({
  label,
  placeholder,
  action,
  value,
  maxLength,
  onChange,
  onSubmit,
  ref,
}: LineFormProps) {
  const id = useId();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(value.trim());
      }}
    >
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="go"
      />
      <button type="submit">{action}</button>
    </form>
  );
}
