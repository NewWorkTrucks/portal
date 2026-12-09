"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { X } from "lucide-react";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

export type ComboboxOption = {
  value: string;
  label: string;
};

type ComboboxProps = {
  id: string;
  ariaLabel: string;
  options: ComboboxOption[];
  selectedValues: string[];
  onChangeSelectedValues: (selectedValues: string[]) => void;
  placeholder: string;
  emptyText: string;
};

/** Multi-select with search: the chosen names show as chips, and the list filters as you type. */
export default function Combobox({
  id,
  ariaLabel,
  options,
  selectedValues,
  onChangeSelectedValues,
  placeholder,
  emptyText,
}: ComboboxProps) {
  const labelByValue = useMemo(
    () => new Map(options.map((option) => [option.value, option.label])),
    [options],
  );
  const optionValues = useMemo(() => options.map((option) => option.value), [options]);

  return (
    <BaseCombobox.Root
      multiple
      items={optionValues}
      value={selectedValues}
      onValueChange={(nextSelectedValues: string[]) => onChangeSelectedValues(nextSelectedValues)}
      itemToStringLabel={(value: string) => labelByValue.get(value) ?? value}
    >
      <BaseCombobox.Chips
        className={cn(
          "flex min-h-9 w-full flex-wrap items-center gap-1 rounded-md border bg-background px-2 py-1 text-sm",
          "focus-within:ring-2 focus-within:ring-ring/50",
        )}
      >
        <BaseCombobox.Value>
          {(values: string[]) => (
            <>
              {values.map((value) => {
                const label = labelByValue.get(value) ?? value;
                return (
                  <BaseCombobox.Chip
                    key={value}
                    className="flex items-center gap-1 rounded-full border bg-muted py-0.5 pr-1 pl-2 text-xs"
                  >
                    {label}
                    <BaseCombobox.ChipRemove aria-label={`Remove ${label}`} className="rounded-full p-0.5 hover:bg-background">
                      <X aria-hidden className="size-3" />
                    </BaseCombobox.ChipRemove>
                  </BaseCombobox.Chip>
                );
              })}
              <BaseCombobox.Input
                id={id}
                aria-label={ariaLabel}
                placeholder={values.length === 0 ? placeholder : undefined}
                className="min-w-24 flex-1 bg-transparent py-1 outline-none"
              />
            </>
          )}
        </BaseCombobox.Value>
      </BaseCombobox.Chips>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner sideOffset={6}>
          <BaseCombobox.Popup className="max-h-72 w-(--anchor-width) overflow-y-auto rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-md">
            <BaseCombobox.Empty className="px-2 py-1.5 text-muted-foreground empty:m-0 empty:p-0">{emptyText}</BaseCombobox.Empty>
            <BaseCombobox.List>
              {(value: string) => (
                <BaseCombobox.Item
                  key={value}
                  value={value}
                  className="flex cursor-default items-center rounded-sm px-2 py-1.5 data-highlighted:bg-muted"
                >
                  {labelByValue.get(value) ?? value}
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}
