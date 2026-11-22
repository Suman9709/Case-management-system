import { useForm } from "@tanstack/react-form";
import { FileUp } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "./field";

export type CaseFormValues = {
  caseNumber: string;
  firNumber: string;
  partyName: string;
  act: string;
  caseTitle: string;
  clientName: string;
  courtName: string;
  policeStation: string;
  caseType: string;
  status: string;
  priority: string;
  nextHearingDate: string;
  caseDescription: string;
  caseFile: File | null;
};

export type CaseFormInitialValues = Partial<CaseFormValues>;

const emptyCase: CaseFormValues = {
  caseNumber: "",
  firNumber: "",
  partyName: "",
  act: "",
  caseTitle: "",
  clientName: "",
  courtName: "",
  policeStation: "",
  caseType: "",
  status: "Pending",
  priority: "Normal",
  nextHearingDate: "",
  caseDescription: "",
  caseFile: null,
};

const textFields: Array<{
  name: keyof Omit<CaseFormValues, "caseFile">;
  label: string;
  placeholder: string;
  required?: boolean;
}> = [
  { name: "caseNumber", label: "Case number", placeholder: "e.g. CM-2026-001", required: true },
  { name: "firNumber", label: "FIR number", placeholder: "Enter FIR number" },
  { name: "partyName", label: "Party name", placeholder: "Enter opposing party name" },
  { name: "act", label: "Act / statute", placeholder: "e.g. Indian Penal Code" },
  { name: "caseTitle", label: "Case title", placeholder: "Enter a case title", required: true },
  { name: "clientName", label: "Client name", placeholder: "Enter client name", required: true },
  { name: "courtName", label: "Court", placeholder: "Enter court name" },
  { name: "policeStation", label: "Police station", placeholder: "Enter police station" },
] as const;

const selectFields = [
  { name: "caseType", label: "Case type", options: ["Civil", "Criminal", "Family", "Corporate", "Other"] },
  { name: "status", label: "Status", options: ["Pending", "Active", "On hold", "Closed"] },
  { name: "priority", label: "Priority", options: ["Low", "Normal", "High", "Urgent"] },
] as const;

type CaseFormProps = {
  initialValues?: CaseFormInitialValues;
  existingFileName?: string;
  submitLabel: string;
  onSubmit?: (values: CaseFormValues) => void | Promise<void>;
};

function errorItems(errors: Array<unknown>) {
  return errors.map((error) => ({ message: String(error) }));
}

export function CaseForm({ initialValues, existingFileName, submitLabel, onSubmit }: CaseFormProps) {
  const form = useForm({
    defaultValues: { ...emptyCase, ...initialValues },
    onSubmit: async ({ value }) => {
      await onSubmit?.(value);
    },
  });

  return (
    <form
      className="space-y-5 pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          {textFields.map(({ name, label, placeholder, required }) => (
            <form.Field
              key={name}
              name={name}
              validators={required ? { onChange: ({ value }) => value.trim() ? undefined : `${label} is required.` } : undefined}
            >
              {(field) => {
                const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={invalid}
                      placeholder={placeholder}
                      required={required}
                      autoComplete="off"
                      className="h-10 bg-background"
                    />
                    {invalid && <FieldError errors={errorItems(field.state.meta.errors)} />}
                  </Field>
                );
              }}
            </form.Field>
          ))}

          {selectFields.map(({ name, label, options }) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
                  <select
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="">Select {label.toLowerCase()}</option>
                    {options.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                </Field>
              )}
            </form.Field>
          ))}

          <form.Field name="nextHearingDate">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Next hearing date</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="date"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  className="h-10 bg-background"
                />
              </Field>
            )}
          </form.Field>
        </div>

        <form.Field
          name="caseDescription"
          validators={{ onChange: ({ value }) => value.trim() ? undefined : "A short description is required." }}
        >
          {(field) => {
            const invalid = field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>Case description</FieldLabel>
                <textarea
                  id={field.name}
                  name={field.name}
                  rows={4}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  placeholder="Add the key details and background of the case..."
                  className="flex w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <FieldDescription>Include a concise summary that will help your team understand the matter.</FieldDescription>
                {invalid && <FieldError errors={errorItems(field.state.meta.errors)} />}
              </Field>
            );
          }}
        </form.Field>

        <form.Field name="caseFile">
          {(field) => (
            <Field>
              <FieldLabel htmlFor="caseFile">Case document <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
              {existingFileName && !field.state.value && (
                <p className="text-xs text-muted-foreground">Current document: {existingFileName}</p>
              )}
              <label
                htmlFor="caseFile"
                className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-muted/30 px-4 py-5 text-center transition-colors hover:border-ring hover:bg-muted/60"
              >
                <FileUp aria-hidden="true" className="size-5 text-muted-foreground" />
                <span className="text-sm font-medium">{field.state.value?.name ?? "Choose a file to upload"}</span>
                <span className="text-xs text-muted-foreground">PDF, DOC, or DOCX</span>
                <Input
                  id="caseFile"
                  name={field.name}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="sr-only"
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.files?.[0] ?? null)}
                />
              </label>
            </Field>
          )}
        </form.Field>
      </FieldGroup>

      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" className="h-10 px-5">{submitLabel}</Button>
      </div>
    </form>
  );
}
