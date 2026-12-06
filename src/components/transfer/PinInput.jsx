import { forwardRef } from 'react';
import { OTPInput } from 'input-otp';
import { PIN_LENGTH } from '@/lib/constants';
import { cn } from '@/lib/utils';

const PinSlot = ({ char, isActive, hasFakeCaret, invalid }) => (
    <div
      className={cn(
        'relative grid h-12 w-11 place-items-center rounded-md border border-input bg-background text-xl transition-shadow',
        isActive && 'ring-2 ring-ring ring-offset-2 ring-offset-background',
        invalid && 'border-destructive',
      )}
    >
      {char ? <span aria-hidden="true">•</span> : null}
      {hasFakeCaret && <div className="h-5 w-px animate-caret-blink bg-foreground" />}
    </div>
);

/** Masked 6-digit PIN entry built on input-otp (one real input, a11y-friendly). */
const PinInput = forwardRef(({ value, onChange, invalid, disabled, autoFocus, ...props }, ref) => (
  <OTPInput
    ref={ref}
    maxLength={PIN_LENGTH}
    value={value}
    onChange={(v) => onChange(v.replace(/\D/g, ''))}
    inputMode="numeric"
    pattern="^[0-9]*$"
    autoComplete="one-time-code"
    disabled={disabled}
    autoFocus={autoFocus}
    containerClassName="flex items-center gap-2 has-[:disabled]:opacity-50"
    aria-invalid={invalid || undefined}
    {...props}
    render={({ slots }) => (
      <>
        {slots.map((slot, i) => (
          <PinSlot key={i} {...slot} invalid={invalid} />
        ))}
      </>
    )}
  />
));
PinInput.displayName = 'PinInput';

export default PinInput;
