import { CaseForm, type CaseFormValues } from "./CaseForm";

type UpdateCaseFormProps = {
  caseData?: CaseFormValues;
  existingFileName?: string;
  onSubmit?: (changes: Partial<CaseFormValues>) => void | Promise<void>;
};

const UpdateCaseForm = ({ caseData, existingFileName, onSubmit }: UpdateCaseFormProps) => {
  if (!caseData) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 px-5 py-8 text-center">
        <h3 className="text-sm font-semibold">Choose a case to update</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Pass the selected case details to this form to prefill its fields.
        </p>
      </div>
    );
  }

  const handleUpdate = async (values: CaseFormValues) => {
    const changes = Object.fromEntries(
      (Object.keys(caseData) as Array<keyof CaseFormValues>)
        .filter((key) => !Object.is(values[key], caseData[key]))
        .map((key) => [key, values[key]])
    ) as Partial<CaseFormValues>;

    if (Object.keys(changes).length > 0) {
      await onSubmit?.(changes);
    }
  };

  return (
    <CaseForm
      key={caseData.caseNumber}
      initialValues={caseData}
      existingFileName={existingFileName}
      submitLabel="Save changes"
      onSubmit={handleUpdate}
    />
  );
};

export default UpdateCaseForm;
