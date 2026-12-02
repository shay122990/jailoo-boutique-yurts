import { formInput } from "../_styles/formStyles";

function FormTextarea({ className = "", ...props }) {
  return (
    <textarea className={`${formInput} resize-y ${className}`} {...props} />
  );
}

export default FormTextarea;
