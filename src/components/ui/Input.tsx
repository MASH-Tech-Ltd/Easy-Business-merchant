import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string | React.ReactNode;
  error?: string;
  required?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, required, className = "", ...props }, ref) => {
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
        <input
          ref={ref}
          className={`w-full px-3 py-1.5 sm:px-4 sm:py-2.5 border rounded-lg text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 bg-gray-50/50 hover:bg-gray-50 text-gray-900 placeholder:text-gray-400 ${
            error
              ? "border-red-500 bg-red-50/40 focus:ring-red-500/20 focus:border-red-500"
              : "border-gray-200 focus:ring-blue-600/20 focus:border-blue-600"
          } ${className}`}
          {...props}
        />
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
Input.displayName = "Input";
