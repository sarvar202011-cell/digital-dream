import { useId } from 'react';
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet, FieldTitle } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

export interface Choice { value: string; label: string; description?: string; disabled?: boolean }

/** Bitta variantni tanlash: kartochka koʻrinishidagi radio tugmalar (shadcn RadioGroup + Field). */
export function ChoiceList({ legend, value, onChange, choices }: {
  legend: string;
  value: string;
  onChange: (v: string) => void;
  choices: Choice[];
}) {
  const base = useId();
  return (
    <FieldSet className="gap-3">
      <FieldLegend variant="label">{legend}</FieldLegend>
      <RadioGroup value={value} onValueChange={onChange} className="gap-2">
        {choices.map((c) => {
          const id = `${base}-${c.value}`;
          return (
            <FieldLabel key={c.value} htmlFor={id}>
              <Field orientation="horizontal" data-disabled={c.disabled || undefined}>
                <FieldContent>
                  <FieldTitle>{c.label}</FieldTitle>
                  {c.description && <FieldDescription>{c.description}</FieldDescription>}
                </FieldContent>
                <RadioGroupItem value={c.value} id={id} disabled={c.disabled} />
              </Field>
            </FieldLabel>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}
