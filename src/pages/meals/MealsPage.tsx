import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

/** /meals — Daily Meals & Meal-Off (M2). Built in the meals pass; hooks live in src/api/meals.ts. */
export default function MealsPage() {
  useDocumentTitle("Meals");
  return (
    <div>
      <PageHeader title="Meals" actions={<MonthPicker />} />
      <p className="text-sm text-ink-2">
        Daily meals and meal-off requests are built in the meals pass.
      </p>
    </div>
  );
}
