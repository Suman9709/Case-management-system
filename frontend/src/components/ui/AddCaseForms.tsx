import { CaseForm, type CaseFormValues } from "./CaseForm";

type AddCaseFormsProps = {
  onSubmit?: (values: CaseFormValues) => void | Promise<void>;
};

const AddCaseForms = ({ onSubmit }: AddCaseFormsProps) => (
  <CaseForm submitLabel="Create case" onSubmit={onSubmit} />
);

export default AddCaseForms;
