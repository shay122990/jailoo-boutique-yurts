import { ChevronDownIcon } from "@heroicons/react/24/solid";

function FormSelect({ className = "", children, ...props }) {
  return (
    <div className="relative">
      <select
        className={`w-full appearance-none rounded-md border border-primary-200 bg-primary-50 px-4 py-3 pr-10 text-sm text-primary-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-accent-500 disabled:cursor-not-allowed ${className}`}
        {...props}
      >
        {children}
      </select>

      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500" />
    </div>
  );
}

export default FormSelect;
