import type { ButtonHTMLAttributes, ReactNode } from "react";
import { categoryIllustration, resolveItemImage } from "../lib/item-images";

export type IconName = "grid" | "box" | "history" | "users" | "search" | "plus" | "arrow" | "alert";

const iconPaths: Record<IconName, string> = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  box: "m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10",
  history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7a4 4 0 0 1 0 7.75M22 21v-2a4 4 0 0 0-3-3.87",
  search: "m21 21-4.35-4.35M10.8 18a7.2 7.2 0 1 1 0-14.4 7.2 7.2 0 0 1 0 14.4Z",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14M13 6l6 6-6 6",
  alert: "M12 8v5m0 3h.01M10.3 3.9 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3l-7.8-14.1a2 2 0 0 0-3.4 0Z",
};

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconPaths[name]} /></svg>;
}

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "text";
};

export function ActionButton({ variant = "primary", className = "", type = "button", ...props }: ActionButtonProps) {
  const variantClass = variant === "primary" ? "primary-button" : variant === "outline" ? "outline-button" : "text-button";
  return <button {...props} type={type} className={`${variantClass}${className ? ` ${className}` : ""}`} />;
}

export type LogoVariant = "light" | "dark" | "all";

export function BrandLogo({ title = "BAPS Kitchen", subtitle = "Inventory system", variant = "all" }: {
  title?: string;
  subtitle?: string;
  variant?: LogoVariant;
}) {
  const standardTitle = title === "BAPS Kitchen";
  return <span className={`brand-lockup brand-lockup-${variant}`}>
    <span className="brand-lockup-main">
      <span className="brand-wordmark">{standardTitle ? <><span>BAPS</span><span>Kitchen</span></> : title}</span>
    </span>
    {subtitle && <span className="brand-tagline">{subtitle}</span>}
  </span>;
}

export function LanguageSwitch({ gu, onToggle, compact = false }: { gu: boolean; onToggle: () => void; compact?: boolean }) {
  return <button className={`language-toggle sidebar-language${compact ? " language-toggle-compact" : ""}`} onClick={onToggle} aria-label="Change language" type="button">
    <span className={!gu ? "language-selected" : ""}>{compact ? "EN" : "English"}</span>
    <span className={gu ? "language-selected" : ""}>{compact ? "ગુ" : "ગુજરાતી"}</span>
  </button>;
}

export function CategoryCard({ selected, picture, children, onClick, tone = "default" }: {
  selected: boolean;
  picture: ReactNode;
  children: ReactNode;
  onClick: () => void;
  tone?: string;
}) {
  return <button className={`category-card category-tone-${tone}${selected ? " selected" : ""}`} onClick={onClick}>
    {picture}{children}
  </button>;
}

export function CategoryPicture({ category }: { category: string }) {
  const image = categoryIllustration(category);
  return <span className="category-picture" aria-hidden="true"><img src={`/category-images/${image}.webp`} alt="" loading="lazy" decoding="async" /></span>;
}

export function FormField({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <label className={className}>{label}{children}</label>;
}

export function ItemPicture({ name, image, category = "", className = "" }: { name: string; image: string; category?: string; className?: string }) {
  const imageId = resolveItemImage(name, category, image);
  const extension = imageId === "toor_dal" ? "png" : "webp";
  return <span className={`item-picture ${className}`}><img src={`/item-images/${imageId}.${extension}`} alt={name} loading="lazy" decoding="async" /></span>;
}

export function ItemIdentity({ name, image, category = "", displayName }: { name: string; image: string; category?: string; displayName?: string }) {
  return <div className="item-name">
    <div className={`item-dot${category ? ` ${category}` : ""}`}><ItemPicture name={name} image={image} category={category} /></div>
    <strong>{displayName || name}</strong>
  </div>;
}

export function StorageLocationFilter({ locations, value, gu, onChange }: { locations: string[]; value: string; gu: boolean; onChange: (value: string) => void }) {
  return <label className="location-filter"><span>{gu ? "સંગ્રહ સ્થળ" : "Storage location"}</span><select value={value} onChange={(event) => onChange(event.target.value)}><option value="All locations">{gu ? "બધા સ્થળો" : "All locations"}</option>{locations.map((location) => <option key={location} value={location}>{location}</option>)}</select></label>;
}

export function StorageBreakdown({ locations }: { locations: Array<{ name: string; quantity: number; unit: string }> }) {
  return <div className="location-breakdown">{locations.map((location) => <span key={location.name}><span>{location.name}</span><strong>{location.quantity} {location.unit}</strong></span>)}</div>;
}

export function ActivityMark({ action }: { action: string }) {
  const kind = action === "receive" || action === "add" ? "receive" : action === "waste" ? "waste" : action === "adjust" ? "adjust" : "use";
  const icon = kind === "receive" ? "plus" : kind === "adjust" ? "history" : "arrow";
  return <div className={`activity-icon ${kind}`}><Icon name={icon} /></div>;
}

export function PanelHeader({ label, title, description, action }: { label: string; title: string; description: string; action?: ReactNode }) {
  return <div className="manager-panel-heading">
    <div><p className="eyebrow">{label}</p><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>
    {action}
  </div>;
}

export function RoleSelect({ gu, value, disabled = false, ariaLabel, onChange }: { gu: boolean; value: string; disabled?: boolean; ariaLabel: string; onChange: (value: string) => void }) {
  return <select className="app-select" aria-label={ariaLabel} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
    <option value="Kitchen team member">{gu ? "રસોડા ટીમ સભ્ય" : "Kitchen team member"}</option>
    <option value="Inventory keeper">{gu ? "ઇન્વેન્ટરી સંભાળનાર" : "Inventory keeper"}</option>
    {["Kitchen manager", "Inventory manager"].includes(value) && <option value={value}>{gu ? "ઇન્વેન્ટરી સંભાળનાર" : value}</option>}
  </select>;
}

export function MemberStatus({ status, gu, onClick, disabled = false }: { status: string; gu: boolean; onClick?: () => void; disabled?: boolean }) {
  const label = gu ? (status === "Active" ? "સક્રિય" : "નિષ્ક્રિય") : status;
  return onClick
    ? <button className={`manager-badge member-status ${status.toLowerCase()}`} disabled={disabled} onClick={onClick}>{label}</button>
    : <span className="manager-badge">{label}</span>;
}
