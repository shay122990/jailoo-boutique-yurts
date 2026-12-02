function FormSelect({ className = "", children, ...props }) {
  return (
    <select className={className} {...props}>
      {children}
    </select>
  );
}

export default FormSelect;
