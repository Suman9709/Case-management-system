import { useForm } from "@tanstack/react-form";
import type { CasePayload, CaseRecord } from "@/lib/api";

type Values = Omit<CasePayload, "next_hearing_date" | "fir_date" | "filing_date"> & { next_hearing_date: string; fir_date: string; filing_date: string };
export type CaseFormValues = Values;
export type CaseFormInitialValues = Partial<Values>;
const empty: Values = {
  case_title: "", case_number: "", case_type: "CRIMINAL", case_category: "", case_description: "", fir_number: "", fir_date: "", act: "", police_station: "", court_name: "", court_room: "", judge_name: "", district: "", village: "", client_name: "", party_name: "", opposite_advocate: "", filing_date: "", next_hearing_date: "", case_priority: "MEDIUM", case_status: "OPEN", internal_notes: "",
};
const textFields: Array<[keyof Values, string, boolean?]> = [
  ["case_title", "Case title", true], ["case_number", "Case number"], ["client_name", "Client name", true], ["party_name", "Opposing party"], ["court_name", "Court name", true], ["court_room", "Court room"], ["judge_name", "Judge"], ["district", "District", true], ["village", "Village"], ["case_category", "Category"], ["fir_number", "FIR number"], ["police_station", "Police station"], ["act", "Act / statute"], ["opposite_advocate", "Opposing advocate"],
];
const selectFields: Array<[keyof Values, string, string[]]> = [["case_type", "Case type", ["CRIMINAL", "CIVIL", "FAMILY", "PROPERTY", "CONSUMER", "LABOUR", "CORPORATE", "OTHER"]], ["case_status", "Status", ["OPEN", "IN_PROGRESS", "CLOSED"]], ["case_priority", "Priority", ["LOW", "MEDIUM", "HIGH", "URGENT"]]];
function dateValue(value: string | null) { return value ? value.slice(0, 10) : ""; }
export function caseToValues(record: CaseRecord): Values {
  return { ...record, fir_date: dateValue(record.fir_date), filing_date: dateValue(record.filing_date), next_hearing_date: record.next_hearing_date ? record.next_hearing_date.slice(0, 16) : "" };
}
type Props = { initial?: CaseRecord; busy?: boolean; onSubmit: (data: CasePayload) => Promise<void> };
export default function CaseForm({ initial, busy, onSubmit }: Props) {
  const form = useForm({ defaultValues: initial ? caseToValues(initial) : empty, onSubmit: async ({ value }) => {
    const hearingDate = value.next_hearing_date.trim();
    const parsedHearingDate = hearingDate ? new Date(hearingDate) : null;
    if (parsedHearingDate && Number.isNaN(parsedHearingDate.getTime())) {
      throw new Error("Enter a valid next hearing date and time.");
    }
    const payload = { ...value, fir_date: value.fir_date || null, filing_date: value.filing_date || null, next_hearing_date: parsedHearingDate ? parsedHearingDate.toISOString() : null } as CasePayload;
    await onSubmit(payload);
  } });
  return <form className="case-form" onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); void form.handleSubmit(); }}>
    <div className="form-grid">{textFields.map(([name, label, required]) => <form.Field key={name} name={name}>{(field) => <label className="form-field">{label}{required && <span className="required"> *</span>}<input value={field.state.value as string} onBlur={field.handleBlur} onChange={(event) => field.handleChange(event.target.value as never)} required={required} /></label>}</form.Field>)}
    {selectFields.map(([name, label, options]) => <form.Field key={name} name={name}>{(field) => <label className="form-field">{label}<select value={field.state.value as string} onBlur={field.handleBlur} onChange={(event) => field.handleChange(event.target.value as never)}>{options.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></label>}</form.Field>)}
    {([ ["fir_date", "FIR date"], ["filing_date", "Filing date"] ] as Array<[keyof Values, string]>).map(([name, label]) => <form.Field key={name} name={name}>{(field) => <label className="form-field">{label}<input type="date" value={field.state.value as string} onChange={(event) => field.handleChange(event.target.value as never)} /></label>}</form.Field>)}
    <form.Field name="next_hearing_date">{(field) => <label className="form-field">Next hearing<input type="datetime-local" value={field.state.value} onChange={(event) => field.handleChange(event.target.value)} /></label>}</form.Field></div>
    <form.Field name="case_description">{(field) => <label className="form-field">Case description<textarea rows={3} value={field.state.value} onChange={(event) => field.handleChange(event.target.value)} /></label>}</form.Field>
    <form.Field name="internal_notes">{(field) => <label className="form-field">Internal notes<textarea rows={2} value={field.state.value} onChange={(event) => field.handleChange(event.target.value)} /></label>}</form.Field>
    <div className="form-actions"><button className="button secondary" type="button" onClick={() => history.back()}>Cancel</button><button className="button primary" type="submit" disabled={busy}>{busy ? "Saving…" : initial ? "Save changes" : "Create case"}</button></div>
  </form>;
}
