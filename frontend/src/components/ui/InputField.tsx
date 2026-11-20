import type { ComponentProps, HTMLInputTypeAttribute } from "react";
import { Field, FieldLabel } from "./field";
import { Input } from "./input";

type InputFieldProps = Omit<ComponentProps<"input">, "id" | "type"> & {
  label: string;
  id: string;
  type?: HTMLInputTypeAttribute;
};

export function InputField({ label, id, type, ...inputProps }: InputFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} type={type} {...inputProps} />
    </Field>
  );
}
