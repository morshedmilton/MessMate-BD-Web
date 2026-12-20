import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "../../api/client";
import { useCreateMeal, useDeleteMeal, useUpdateMeal } from "../../api/meals";
import type { Meal } from "../../api/types";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { formatDate, todayISO } from "../../lib/dates";
import { formatMeals } from "../../lib/money";
import { InlineAlert, Dialog } from "../mess/shared";
import { round2 } from "./grid";

export type MealDialogState = { mode: "create" } | { mode: "edit"; meal: Meal };

const UNITS: { value: number; label: string }[] = [
  { value: 0, label: "0" },
  { value: 0.5, label: "½" },
  { value: 1, label: "1" },
];

/** Native radio inputs styled as a 36px segmented track with a raised active segment (contract §5, §9.1). */
function MealUnitField({
  legend,
  name,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend className="mb-1 p-0 text-sm leading-5 font-medium text-ink-2">{legend}</legend>
      <div className="inline-flex h-9 w-full items-center gap-0.5 rounded-control border border-line-strong bg-surface-raised p-0.5">
        {UNITS.map((unit) => (
          <label
            key={unit.label}
            className="relative flex h-8 flex-1 cursor-pointer items-center justify-center rounded-[8px] text-sm font-medium text-ink-2 transition-colors duration-150 ease-soft hover:text-ink has-[:checked]:bg-surface has-[:checked]:text-ink has-[:checked]:shadow-card has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={unit.value}
              checked={value === unit.value}
              onChange={() => onChange(unit.value)}
              aria-label={unit.value === 0.5 ? "Half" : undefined}
              className="sr-only"
            />
            {unit.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Add meal / Edit meal dialog (contract §6.4). Mounted only while open so the fields reset.
 * Create → POST /api/meals; Edit → PUT /api/meals/{id}; manager gets a confirm step → DELETE.
 */
export function MealFormDialog({
  state,
  canDelete,
  onClose,
}: {
  state: MealDialogState;
  canDelete: boolean;
  onClose: () => void;
}) {
  const editing = state.mode === "edit" ? state.meal : null;
  const [date, setDate] = useState(todayISO());
  const [breakfast, setBreakfast] = useState(editing ? Number(editing.breakfast) : 0.5);
  const [lunch, setLunch] = useState(editing ? Number(editing.lunch) : 1);
  const [dinner, setDinner] = useState(editing ? Number(editing.dinner) : 1);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const createMeal = useCreateMeal();
  const updateMeal = useUpdateMeal();
  const deleteMeal = useDeleteMeal();
  const total = round2(Number(breakfast) + Number(lunch) + Number(dinner));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (editing) {
      updateMeal.mutate(
        { id: editing.id, body: { breakfast, lunch, dinner } },
        {
          onSuccess: () => {
            toast("Meal entry updated.");
            onClose();
          },
          onError: (error) => setFormError(getErrorMessage(error)),
        },
      );
      return;
    }
    if (!date) {
      setDateError("Pick a date.");
      return;
    }
    setDateError(undefined);
    createMeal.mutate(
      { mealDate: date, breakfast, lunch, dinner },
      {
        onSuccess: () => {
          toast("Meal entry saved.");
          onClose();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  function onDelete() {
    if (!editing) return;
    setFormError(null);
    deleteMeal.mutate(editing.id, {
      onSuccess: () => {
        toast("Meal entry deleted.");
        onClose();
      },
      onError: (error) => setFormError(getErrorMessage(error)),
    });
  }

  const title = confirmDelete && editing ? "Delete meal entry?" : editing ? "Edit meal" : "Add meal";

  return (
    <Dialog open onClose={onClose} title={title}>
      {confirmDelete && editing ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-5 text-ink-2">
            This removes {editing.userName}&apos;s {formatMeals(editing.totalMeals)}{" "}
            {editing.totalMeals === 1 ? "meal" : "meals"} for {formatDate(editing.mealDate)} from the
            month total.
          </p>
          <InlineAlert>{formError}</InlineAlert>
            <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={deleteMeal.isPending}
              aria-busy={deleteMeal.isPending || undefined}
              onClick={onDelete}
            >
              {deleteMeal.isPending ? "Deleting…" : "Delete meal"}
            </Button>
          </div>
        </div>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {editing ? (
            <p className="font-mono text-xs leading-4 text-ink-muted">
              {editing.userName} · {formatDate(editing.mealDate)}
            </p>
          ) : (
            <Field htmlFor="meal-date" label="Date" error={dateError}>
              <input
                id="meal-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="input"
                aria-invalid={dateError ? true : undefined}
                aria-describedby={dateError ? "meal-date-error" : undefined}
              />
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <MealUnitField legend="Breakfast" name="meal-breakfast" value={breakfast} onChange={setBreakfast} />
            <MealUnitField legend="Lunch" name="meal-lunch" value={lunch} onChange={setLunch} />
            <MealUnitField legend="Dinner" name="meal-dinner" value={dinner} onChange={setDinner} />
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
            <span className="text-sm text-ink-2">Total meals</span>
            <span className="font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink">
              {formatMeals(total)}
            </span>
          </div>

          <InlineAlert>{formError}</InlineAlert>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {editing && canDelete ? (
              <Button
                variant="danger"
                onClick={() => {
                  setFormError(null);
                  setConfirmDelete(true);
                }}
              >
                Delete meal
              </Button>
            ) : (
              <span />
            )}
              <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMeal.isPending || updateMeal.isPending}
                aria-busy={createMeal.isPending || updateMeal.isPending || undefined}
              >
                {createMeal.isPending || updateMeal.isPending
                  ? "Saving…"
                  : editing
                    ? "Save changes"
                    : "Save meal"}
              </Button>
            </div>
          </div>
        </form>
      )}
    </Dialog>
  );
}
