import { useId } from "react";
export const useAppField = (id?: string) => {
  const generated = useId();
  const fieldId = id ?? generated;
  return {
    id: fieldId,
    labelId: `${fieldId}-label`,
    descriptionId: `${fieldId}-description`,
  };
};
