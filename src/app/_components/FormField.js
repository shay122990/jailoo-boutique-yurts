export default function FormField({
  label,
  htmlFor,
  hint,
  optional = false,
  className = "space-y-2",
  labelClassName = "block text-sm font-semibold text-plum",
  children,
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelClassName}>
        {label}

        {optional && (
          <span className="ml-2 font-normal text-bg/50">(Optional)</span>
        )}
      </label>

      {hint && <p className="text-xs text-bg/60">{hint}</p>}

      {children}
    </div>
  );
}
