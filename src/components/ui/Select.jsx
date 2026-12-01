import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export default function Select({
  label,
  id,
  options = [],
  placeholder = 'Choose an option',
  value,
  defaultValue,
  onValueChange,
  error,
  hint,
  describedBy,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const labelId = `${selectId}-label`;
  const hintId = `${selectId}-hint`;
  const errorId = `${selectId}-error`;
  const extraIds = Array.isArray(describedBy) ? describedBy : describedBy ? [describedBy] : [];
  const describedByIds = [
    hint && hintId,
    error && errorId,
    props['aria-describedby'],
    ...extraIds,
  ].filter(Boolean).join(' ') || undefined;
  const labelledBy = [label && labelId, props['aria-labelledby']].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`select-field ${className}`.trim()}>
      {label && <label id={labelId} htmlFor={selectId}>{label}</label>}
      <SelectPrimitive.Root value={value} defaultValue={value === undefined ? defaultValue : undefined} onValueChange={onValueChange}>
        <SelectPrimitive.Trigger
          {...props}
          id={selectId}
          className="select-trigger"
          aria-labelledby={labelledBy}
          aria-describedby={describedByIds}
          aria-invalid={error ? true : undefined}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon aria-hidden="true"><ChevronDown size={16} /></SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content className="select-content" position="popper" sideOffset={4}>
            <SelectPrimitive.Viewport className="select-viewport">
              {options.map((option) => (
                <SelectPrimitive.Item key={option.value} value={option.value} className="select-item" disabled={option.disabled}>
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator aria-hidden="true"><Check size={16} /></SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {hint && <p className="field__hint" id={hintId}>{hint}</p>}
      {error && <p className="field__error" id={errorId} role="alert">{error}</p>}
    </div>
  );
}
