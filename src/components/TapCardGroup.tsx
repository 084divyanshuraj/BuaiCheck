export interface TapOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface TapCardGroupProps<T extends string> {
  name: string;
  legend: string;
  options: TapOption<T>[];
  value: T;
  onChange: (value: T) => void;
  columns?: 2 | 3;
}

export function TapCardGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  columns = 3,
}: TapCardGroupProps<T>) {
  return (
    <fieldset class="field-group">
      <legend class="field-legend">{legend}</legend>
      <div class={columns === 2 ? 'tap-grid tap-grid-2' : 'tap-grid tap-grid-3'}>
        {options.map((opt) => {
          const checked = opt.value === value;
          return (
            <label
              key={opt.value}
              class={checked ? 'tap-card tap-card-selected' : 'tap-card'}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
                class="sr-only"
              />
              <span class="tap-card-title">{opt.label}</span>
              {opt.hint && <span class="tap-card-hint">{opt.hint}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
