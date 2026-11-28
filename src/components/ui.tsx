import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h2 className="page-header-title">{title}</h2>
        {description && <p className="page-header-desc">{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}

export function MockTag({ children = "Макет" }: { children?: ReactNode }) {
  return <span className="ds-badge-mock">{children}</span>;
}

export function RealTag({ children = "Работает" }: { children?: ReactNode }) {
  return <span className="ds-badge-real">{children}</span>;
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return <p className="empty-hint">{children}</p>;
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="slider-row">
      <span className="slider-row-head">
        <span>{label}</span>
        <span className="slider-row-value">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        className="ds-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="switch-row ds-focus"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className={`switch-track${checked ? " is-on" : ""}`} aria-hidden>
        <span className="switch-thumb" />
      </span>
    </button>
  );
}
