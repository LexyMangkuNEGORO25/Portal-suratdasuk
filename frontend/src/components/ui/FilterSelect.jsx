export default function FilterSelect({
  value,
  onChange,
  options = [],
  placeholder,
  className = '',
  label,
  ...props
}) {
  return (
    <div className={className}>
      {label ? <span className="sr-only">{label}</span> : null}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="input-base min-w-[145px] cursor-pointer pr-8"
        aria-label={label || placeholder}
        {...props}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => {
          const valueKey = typeof option === 'string' ? option : option.value
          const labelKey = typeof option === 'string' ? option : option.label
          return (
            <option key={valueKey} value={valueKey}>
              {labelKey}
            </option>
          )
        })}
      </select>
    </div>
  )
}
