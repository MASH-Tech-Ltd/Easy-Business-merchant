import React from "react";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string | React.ReactNode;
  error?: string;
  required?: boolean;
  options: { label: string; value: string }[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, required, options, className = "", ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <div className="mb-1 sm:mb-1.5">
            <label className="block text-[10px] sm:text-xs font-semibold text-gray-700 uppercase tracking-wide">
              {label} {required && <span className="text-red-500">*</span>}
            </label>
            {hint && (
              <p className="text-[11px] text-gray-500 mt-0.5 font-normal normal-case leading-relaxed">
                {hint}
              </p>
            )}
          </div>
        )}
        {!label && hint && (
          <p className="text-[11px] text-gray-500 mb-1.5 font-normal leading-relaxed">
            {hint}
          </p>
        )}
        <select
          ref={ref}
          className={`w-full px-3 py-1.5 sm:px-4 sm:py-2.5 border rounded-lg text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 bg-gray-50/50 hover:bg-gray-50 text-gray-900 appearance-none ${
            error
              ? "border-red-500 bg-red-50/40 focus:ring-red-500/20 focus:border-red-500"
              : "border-gray-200 focus:ring-blue-600/20 focus:border-blue-600"
          } ${className}`}
          style={{
            backgroundImage:
              'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23666%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")',
            backgroundRepeat: "no-repeat",
            backgroundPosition: "right .7rem top 50%",
            backgroundSize: ".65rem auto",
          }}
          {...props}
        >
          <option value="" disabled hidden>
            Select an option
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && (
          <p className="mt-1.5 text-xs font-medium text-red-600 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
            {error}
          </p>
        )}
      </div>
    );
  },
);
Select.displayName = "Select";
