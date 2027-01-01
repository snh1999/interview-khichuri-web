import { PlusIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import type { KeyboardEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Chip } from "@/components/ui/Chip.tsx";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox.tsx";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field.tsx";

export interface IComboboxOption {
  value: string | number;
  label: string;
  isNew?: boolean;
}

type TValue = string | number;

interface IBaseProps {
  label?: string;
  placeholder?: string;
  description?: string;
  disabled?: boolean;
  creatable?: boolean;
  onCreateItem?: (label: string) => void | Promise<void>;
  hideChips?: boolean;
  error?: string;
  name?: string;
  onBlur?: () => void;
  onInputValueChange?: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  emptyText?: string;
}

interface ISingleProps<D> extends IBaseProps {
  data: D[];
  toOption: (item: D) => IComboboxOption;
  multiple?: false;
  value: TValue | null;
  onChange: (value: TValue | null) => void;
}

interface IMultiProps<D> extends IBaseProps {
  data: D[];
  toOption: (item: D) => IComboboxOption;
  multiple: true;
  value: TValue[];
  onChange: (value: TValue[]) => void;
  chipsBelow?: boolean;
  extraChips?: string[];
  onRemoveExtraChip?: (label: string) => void;
}

export type TAppComboboxProps<D> = ISingleProps<D> | IMultiProps<D>;

const errorBorder = (error?: string) =>
  error ? "border-destructive" : undefined;

const toDisplayText = (
  value: TValue | null,
  optionMap: ReadonlyMap<TValue, IComboboxOption>
) => (value === null ? "" : (optionMap.get(value)?.label ?? ""));

const shouldShowCreate = (
  isCreating: boolean,
  creatable: boolean,
  onCreateItem: IBaseProps["onCreateItem"],
  inputValue: string,
  options: IComboboxOption[]
) =>
  !isCreating &&
  creatable &&
  Boolean(onCreateItem) &&
  inputValue.trim().length > 0 &&
  !options.some(
    (o) => o.label.toLowerCase() === inputValue.trim().toLowerCase()
  );

const toComboValue = (
  multiple: boolean,
  value: TValue | TValue[] | null,
  optionMap: ReadonlyMap<TValue, IComboboxOption>
): IComboboxOption | IComboboxOption[] | null => {
  if (multiple) {
    return ((value as TValue[] | undefined) ?? [])
      .map((v) => optionMap.get(v))
      .filter((o): o is IComboboxOption => o !== null && o !== undefined);
  }
  return value === null ? null : (optionMap.get(value as TValue) ?? null);
};

const hasSingleValue = (
  multiple: boolean | undefined,
  value: TValue | TValue[] | null
) => multiple !== true && value !== null;

interface IBelowChipsProps {
  values: TValue[];
  extraChips?: string[];
  optionMap: ReadonlyMap<TValue, IComboboxOption>;
  onChange: (value: TValue[]) => void;
  onRemoveExtraChip?: (label: string) => void;
}

const BelowChips = ({
  values,
  extraChips,
  optionMap,
  onChange,
  onRemoveExtraChip,
}: Readonly<IBelowChipsProps>) => {
  if (values.length === 0 && !extraChips?.length) {
    return null;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {values.map((item) => (
        <Chip
          key={String(item)}
          // biome-ignore lint/performance/noJsxPropsBind: onRemove needs the selected value
          onRemove={() => onChange(values.filter((v) => v !== item))}
        >
          {optionMap.get(item)?.label ?? String(item)}
        </Chip>
      ))}
      {(extraChips ?? []).map((label) => (
        <Chip
          key={label}
          // biome-ignore lint/performance/noJsxPropsBind: onRemove needs the extra chip label
          onRemove={() => onRemoveExtraChip?.(label)}
        >
          {label}
        </Chip>
      ))}
    </div>
  );
};

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: single/multiple and create flows share one combobox, splitting would duplicate state wiring
export const AppCombobox = <D,>(props: TAppComboboxProps<D>) => {
  const {
    data,
    toOption,
    label,
    placeholder,
    description,
    multiple,
    creatable,
    onCreateItem,
    hideChips,
    disabled,
    error,
    name,
    onBlur,
    onInputValueChange,
    onKeyDown,
    emptyText,
    value,
    onChange,
  } = props;

  const chipsBelow = props.multiple ? props.chipsBelow : undefined;
  const extraChips = props.multiple ? props.extraChips : undefined;
  const onRemoveExtraChip = props.multiple
    ? props.onRemoveExtraChip
    : undefined;

  const anchor = useComboboxAnchor();

  const options = useMemo(() => data.map(toOption), [data, toOption]);
  const optionMap = useMemo(
    () => new Map(options.map((o) => [o.value, o])),
    [options]
  );

  const [inputValue, setInputValue] = useState(() =>
    multiple === true ? "" : toDisplayText(value as TValue | null, optionMap)
  );
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (multiple) {
      return;
    }
    setInputValue(toDisplayText(value as TValue | null, optionMap));
  }, [value, optionMap, multiple]);

  const showCreate = shouldShowCreate(
    isCreating,
    creatable ?? false,
    onCreateItem,
    inputValue,
    options
  );

  const allItems = showCreate
    ? [
        ...options,
        { isNew: true, label: inputValue.trim(), value: inputValue.trim() },
      ]
    : options;

  const comboValue = toComboValue(multiple === true, value, optionMap);

  const createItem = async (itemLabel: string) => {
    setIsCreating(true);
    try {
      await onCreateItem?.(itemLabel);
    } finally {
      setIsCreating(false);
    }
  };

  const handleValueChange = async (
    next: IComboboxOption | IComboboxOption[] | null
  ) => {
    if (multiple && Array.isArray(next)) {
      const normal = next.filter((opt) => !opt.isNew);
      const created = next.filter((opt) => opt.isNew);

      if (onCreateItem) {
        await Promise.all(created.map((item) => onCreateItem(item.label)));
      }

      (onChange as (v: TValue[]) => void)(normal.map((opt) => opt.value));
      if (created.length > 0) {
        setInputValue("");
      }
    } else {
      const opt = Array.isArray(next) ? (next[0] ?? null) : next;

      if (opt?.isNew) {
        await createItem(opt.label);
      } else {
        (onChange as (v: TValue | null) => void)(opt?.value ?? null);
      }
    }
  };

  const handleInputValueChange = (next: string) => {
    setInputValue(next);
    onInputValueChange?.(next);
  };

  const itemToStringValue = (opt: IComboboxOption) => opt.label;

  return (
    <Field data-invalid={!!error}>
      {label ? <FieldLabel htmlFor={name}>{label}</FieldLabel> : null}
      <Combobox
        aria-invalid={!!error}
        autoHighlight
        inputValue={inputValue}
        items={allItems}
        itemToStringValue={itemToStringValue}
        multiple={multiple}
        name={name}
        onInputValueChange={handleInputValueChange}
        onValueChange={handleValueChange}
        value={comboValue}
      >
        {multiple && !hideChips && !chipsBelow ? (
          <ComboboxChips className="w-full" id={name} ref={anchor}>
            <ComboboxValue>
              {(values: IComboboxOption[] = []) => (
                <>
                  {values.map((opt) => (
                    <ComboboxChip key={String(opt.value)}>
                      {opt.label}
                    </ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    onBlur={onBlur}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder}
                  />
                </>
              )}
            </ComboboxValue>
          </ComboboxChips>
        ) : (
          <ComboboxInput
            className={errorBorder(error)}
            disabled={isCreating || disabled}
            id={name}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            placeholder={isCreating ? "Creating..." : placeholder}
            showClear={hasSingleValue(multiple, value)}
            showTrigger={!isCreating}
          >
            {isCreating ? (
              <SpinnerGapIcon className="text-muted-foreground mr-2 size-3.5 animate-spin" />
            ) : null}
          </ComboboxInput>
        )}
        <ComboboxContent anchor={multiple ? anchor : undefined}>
          {
            <ComboboxEmpty>
              {emptyText ??
                (showCreate ? inputValue.trim() : "No items found.")}
            </ComboboxEmpty>
          }
          <ComboboxList>
            {(opt: IComboboxOption) =>
              opt.isNew ? (
                <ComboboxItem
                  className="border-border border-t font-medium text-(--color-primary)"
                  disabled={isCreating}
                  key={String(opt.value)}
                  value={opt}
                >
                  <PlusIcon className="size-3.5" />
                  {isCreating
                    ? `Creating "${opt.label}"...`
                    : `Create "${opt.label}"`}
                </ComboboxItem>
              ) : (
                <ComboboxItem key={String(opt.value)} value={opt}>
                  {opt.label}
                </ComboboxItem>
              )
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {multiple && chipsBelow && !hideChips ? (
        <BelowChips
          extraChips={extraChips}
          onChange={onChange as (v: TValue[]) => void}
          onRemoveExtraChip={onRemoveExtraChip}
          optionMap={optionMap}
          values={(value as TValue[] | undefined) ?? []}
        />
      ) : null}
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {error ? (
        <FieldError className="text-sm" errors={[{ message: error }]} />
      ) : null}
    </Field>
  );
};
