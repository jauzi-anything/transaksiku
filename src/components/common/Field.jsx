import { useId, cloneElement, isValidElement } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * Label + control + hint/error, wired with id, aria-invalid and
 * aria-describedby so screen readers announce validation messages.
 */
const Field = ({ id: idProp, label, hint, error, children, className, optional }) => {
  const autoId = useId();
  const id = idProp ?? children?.props?.id ?? autoId;
  const messageId = `${id}-message`;
  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? messageId : undefined,
      })
    : children;

  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="flex items-baseline justify-between">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-muted-foreground">Opsional</span>}
      </Label>
      {control}
      {(error || hint) && (
        <p
          id={messageId}
          className={cn('text-xs', error ? 'font-medium text-destructive' : 'text-muted-foreground')}
          role={error ? 'alert' : undefined}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
};

export default Field;
