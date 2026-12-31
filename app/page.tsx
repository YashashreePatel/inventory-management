"use client";

import { useEffect, useMemo, useState } from "react";
import { ActionButton, ActivityMark, BrandLogo, CategoryCard, CategoryPicture, FormField, Icon, ItemIdentity, MemberStatus, PanelHeader, RoleSelect, StorageBreakdown, StorageLocationFilter } from "./components/ui";
import { AppSidebar } from "./components/app-sidebar";
import { StockModal, type NewItemDraft, type StockCategory, type StockItem, type StockModalMode } from "./components/stock-modal";
import { resolveItemImage } from "./lib/item-images";

type Item = StockItem;
type ManagerTab = "overview" | "inventory" | "activity" | "team";
type TeamMember = { rowId: number; name: string; email: string; role: string; status: string };
type ActivityItem = { timestamp: string; itemId: string; itemName: string; action: string; quantity: number; user: string; notes: string; unit: string };
type CategoryOption = StockCategory;
type OverviewData = { activityThisWeek: number; teamMembers: number; recentActivity: ActivityItem[]; categories: CategoryOption[] };
type ItemLocation = { name: string; quantity: number; unit: string; records: Item[] };
type InventoryGroup = { key: string; item: Item; quantity: number; minimum: number; locations: ItemLocation[] };

function groupInventoryItems(items: Item[]): InventoryGroup[] {
  const groups = new Map<string, InventoryGroup>();
  for (const item of items) {
    const key = [item.name, item.category, item.unit].map((value) => value.trim().toLowerCase()).join("::");
    let group = groups.get(key);
    if (!group) {
      group = { key, item, quantity: 0, minimum: item.minimum, locations: [] };
      groups.set(key, group);
    }
    group.quantity += item.quantity;
    group.minimum = Math.max(group.minimum, item.minimum);
    const locationKey = item.location.trim().toLowerCase();
    let location = group.locations.find((entry) => entry.name.trim().toLowerCase() === locationKey);
    if (!location) {
      location = { name: item.location, quantity: 0, unit: item.unit, records: [] };
      group.locations.push(location);
    }
    location.quantity += item.quantity;
    location.records.push(item);
  }
  return Array.from(groups.values());
}

const categoryList = [
  ["All", "All categories", "બધી કેટેગરી", "🍽️"], ["Rice", "Rice", "ચોખા", "🍚"], ["Flour", "Flour", "લોટ", "🌾"], ["Dals", "Dals and lentils", "દાળ અને કઠોળ", "🫘"], ["Dairy", "Dairy products", "ડેરી ઉત્પાદનો", "🥣"], ["Produce", "Vegetables", "શાકભાજી", "🥦"], ["Pasta", "Pasta and noodles", "પાસ્તા અને નૂડલ્સ", "🍝"], ["Condiments", "Condiments", "ચટણીઓ અને સોસ", "🧂"], ["Spices", "Indian spices", "ભારતીય મસાલા", "🌶️"], ["Global spices", "American, Italian and Mexican spices", "અમેરિકન, ઇટાલિયન અને મેક્સિકન મસાલા", "🫙"], ["Canned", "Canned foods", "ડબ્બાબંધ ખોરાક", "🥫"], ["Chutneys", "Chutneys", "ચટણીઓ", "🥭"], ["Supplies", "Kitchen supplies", "રસોડાનો સામાન", "🧤"]];

function categoryTone(label: string) {
  const name = label.toLowerCase();
  if (/rice|ચોખા/.test(name)) return "rice";
  if (/flour|grain|લોટ/.test(name)) return "flour";
  if (/dal|lentil|દાળ/.test(name)) return "dals";
  if (/dairy|ડેરી/.test(name)) return "dairy";
  if (/vegetable|produce|શાકભાજી/.test(name)) return "produce";
  if (/pasta|noodle/.test(name)) return "pasta";
  if (/condiment|ચટણી/.test(name)) return "condiments";
  if (/spice|મસાલા/.test(name)) return "spices";
  if (/canned|ડબ્બાબંધ/.test(name)) return "canned";
  if (/pickle|અથાણ/.test(name)) return "pickles";
  if (/chutney/.test(name)) return "chutneys";
  if (/supply|supplies|રસોડાનો/.test(name)) return "supplies";
  return "default";
}

function isRemovedCategory(name: string) {
  return name.trim().toLowerCase() === "pickles";
}

function categoryIdForItem(item: Pick<Item, "category" | "name">) {
  const category = item.category.trim().toLowerCase();
  const direct = categoryList.find(([id, label]) => id.toLowerCase() === category || label.toLowerCase() === category);
  if (direct) return direct[0];
  const text = `${item.name} ${item.category}`.toLowerCase();
  const rules: [string, RegExp][] = [
    ["Rice", /\b(rice|chawal)\b/], ["Flour", /\b(flour|atta|besan|maida)\b/], ["Dals", /\b(dal|lentil|rajma|pulse)\b/],
    ["Dairy", /\b(milk|yogurt|yoghurt|butter|paneer|cream|dairy)\b/], ["Produce", /\b(vegetable|produce|cilantro|coriander|tomato|onion|potato)\b/],
    ["Pasta", /\b(pasta|noodle|spaghetti|ramen)\b/], ["Condiments", /\b(condiment|oil|sauce|ketchup|mustard|mayonnaise)\b/],
    ["Spices", /\b(spice|masala|turmeric|cumin|paprika|oregano)\b/], ["Canned", /\b(canned|can of|canned food)\b/],
    ["Pickles", /\b(pickle|achar)\b/], ["Chutneys", /\b(chutney)\b/], ["Supplies", /\b(container|supply|supplies|foil|glove|napkin)\b/],
  ];
  return rules.find(([, pattern]) => pattern.test(text))?.[0] || item.category;
}

function categoryLabel(item: Pick<Item, "category" | "name">, gu: boolean) {
  const id = categoryIdForItem(item);
  const option = categoryList.find(([key]) => key === id);
  return option ? option[gu ? 2 : 1] : item.category;
}

function activityKind(action: string) {
  return action === "receive" || action === "add" ? "receive" : action === "waste" ? "waste" : action === "adjust" ? "adjust" : "use";
}

function activityAction(action: string, gu: boolean) {
  const labels: Record<string, [string, string]> = {
    receive: ["Received", "સ્ટોક ઉમેર્યો"], use: ["Used", "વપરાશ નોંધ્યો"], waste: ["Waste reported", "બગાડ નોંધ્યો"],
    adjust: ["Stock count adjusted", "સ્ટોક ગણતરી સુધારી"], add: ["Item added", "વસ્તુ ઉમેરી"],
  };
  const [en, gj] = labels[action] || labels.adjust;
  return gu ? gj : en;
}

function activityAmount(activity: ActivityItem) {
  const amount = activity.quantity;
  if (activity.action === "receive" || activity.action === "add") return `+${amount} ${activity.unit}`;
  if (activity.action === "adjust") return `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${Math.abs(amount)} ${activity.unit}`;
  return `−${amount} ${activity.unit}`;
}

function activityTime(timestamp: string, gu: boolean) {
  const normalized = timestamp.trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(?::(\d{2}))?$/, (_match, date: string, time: string, seconds?: string) => `${date}T${time}:${seconds || "00"}Z`);
  const date = new Date(normalized);
  if (!Number.isFinite(date.getTime())) return timestamp;
  return new Intl.DateTimeFormat(gu ? "gu-IN" : "en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function itemPicture(image: string | undefined, name = "", category = "") {
  return resolveItemImage(name, category, image || "");
}

function ManagerPanel({ tab, gu, groups, locations, locationFilter, onLocationFilter, lowStock, activity, activityThisWeek, onUpdate, onAddItem, onTab }: { tab: ManagerTab; gu: boolean; groups: InventoryGroup[]; locations: string[]; locationFilter: string; onLocationFilter: (value: string) => void; lowStock: number; activity: ActivityItem[]; activityThisWeek: number; onUpdate: (name?: string) => void; onAddItem: () => void; onTab: (tab: ManagerTab) => void }) {
  const titles: Record<ManagerTab, [string, string]> = {
    inventory: ["Inventory", "Manage all kitchen stock and minimum levels."],
    activity: ["Activity", "Review the latest stock changes made by the team."],
    overview: ["Overview", ""],
    team: ["Team members", ""],
  };
  const [title, subtitle] = titles[tab];
  const titleText = gu ? ({ inventory: "ઇન્વેન્ટરી", activity: "પ્રવૃત્તિ", overview: "ઝાંખી", team: "ટીમ સભ્યો" }[tab]) : title;
  const description = gu ? ({ inventory: "રસોડાના બધા સ્ટોક અને ન્યૂનતમ જથ્થાનું સંચાલન કરો.", activity: "ટીમ દ્વારા થયેલા તાજેતરના સ્ટોક ફેરફારો જુઓ.", overview: "", team: "કોણ આ ઇન્વેન્ટરી એપ વાપરી શકે તે સંચાલિત કરો." }[tab]) : subtitle;
  return <div className="manager-panel">
    <PanelHeader label={gu ? "વ્યવસ્થાપક વિસ્તાર" : "Manager area"} title={titleText} description={description} action={tab === "inventory" ? <div className="inventory-actions"><ActionButton variant="outline" className="compact" onClick={onAddItem}><Icon name="plus" />{gu ? "વસ્તુ / સ્થળ ઉમેરો" : "Add item / location"}</ActionButton><ActionButton onClick={() => onUpdate()}><Icon name="plus" />{gu ? "સ્ટોક અપડેટ કરો" : "Update stock"}</ActionButton></div> : undefined} />
    {tab === "inventory" && <div className="manager-card"><div className="manager-card-title"><h2>{gu ? "બધી વસ્તુઓ" : "All items"}</h2><span className="manager-badge">{groups.length} {gu ? "વસ્તુઓ" : "items"} · {lowStock} {gu ? "ઓછો સ્ટોક" : "low"}</span></div><div className="manager-inventory-toolbar"><StorageLocationFilter locations={locations} value={locationFilter} gu={gu} onChange={onLocationFilter} /></div><div className="manager-table">{groups.map((group) => { const item = group.item; const visibleLocations = locationFilter === "All locations" ? group.locations : group.locations.filter((location) => location.name === locationFilter); if (!visibleLocations.length) return null; const quantity = visibleLocations.reduce((total, location) => total + location.quantity, 0); const isLow = group.minimum > 0 && group.quantity <= group.minimum; return <div className="manager-row inventory-manager-row" key={group.key}><ItemIdentity name={item.name} displayName={gu && item.nameGujarati ? item.nameGujarati : item.name} image={item.image} category={categoryIdForItem(item).toLowerCase()} /><span>{gu ? categoryLabel(item, true) : item.category}</span><div className="manager-stock-total"><strong className={isLow ? "low" : ""}>{quantity} {item.unit}</strong><small>{group.minimum > 0 ? `Minimum ${group.minimum} ${item.unit}` : "Minimum not set"}</small></div><StorageBreakdown locations={visibleLocations} /><ActionButton variant="outline" className="compact" onClick={() => onUpdate(item.name)}>Update</ActionButton></div>; })}</div></div>}
    {tab === "activity" && <div className="manager-card"><div className="manager-card-title"><h2>{gu ? "તાજેતરની પ્રવૃત્તિ" : "Recent activity"}</h2><span className="manager-badge">{gu ? `${activityThisWeek} આ અઠવાડિયે` : `${activityThisWeek} ${activityThisWeek === 1 ? "update" : "updates"} this week`}</span></div>{activity.length ? activity.map((movement, index) => { const translatedName = groups.find((group) => group.item.name.toLowerCase() === movement.itemName.toLowerCase())?.item.nameGujarati; return <div className="manager-row activity-manager-row" key={`${movement.timestamp}-${movement.itemId}-${index}`}><ActivityMark action={movement.action} /><div><strong>{gu && translatedName ? translatedName : movement.itemName}</strong><span>{activityAction(movement.action, gu)} {activityAmount(movement)} · {movement.user}</span></div><time>{activityTime(movement.timestamp, gu)}</time></div>; }) : <p className="muted team-empty">{gu ? "હજુ કોઈ સ્ટોક પ્રવૃત્તિ નોંધાઈ નથી." : "No stock activity has been recorded yet."}</p>}</div>}
    <button className="back-to-overview" onClick={() => onTab("overview")}>← {gu ? "ઝાંખી પર પાછા જાઓ" : "Back to overview"}</button>
  </div>;
}

function TeamPanel({ gu, canManage }: { gu: boolean; canManage: boolean }) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", email: "", role: "Kitchen team member" });

  async function refreshMembers() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/team");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load team members.");
      setMembers(data.members || []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load team members.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refreshMembers(); }, []);

  async function updateMember(member: TeamMember, change: { role?: string; status?: string }) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rowId: member.rowId, ...change }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update this member.");
      setMembers((current) => current.map((row) => row.rowId === member.rowId ? { ...row, ...change } : row));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update this member.");
      await refreshMembers();
    } finally {
      setSaving(false);
    }
  }

  async function addMember(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not add this member.");
      setDraft({ name: "", email: "", role: "Kitchen team member" });
      setAdding(false);
      await refreshMembers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not add this member.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(member: TeamMember) {
    if (!window.confirm(gu ? `${member.name} ને ટીમમાંથી દૂર કરશો?` : `Remove ${member.name} from the team?`)) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/team?rowId=${member.rowId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove this member.");
      await refreshMembers();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove this member.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="manager-panel">
    <PanelHeader label={gu ? "વ્યવસ્થાપક વિસ્તાર" : "Manager area"} title={gu ? "ટીમ સભ્યો" : "Team members"} description={gu ? "સભ્યોની માહિતી Google Sheetમાં સાચવવામાં આવે છે." : "Member details are saved in your Google Sheet."} action={canManage && <ActionButton onClick={() => setAdding((open) => !open)}><Icon name="plus" />{adding ? (gu ? "રદ કરો" : "Cancel") : (gu ? "સભ્ય ઉમેરો" : "Add member")}</ActionButton>} />
    <div className="manager-card team-card">
      <div className="manager-card-title"><h2>{gu ? "ટીમ યાદી" : "Team list"}</h2><span className="manager-badge">{members.length} {gu ? (members.length === 1 ? "સભ્ય" : "સભ્યો") : (members.length === 1 ? "member" : "members")}</span></div>
      {canManage && adding && <form className="team-add-form" onSubmit={addMember}>
        <FormField label={gu ? "નામ" : "Name"}><input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></FormField>
        <FormField label={gu ? "ઈમેલ" : "Email"}><input required type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></FormField>
        <FormField label={gu ? "ભૂમિકા" : "Role"}><RoleSelect gu={gu} ariaLabel={gu ? "ભૂમિકા" : "Role"} value={draft.role} onChange={(role) => setDraft({ ...draft, role })} /></FormField>
        <ActionButton type="submit" disabled={saving}>{saving ? (gu ? "સાચવી રહ્યું છે…" : "Saving…") : (gu ? "સભ્ય ઉમેરો" : "Add member")}</ActionButton>
      </form>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!canManage && <p className="team-permission-note">{gu ? "ટીમ યાદીમાં ફેરફાર ફક્ત મુખ્ય ઇન્વેન્ટરી સંભાળનાર કરી શકે છે." : "Only the primary inventory manager can change the team list."}</p>}
      {loading ? <p className="muted team-empty">{gu ? "ટીમ યાદી લોડ થઈ રહી છે…" : "Loading team list…"}</p> : members.length === 0 ? <p className="muted team-empty">{gu ? "હજુ કોઈ સભ્ય ઉમેર્યો નથી." : "No team members yet. Add the first member above."}</p> : members.map((member) => <div className="manager-row team-manager-row" key={member.rowId}>
        <div className="user-avatar">{member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "?"}</div>
        <div className="team-member-identity"><strong>{member.name || member.email}</strong><span>{member.email}</span></div>
        {canManage ? <RoleSelect gu={gu} ariaLabel={gu ? `ભૂમિકા: ${member.name}` : `Role for ${member.name}`} value={member.role} disabled={saving} onChange={(role) => void updateMember(member, { role })} /> : <span>{gu ? (["Kitchen manager", "Inventory manager", "Inventory keeper"].includes(member.role) ? "ઇન્વેન્ટરી સંભાળનાર" : "રસોડા ટીમ સભ્ય") : member.role}</span>}
        <MemberStatus status={member.status} gu={gu} disabled={saving} onClick={canManage ? () => void updateMember(member, { status: member.status === "Active" ? "Inactive" : "Active" }) : undefined} />
        {canManage && <button className="row-action" disabled={saving} aria-label={gu ? `${member.name} દૂર કરો` : `Remove ${member.name}`} onClick={() => void removeMember(member)}>×</button>}
      </div>)}
    </div>
  </div>;
}

export default function Home() {
  const [language, setLanguage] = useState<"en" | "gu">("en");
  const [activeTab, setActiveTab] = useState<ManagerTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [managerName, setManagerName] = useState("Kitchen manager");
  const [canManageTeam, setCanManageTeam] = useState(false);
  const [overviewData, setOverviewData] = useState<OverviewData>({ activityThisWeek: 0, teamMembers: 0, recentActivity: [], categories: categoryList.slice(1).map(([id, english, gujarati, picture]) => ({ id, english, gujarati, picture })) });
  const [overviewError, setOverviewError] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");
  const [greeting, setGreeting] = useState("Good morning");
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [loginError, setLoginError] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All items" | "Low stock">("All items");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All locations");
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<StockModalMode>("count");
  const [countDrafts, setCountDrafts] = useState<Record<number, string>>({});
  const [countCategory, setCountCategory] = useState("All");
  const [countLocation, setCountLocation] = useState("All locations");
  const [countQuery, setCountQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [newItem, setNewItem] = useState<NewItemDraft>({ name: "", nameGujarati: "", category: "Rice", image: "rice_pile", quantity: 0, unit: "bags", minimum: 0, location: "Dry storage" });

  async function refreshOverview() {
    try {
      const response = await fetch("/api/overview", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load overview data.");
      setOverviewError(false);
      setOverviewData({
        activityThisWeek: Number(data.activityThisWeek) || 0,
        teamMembers: Number(data.teamMembers) || 0,
        recentActivity: Array.isArray(data.recentActivity) ? data.recentActivity : [],
        categories: Array.isArray(data.categories) && data.categories.length ? data.categories.filter((category: { name: string }) => !isRemovedCategory(category.name)).map((category: { sheetId: string; name: string; gujarati: string }) => {
          const fallback = categoryList.find(([, english]) => english.toLowerCase() === category.name.toLowerCase());
          return { id: fallback?.[0] || category.sheetId || category.name, english: category.name, gujarati: category.gujarati || category.name, picture: fallback?.[3] || "📦" };
        }) : categoryList.slice(1).map(([id, english, gujarati, picture]) => ({ id, english, gujarati, picture })),
      });
    } catch {
      setOverviewError(true);
    }
  }

  async function refreshInventory() {
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.rows)) return;
      const fromSheet: Item[] = data.rows.map((row: string[], index: number) => ({ id: index + 1, name: row[1] || "", nameGujarati: row[8] && row[8] !== "Loading..." ? row[8] : "", category: row[2] || "", image: itemPicture(row[3], row[1], row[2]), quantity: Number(row[4]) || 0, unit: row[5] || "items", minimum: Number(row[6]) || 0, location: row[7] || "Kitchen", updated: "From Google Sheet" })).filter((item: Item) => item.name);
      setItems(fromSheet);
    } catch {
      // Keep the last successfully loaded sheet values visible if a refresh fails.
    }
  }

  useEffect(() => {
    const now = new Date();
    setTodayLabel(new Intl.DateTimeFormat(language === "gu" ? "gu-IN" : "en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(now));
    const hour = now.getHours();
    setGreeting(language === "gu" ? (hour < 12 ? "સુપ્રભાત" : hour < 17 ? "શુભ બપોર" : "શુભ સાંજ") : (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"));
  }, [language]);

  useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get("authError");
    if (authError) {
      setLoginError(authError);
      window.history.replaceState({}, "", window.location.pathname);
    }
    fetch("/api/inventory").then((response) => {
      if (response.status === 403) setLoginError("not-allowed");
      else if (response.status >= 500) setLoginError("team-unavailable");
      setAuthenticated(response.ok);
    }).catch(() => setAuthenticated(false));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    fetch("/api/auth/me").then((response) => response.ok ? response.json() : null).then((profile) => {
      if (profile?.name) setManagerName(profile.name);
      setCanManageTeam(profile?.canManageTeam === true);
    }).catch(() => undefined);
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated || activeTab !== "overview") return;
    void refreshInventory();
    void refreshOverview();
  }, [authenticated, activeTab]);

  function signOut() {
    window.localStorage.removeItem("baps-kitchen-session");
    setAuthenticated(false);
  }

  const allInventoryGroups = useMemo(() => groupInventoryItems(items), [items]);
  const locations = useMemo(() => Array.from(new Set(items.map((item) => item.location.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [items]);
  const lowStock = allInventoryGroups.filter((group) => group.minimum > 0 && group.quantity <= group.minimum).length;
  const countChanged = items.filter((item) => countDrafts[item.id] !== undefined && countDrafts[item.id].trim() !== "" && Number(countDrafts[item.id]) !== item.quantity).length;
  const countVisibleItems = items.filter((item) => (countCategory === "All" || item.category === countCategory) && (countLocation === "All locations" || item.location === countLocation) && `${item.name} ${item.nameGujarati}`.toLowerCase().includes(countQuery.trim().toLowerCase()));
  const gu = language === "gu";
  function displayCategory(item: Item) {
    const canonical = categoryIdForItem(item);
    const category = overviewData.categories.find((option) => option.id === canonical || option.english.toLowerCase() === item.category.toLowerCase());
    return category ? (gu ? category.gujarati : category.english) : categoryLabel(item, gu);
  }
  const filteredGroups = useMemo(() => allInventoryGroups.flatMap((group) => {
    const item = group.item;
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery = `${item.name} ${item.nameGujarati}`.toLowerCase().includes(normalizedQuery) || item.category.toLowerCase().includes(normalizedQuery) || categoryLabel(item, false).toLowerCase().includes(normalizedQuery);
    const matchesCategory = selectedCategory === "All" || categoryIdForItem(item) === selectedCategory || overviewData.categories.some((category) => category.id === selectedCategory && category.english.toLowerCase() === item.category.toLowerCase());
    if (!matchesQuery || !matchesCategory || (filter === "Low stock" && (group.minimum <= 0 || group.quantity > group.minimum))) return [];
    const visibleLocations = group.locations.filter((location) => locationFilter === "All locations" || location.name === locationFilter);
    if (!visibleLocations.length) return [];
    return [{ ...group, locations: visibleLocations, visibleQuantity: visibleLocations.reduce((total, location) => total + location.quantity, 0) }];
  }), [allInventoryGroups, query, filter, selectedCategory, overviewData.categories, locationFilter]);

  async function submitMovement(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: modalMode === "count"
          ? JSON.stringify({ kind: "stockCount", updates: items.filter((item) => countDrafts[item.id] !== undefined && countDrafts[item.id].trim() !== "" && Number(countDrafts[item.id]) !== item.quantity).map((item) => ({ itemId: item.id, quantity: Number(countDrafts[item.id]) })) })
          : JSON.stringify({ kind: "newItem", item: newItem }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save to Google Sheets.");
      if (modalMode === "count") {
        const updatedQuantities = new Map<number, number>(data.updates.map((update: { itemId: number; quantity: number }) => [update.itemId, update.quantity]));
        setItems((current) => current.map((item) => updatedQuantities.has(item.id) ? { ...item, quantity: updatedQuantities.get(item.id)!, updated: "Just now" } : item));
      } else {
        setItems((current) => [...current, { ...data.item, updated: "Just now" }]);
        setSelectedCategory("All");
        setNewItem({ name: "", nameGujarati: "", category: "Rice", image: "rice_pile", quantity: 0, unit: "bags", minimum: 0, location: "Dry storage" });
      }
      await refreshOverview();
      setShowModal(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save to Google Sheets.");
    } finally {
      setSaving(false);
    }
  }

  function openCount(itemName?: string) {
    setCountDrafts(Object.fromEntries(items.map((item) => [item.id, String(item.quantity)])));
    setCountCategory("All");
    setCountLocation("All locations");
    setCountQuery(itemName || "");
    setModalMode("count");
    setSaveError("");
    setShowModal(true);
  }

  function openNewItem() {
    setModalMode("newItem");
    setSaveError("");
    setShowModal(true);
  }

  if (authenticated === null) return <div className="auth-loading" />;
  if (!authenticated) return (
    <main className="login-shell"><section className="login-card">
      <div className="login-brand"><BrandLogo title={gu ? "BAPS રસોડું" : "BAPS Kitchen"} subtitle={gu ? "ઇન્વેન્ટરી સિસ્ટમ" : "Inventory system"} /></div>
      <div className="login-copy"><p className="eyebrow">{gu ? "ફરી સ્વાગત છે" : "Welcome back"}</p><h1>{gu ? "તમારા રસોડામાં પ્રવેશ કરો" : "Sign in to your kitchen"}</h1><p className="muted">{gu ? "તમારી રસોડાની ટીમ સાથે સ્ટોક સંભાળો." : "Manage shared inventory with your kitchen team."}</p></div>
      <ActionButton className="full" onClick={() => { window.location.href = "/api/auth/google"; }}>{gu ? "Google સાથે પ્રવેશ કરો" : "Continue with Google"}</ActionButton>
      {loginError && <p className="form-error login-error" role="alert">{gu ? (loginError === "not-allowed" ? "આ Google ઈમેલ રસોડાની ટીમ યાદીમાં નથી અથવા નિષ્ક્રિય છે. મેનેજરને Google Sheetમાં તમારું નામ અને ઈમેલ ઉમેરવા કહો." : loginError === "team-not-ready" ? "ટીમની Google Sheet ઉપલબ્ધ નથી. મેનેજરને Team ટેબ અને ઈમેલ યાદી તપાસવા કહો." : "ટીમની Google Sheet તપાસી શકાઈ નથી. થોડા સમય પછી ફરી પ્રયાસ કરો.") : (loginError === "not-allowed" ? "This Google email is not on the active kitchen team list. Ask the manager to add your name and email to the Google Sheet." : loginError === "team-not-ready" ? "The team list is not ready. Ask the manager to check the Team tab and email list in Google Sheets." : "Could not check the team list in Google Sheets. Please try again shortly.")}</p>}
    </section></main>
  );

  return (
    <><main className="app-shell">
      <AppSidebar
        activeTab={activeTab}
        gu={gu}
        managerName={managerName}
        lowStock={lowStock}
        menuOpen={mobileMenuOpen}
        onTab={(tab) => { setActiveTab(tab); setMobileMenuOpen(false); }}
        onLanguage={() => setLanguage(gu ? "en" : "gu")}
        onSignOut={signOut}
        onMenu={() => setMobileMenuOpen((open) => !open)}
      />

      <section className="content">
        {activeTab === "overview" ? <div className="page-wrap">
          <div className="page-heading"><div><p className="eyebrow">{todayLabel}</p><h1>{greeting}, {managerName.split(" ")[0]}</h1><p className="muted">{gu ? "આજે તમારા રસોડામાં શું થઈ રહ્યું છે તે અહીં જુઓ." : "Here&apos;s what&apos;s happening in your kitchen today."}</p></div><ActionButton onClick={() => openCount()}><Icon name="plus" />{gu ? "સ્ટોક અપડેટ કરો" : "Update stock"}</ActionButton></div>

          {overviewError && <p className="overview-data-error" role="status">{gu ? "Google Sheetમાંથી ઝાંખીની માહિતી લોડ થઈ શકી નથી. ફરી લોડ કરવા Overview ખોલો." : "Overview data could not be loaded from Google Sheets. Reopen Overview to retry."}</p>}

        <div className="section-heading"><div><h2>{gu ? "ઇન્વેન્ટરીની ઝાંખી" : "Inventory overview"}</h2><p className="muted">{gu ? "પહેલા કેટેગરી પસંદ કરો, પછી વસ્તુ પસંદ કરો." : "Choose a category first, then select an item."}</p></div><div className="section-actions"><ActionButton variant="outline" className="compact" onClick={openNewItem}><Icon name="plus" />{gu ? "વસ્તુ / સ્થળ ઉમેરો" : "Add item / location"}</ActionButton><ActionButton variant="text" onClick={() => setActiveTab("inventory")}>{gu ? "બધી ઇન્વેન્ટરી જુઓ" : "View all inventory"} <Icon name="arrow" /></ActionButton></div></div>
        <div className="category-grid"><CategoryCard tone="all" selected={selectedCategory === "All"} picture={<CategoryPicture category="all" />} onClick={() => { setSelectedCategory("All"); setFilter("All items"); }}>{gu ? "બધી કેટેગરી" : "All categories"}</CategoryCard>{overviewData.categories.map((category) => <CategoryCard key={category.id} tone={categoryTone(category.english)} selected={selectedCategory === category.id} picture={<CategoryPicture category={category.english} />} onClick={() => { setSelectedCategory(category.id); setFilter("All items"); }}>{gu ? category.gujarati : category.english}</CategoryCard>)}</div>
          <div className="inventory-card"><div className="toolbar"><div className="search-box"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search items..." /></div><StorageLocationFilter locations={locations} value={locationFilter} gu={gu} onChange={setLocationFilter} /><div className="filter-tabs"><button className={filter === "All items" ? "selected" : ""} onClick={() => setFilter("All items")}>All items <span>{allInventoryGroups.length}</span></button><button className={filter === "Low stock" ? "selected" : ""} onClick={() => setFilter("Low stock")}>Low stock <span className="low-count">{lowStock}</span></button></div></div><div className="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>In stock</th><th>Storage breakdown</th><th>Last updated</th><th /></tr></thead><tbody>{filteredGroups.map((group) => { const item = group.item; const isLow = group.minimum > 0 && group.quantity <= group.minimum; return <tr key={group.key}><td><ItemIdentity name={item.name} displayName={gu && item.nameGujarati ? item.nameGujarati : item.name} image={item.image} category={categoryIdForItem(item).toLowerCase()} /></td><td><span className="category-pill">{displayCategory(item)}</span></td><td><div className="stock"><strong className={isLow ? "low" : ""}>{group.visibleQuantity} {item.unit}</strong>{isLow && <span className="low-pill">Low stock</span>}</div></td><td><StorageBreakdown locations={group.locations} /></td><td className="muted">{item.updated}</td><td><button className="row-action" aria-label={`${gu ? "સ્ટોક અપડેટ કરો" : "Update stock for"} ${gu && item.nameGujarati ? item.nameGujarati : item.name}`} onClick={() => openCount(item.name)}>•••</button></td></tr>})}</tbody></table>{filteredGroups.length === 0 && <div className="empty-state">No items match your search.</div>}</div></div>

        </div> : activeTab === "team" ? <TeamPanel gu={gu} canManage={canManageTeam} /> : <ManagerPanel tab={activeTab} gu={gu} groups={allInventoryGroups} locations={locations} locationFilter={locationFilter} onLocationFilter={setLocationFilter} lowStock={lowStock} activity={overviewData.recentActivity} activityThisWeek={overviewData.activityThisWeek} onUpdate={openCount} onAddItem={openNewItem} onTab={setActiveTab} />}
      </section>

      {showModal && <StockModal
        mode={modalMode}
        gu={gu}
        items={items}
        visibleItems={countVisibleItems}
        locations={locations}
        categories={overviewData.categories}
        countDrafts={countDrafts}
        countQuery={countQuery}
        countCategory={countCategory}
        countLocation={countLocation}
        countChanged={countChanged}
        saving={saving}
        saveError={saveError}
        newItem={newItem}
        onSubmit={submitMovement}
        onClose={() => !saving && setShowModal(false)}
        onCountQuery={setCountQuery}
        onCountCategory={setCountCategory}
        onCountLocation={setCountLocation}
        onCountValue={(id, value) => setCountDrafts((current) => ({ ...current, [id]: value }))}
        onNewItemChange={(key, value) => setNewItem((current) => ({ ...current, [key]: value }))}
        onOpenCount={openCount}
      />}
    </main></>
  );
}
