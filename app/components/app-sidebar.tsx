import { Fragment } from "react";
import { BrandLogo, Icon, LanguageSwitch } from "./ui";

export type AppTab = "overview" | "inventory" | "activity" | "team";

const navigation: { tab: AppTab; icon: "grid" | "box" | "history" | "users"; en: string; gu: string; group: "workspace" | "manage" }[] = [
  { tab: "overview", icon: "grid", en: "Overview", gu: "ઝાંખી", group: "workspace" },
  { tab: "inventory", icon: "box", en: "Inventory", gu: "ઇન્વેન્ટરી", group: "workspace" },
  { tab: "activity", icon: "history", en: "Activity", gu: "પ્રવૃત્તિ", group: "workspace" },
  { tab: "team", icon: "users", en: "Team members", gu: "ટીમ સભ્યો", group: "manage" },
];

const navigationGroups = [
  { id: "workspace", en: "Workspace", gu: "કાર્યસ્થળ" },
  { id: "manage", en: "Manage", gu: "વ્યવસ્થાપન" },
] as const;

export function AppSidebar({
  activeTab,
  gu,
  managerName,
  lowStock,
  menuOpen,
  onTab,
  onLanguage,
  onSignOut,
  onMenu,
}: {
  activeTab: AppTab;
  gu: boolean;
  managerName: string;
  lowStock: number;
  menuOpen: boolean;
  onTab: (tab: AppTab) => void;
  onLanguage: () => void;
  onSignOut: () => void;
  onMenu: () => void;
}) {
  const initials = managerName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return <aside className={`sidebar${menuOpen ? " mobile-open" : ""}`}>
    <div className="brand"><BrandLogo /></div>
    <button className="mobile-menu-button" onClick={onMenu} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>{menuOpen ? "×" : "☰"}</button>
    <nav aria-label={gu ? "મુખ્ય મેનુ" : "Main menu"}>
      {navigationGroups.map((group, index) => <Fragment key={group.id}>
        <p className={`nav-label${index ? " space" : ""}`}>{gu ? group.gu : group.en}</p>
        {navigation.filter((item) => item.group === group.id).map((item) => <NavItem key={item.tab} tab={item.tab} icon={item.icon} en={item.en} guLabel={item.gu} active={activeTab === item.tab} isGujarati={gu} lowStock={lowStock} onSelect={() => onTab(item.tab)} />)}
      </Fragment>)}
    </nav>
    <div className="language-control"><LanguageSwitch gu={gu} onToggle={onLanguage} /></div>
    <button className="sidebar-bottom" onClick={onSignOut}>
      <div className="user-avatar">{initials}</div>
      <div><strong>{managerName}</strong><span>{gu ? "રસોડા વ્યવસ્થાપક · બહાર નીકળો" : "Kitchen manager · Sign out"}</span></div>
      <span className="more" aria-hidden="true">•••</span>
    </button>
  </aside>;
}

function NavItem({ tab, icon, en, guLabel, active, isGujarati, lowStock, onSelect }: {
  tab: AppTab;
  icon: "grid" | "box" | "history" | "users";
  en: string;
  guLabel: string;
  active: boolean;
  isGujarati: boolean;
  lowStock: number;
  onSelect: () => void;
}) {
  return <button className={active ? "active" : ""} onClick={onSelect} aria-current={active ? "page" : undefined}>
    <Icon name={icon} />{isGujarati ? guLabel : en}{tab === "inventory" && <em>{lowStock}</em>}
  </button>;
}
