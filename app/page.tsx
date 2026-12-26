"use client";

import { useEffect, useMemo, useState } from "react";

type Category = "Rice" | "Flour" | "Dals" | "Dairy" | "Produce" | "Condiments" | "Supplies";
type Item = {
  id: number;
  name: string;
  category: Category;
  image: string;
  quantity: number;
  unit: string;
  minimum: number;
  location: string;
  updated: string;
};

const initialItems: Item[] = [
  { id: 1, name: "Basmati rice", image: "🍚", category: "Rice", quantity: 18, unit: "bags", minimum: 10, location: "Dry storage", updated: "Today, 9:42 AM" },
  { id: 2, name: "Toor dal", image: "🫘", category: "Dals", quantity: 7, unit: "bags", minimum: 8, location: "Dry storage", updated: "Today, 9:18 AM" },
  { id: 3, name: "All-purpose flour", image: "🌾", category: "Flour", quantity: 14, unit: "bags", minimum: 6, location: "Dry storage", updated: "Yesterday" },
  { id: 4, name: "Fresh cilantro", image: "🌿", category: "Produce", quantity: 32, unit: "bunches", minimum: 15, location: "Walk-in cooler", updated: "Today, 8:55 AM" },
  { id: 5, name: "Yogurt", image: "🥣", category: "Dairy", quantity: 9, unit: "cases", minimum: 10, location: "Walk-in cooler", updated: "Today, 8:21 AM" },
  { id: 6, name: "Mixed vegetables", image: "🥦", category: "Produce", quantity: 22, unit: "cases", minimum: 12, location: "Freezer 1", updated: "Yesterday" },
  { id: 7, name: "Cooking oil", image: "🫗", category: "Condiments", quantity: 11, unit: "jugs", minimum: 6, location: "Dry storage", updated: "Mon, Dec 14" },
  { id: 8, name: "Takeout containers", image: "🥡", category: "Supplies", quantity: 4, unit: "boxes", minimum: 8, location: "Supply room", updated: "Mon, Dec 14" },
];

const movements = [
  { name: "Basmati rice", action: "Received", amount: "+6 bags", person: "Mihir P.", time: "Today, 9:42 AM", kind: "receive" },
  { name: "Fresh cilantro", action: "Used", amount: "−8 bunches", person: "Rita S.", time: "Today, 8:55 AM", kind: "use" },
  { name: "Yogurt", action: "Adjusted", amount: "−2 cases", person: "Jay P.", time: "Today, 8:21 AM", kind: "adjust" },
  { name: "Toor dal", action: "Used", amount: "−1 bag", person: "Mihir P.", time: "Today, 8:04 AM", kind: "use" },
];

const categoryList = [
  ["All", "All categories", "બધી કેટેગરી", "🍽️"], ["Rice", "Rice", "ચોખા", "🍚"], ["Flour", "Flour", "લોટ", "🌾"], ["Dals", "Dals and lentils", "દાળ અને કઠોળ", "🫘"], ["Dairy", "Dairy products", "ડેરી ઉત્પાદનો", "🥣"], ["Produce", "Vegetables", "શાકભાજી", "🥦"], ["Pasta", "Pasta and noodles", "પાસ્તા અને નૂડલ્સ", "🍝"], ["Condiments", "Condiments", "ચટણીઓ અને સોસ", "🧂"], ["Spices", "Indian spices", "ભારતીય મસાલા", "🌶️"], ["Global spices", "American, Italian and Mexican spices", "અમેરિકન, ઇટાલિયન અને મેક્સિકન મસાલા", "🫙"], ["Canned", "Canned foods", "ડબ્બાબંધ ખોરાક", "🥫"], ["Pickles", "Pickles", "અથાણાં", "🥒"], ["Chutneys", "Chutneys", "ચટણીઓ", "🥭"], ["Supplies", "Kitchen supplies", "રસોડાનો સામાન", "🧤"]];

function Icon({ name }: { name: "grid" | "box" | "history" | "users" | "settings" | "search" | "plus" | "arrow" | "bell" }) {
  const paths: Record<string, string> = {
    grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    box: "m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10",
    history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2",
    users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7a4 4 0 0 1 0 7.75M22 21v-2a4 4 0 0 0-3-3.87",
    settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM19.4 15a1.8 1.8 0 0 0 .36 1.98l.06.06-1.5 1.5-.06-.06a1.8 1.8 0 0 0-1.98-.36 1.8 1.8 0 0 0-1.1 1.65V20h-2v-.23a1.8 1.8 0 0 0-1.1-1.65 1.8 1.8 0 0 0-1.98.36l-.06.06-1.5-1.5.06-.06A1.8 1.8 0 0 0 8.96 15a1.8 1.8 0 0 0-1.65-1.1H7v-2h.31A1.8 1.8 0 0 0 8.96 10a1.8 1.8 0 0 0-.36-1.98l-.06-.06 1.5-1.5.06.06a1.8 1.8 0 0 0 1.98.36A1.8 1.8 0 0 0 13.18 5.2V5h2v.2a1.8 1.8 0 0 0 1.1 1.66 1.8 1.8 0 0 0 1.98-.36l.06-.06 1.5 1.5-.06.06A1.8 1.8 0 0 0 19.4 10c.27.66.91 1.1 1.62 1.1h.28v2h-.28A1.8 1.8 0 0 0 19.4 15Z",
    search: "m21 21-4.35-4.35M10.8 18a7.2 7.2 0 1 1 0-14.4 7.2 7.2 0 0 1 0 14.4Z",
    plus: "M12 5v14M5 12h14",
    arrow: "M5 12h14M13 6l6 6-6 6",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function Home() {
  const [language, setLanguage] = useState<"en" | "gu">("en");
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All items" | "Low stock">("All items");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedId, setSelectedId] = useState(1);
  const [amount, setAmount] = useState(1);
  const [movementType, setMovementType] = useState<"receive" | "use">("receive");

  useEffect(() => {
    setAuthenticated(window.localStorage.getItem("baps-kitchen-session") === "demo-user");
  }, []);

  function signIn(event: React.FormEvent) {
    event.preventDefault();
    if (email.trim().toLowerCase() === "manager@baps.org" && password === "baps123") {
      window.localStorage.setItem("baps-kitchen-session", "demo-user");
      setAuthenticated(true);
      setLoginError("");
    } else setLoginError("Use the demo account shown below.");
  }

  function signOut() {
    window.localStorage.removeItem("baps-kitchen-session");
    setAuthenticated(false);
  }

  const lowStock = items.filter((item) => item.quantity <= item.minimum).length;
  const gu = language === "gu";
  const filteredItems = useMemo(() => items.filter((item) => {
    const matchesQuery = item.name.toLowerCase().includes(query.toLowerCase()) || item.category.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesQuery && matchesCategory && (filter === "All items" || item.quantity <= item.minimum);
  }), [items, query, filter, selectedCategory]);

  function submitMovement(event: React.FormEvent) {
    event.preventDefault();
    setItems((current) => current.map((item) => item.id === selectedId ? { ...item, quantity: Math.max(0, item.quantity + (movementType === "receive" ? amount : -amount)), updated: "Just now" } : item));
    setShowModal(false);
    setAmount(1);
  }

  if (authenticated === null) return <div className="auth-loading" />;
  if (!authenticated) return (
    <main className="login-shell"><section className="login-card">
      <div className="login-brand"><div className="brand-mark">B</div><div><strong>{gu ? "BAPS રસોડું" : "BAPS Kitchen"}</strong><span>{gu ? "ઇન્વેન્ટરી સિસ્ટમ" : "Inventory system"}</span></div></div>
      <div className="login-copy"><p className="eyebrow">{gu ? "ફરી સ્વાગત છે" : "Welcome back"}</p><h1>{gu ? "તમારા રસોડામાં પ્રવેશ કરો" : "Sign in to your kitchen"}</h1><p className="muted">{gu ? "તમારી રસોડાની ટીમ સાથે સ્ટોક સંભાળો." : "Manage shared inventory with your kitchen team."}</p></div>
      <form onSubmit={signIn} className="login-form"><label>{gu ? "ઇમેઇલ સરનામું" : "Email address"}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@baps.org" required /></label><label>{gu ? "પાસવર્ડ" : "Password"}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={gu ? "પાસવર્ડ લખો" : "Enter your password"} required /></label>{loginError && <p className="login-error">{loginError}</p>}<button className="primary-button full" type="submit">{gu ? "પ્રવેશ કરો" : "Sign in"}</button></form>
      <div className="demo-account"><strong>{gu ? "ડેમો એકાઉન્ટ" : "Demo account"}</strong><span>manager@baps.org</span><span>{gu ? "પાસવર્ડ: baps123" : "Password: baps123"}</span></div>
    </section></main>
  );

  return (
    <><style jsx global>{`.quick-actions{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:27px}.quick-action{display:flex;align-items:center;gap:11px;text-align:left;background:white;border:1px solid #e6e9e7;border-radius:10px;padding:13px 14px;min-height:72px}.quick-action>span:nth-child(2){display:flex;flex-direction:column;gap:3px;flex:1}.quick-action strong{font-size:12px}.quick-action small{font-size:10px;color:#929b99}.quick-action svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.quick-picture{width:38px;height:38px;border-radius:9px;display:grid;place-items:center;font-size:21px;background:#eaf4ee}.quick-action.use .quick-picture{background:#fff0d9}.quick-action.waste .quick-picture{background:#f6e9e9}.quick-action.stock .quick-picture{background:#e9f0fc}.quick-action.receive{color:#206d53}.quick-action.use{color:#8b5e22}.quick-action.waste{color:#a6534d}.quick-action.stock{color:#4d719d}@media(max-width:650px){.quick-actions{grid-template-columns:repeat(2,1fr);gap:10px;margin-top:24px}.quick-action{min-height:92px;padding:13px;align-items:flex-start;flex-wrap:wrap}.quick-action .quick-picture{width:42px;height:42px}.quick-action svg{margin-left:auto}.quick-action>span:nth-child(2){flex-basis:calc(100% - 53px);padding-top:2px}.quick-action strong{font-size:13px}.quick-action small{font-size:10px}}`}</style><main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">B</div><div><strong>BAPS Kitchen</strong><span>Inventory system</span></div></div>
        <nav><p className="nav-label">{gu ? "કાર્યસ્થળ" : "Workspace"}</p><a className="active"><Icon name="grid" />{gu ? "ઝાંખી" : "Overview"}</a><a><Icon name="box" />{gu ? "ઇન્વેન્ટરી" : "Inventory"} <em>{lowStock}</em></a><a><Icon name="history" />{gu ? "પ્રવૃત્તિ" : "Activity"}</a><p className="nav-label space">{gu ? "વ્યવસ્થાપન" : "Manage"}</p><a><Icon name="users" />{gu ? "ટીમ સભ્યો" : "Team members"}</a><a><Icon name="settings" />{gu ? "સેટિંગ્સ" : "Settings"}</a></nav>
        <button className="sidebar-bottom" onClick={signOut}><div className="user-avatar">MP</div><div><strong>Mihir Patel</strong><span>Kitchen manager · Sign out</span></div><span className="more">•••</span></button>
      </aside>

      <section className="content">
        <header className="topbar"><div className="mobile-brand"><div className="brand-mark">B</div><strong>{gu ? "BAPS રસોડું" : "BAPS Kitchen"}</strong></div><div className="top-actions"><button className="language-toggle" onClick={() => setLanguage(gu ? "en" : "gu")} aria-label="Change language"><span className={!gu ? "language-selected" : ""}>English</span><span className={gu ? "language-selected" : ""}>ગુજરાતી</span></button><button className="icon-button"><Icon name="bell" /><span className="notification-dot" /></button><div className="top-avatar">MP</div></div></header>
        <div className="page-wrap">
          <div className="page-heading"><div><p className="eyebrow">{gu ? "મંગળવાર, 15 ડિસેમ્બર, 2026" : "Tuesday, December 15, 2026"}</p><h1>{gu ? "સુપ્રભાત, મિહિર" : "Good morning, Mihir"}</h1><p className="muted">{gu ? "આજે તમારા રસોડામાં શું થઈ રહ્યું છે તે અહીં જુઓ." : "Here&apos;s what&apos;s happening in your kitchen today."}</p></div><button className="primary-button" onClick={() => setShowModal(true)}><Icon name="plus" />{gu ? "સ્ટોક અપડેટ કરો" : "Update stock"}</button></div>

          <div className="quick-actions"><button className="quick-action receive" onClick={() => { setMovementType("receive"); setShowModal(true); }}><span className="quick-picture">📦</span><span><strong>{gu ? "સ્ટોક ઉમેરો" : "Add stock"}</strong><small>{gu ? "નવો આવેલો સામાન ઉમેરો" : "Add items that arrived"}</small></span><Icon name="arrow" /></button><button className="quick-action use" onClick={() => { setMovementType("use"); setShowModal(true); }}><span className="quick-picture">🍲</span><span><strong>{gu ? "વપરાશ નોંધો" : "Record use"}</strong><small>{gu ? "રસોડામાં વપરાયેલો સામાન નોંધો" : "Record kitchen usage"}</small></span><Icon name="arrow" /></button><button className="quick-action waste" onClick={() => { setMovementType("use"); setShowModal(true); }}><span className="quick-picture">🗑️</span><span><strong>{gu ? "બગાડ નોંધો" : "Report waste"}</strong><small>{gu ? "બગડેલો અથવા ફેંકેલો સામાન નોંધો" : "Record spoiled items"}</small></span><Icon name="arrow" /></button><button className="quick-action stock" onClick={() => document.querySelector(".inventory-card")?.scrollIntoView({ behavior: "smooth" })}><span className="quick-picture">📋</span><span><strong>{gu ? "સ્ટોક જુઓ" : "View stock"}</strong><small>{gu ? "હાલમાં કેટલો સામાન છે તે જુઓ" : "See what we have"}</small></span><Icon name="arrow" /></button></div>

          <div className="stat-grid"><div className="stat-card"><div className="stat-top"><span>{gu ? "કુલ વસ્તુઓ" : "Total items"}</span><div className="stat-icon green"><Icon name="box" /></div></div><strong>{items.length}</strong><small><b className="up">↑ 2</b> {gu ? "ગયા મહિના કરતાં" : "from last month"}</small></div><div className="stat-card"><div className="stat-top"><span>{gu ? "ઓછો સ્ટોક" : "Low stock"}</span><div className="stat-icon amber">!</div></div><strong>{lowStock}</strong><small className="warning-text">{gu ? "ધ્યાન આપવાની જરૂર" : "Items need attention"}</small></div><div className="stat-card"><div className="stat-top"><span>{gu ? "આ અઠવાડિયાની પ્રવૃત્તિ" : "Activity this week"}</span><div className="stat-icon blue"><Icon name="history" /></div></div><strong>42</strong><small><b className="up">↑ 18%</b> {gu ? "ગયા અઠવાડિયા કરતાં" : "from last week"}</small></div><div className="stat-card"><div className="stat-top"><span>{gu ? "ટીમ સભ્યો" : "Team members"}</span><div className="stat-icon purple"><Icon name="users" /></div></div><strong>8</strong><small>{gu ? "2 સ્થળોએ" : "Across 2 locations"}</small></div></div>

        <div className="section-heading"><div><h2>{gu ? "ઇન્વેન્ટરીની ઝાંખી" : "Inventory overview"}</h2><p className="muted">{gu ? "પહેલા કેટેગરી પસંદ કરો, પછી વસ્તુ પસંદ કરો." : "Choose a category first, then select an item."}</p></div><button className="text-button">{gu ? "બધી ઇન્વેન્ટરી જુઓ" : "View all inventory"} <Icon name="arrow" /></button></div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(90px,1fr))",gap:9,overflowX:"auto",paddingBottom:4}}>{categoryList.map(([id,en,gj,emoji]) => <button key={id} onClick={() => { setSelectedCategory(id); setFilter("All items"); }} style={{minWidth:90,padding:"11px 7px",borderRadius:9,border:selectedCategory===id?"2px solid #146b50":"1px solid #e6e9e7",background:selectedCategory===id?"#e8f4ee":"#fff",color:selectedCategory===id?"#146b50":"#53625d",fontWeight:600,fontSize:11}}><span style={{display:"block",fontSize:22,marginBottom:6}}>{emoji}</span>{gu?gj:en}</button>)}</div>
          <div className="inventory-card"><div className="toolbar"><div className="search-box"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search items..." /></div><div className="filter-tabs"><button className={filter === "All items" ? "selected" : ""} onClick={() => setFilter("All items")}>All items <span>{items.length}</span></button><button className={filter === "Low stock" ? "selected" : ""} onClick={() => setFilter("Low stock")}>Low stock <span className="low-count">{lowStock}</span></button></div></div><div className="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>In stock</th><th>Storage location</th><th>Last updated</th><th /></tr></thead><tbody>{filteredItems.map((item) => { const isLow = item.quantity <= item.minimum; return <tr key={item.id}><td><div className="item-name"><div className={`item-dot ${item.category.toLowerCase().replace(" ", "-")}`}>{item.image}</div> <strong>{item.name}</strong></div></td><td><span className="category-pill">{item.category}</span></td><td><div className="stock"><strong className={isLow ? "low" : ""}>{item.quantity} {item.unit}</strong>{isLow && <span className="low-pill">Low stock</span>}</div></td><td className="muted">{item.location}</td><td className="muted">{item.updated}</td><td><button className="row-action" onClick={() => { setSelectedId(item.id); setShowModal(true); }}>•••</button></td></tr>})}</tbody></table>{filteredItems.length === 0 && <div className="empty-state">No items match your search.</div>}</div></div>

          <div className="bottom-grid"><div className="activity-card"><div className="card-heading"><div><h2>Recent activity</h2><p className="muted">Latest stock movements by your team.</p></div><button className="text-button">See all <Icon name="arrow" /></button></div>{movements.map((movement) => <div className="activity-row" key={`${movement.name}-${movement.time}`}><div className={`activity-icon ${movement.kind}`}><Icon name={movement.kind === "receive" ? "plus" : movement.kind === "use" ? "arrow" : "history"} /></div><div className="activity-detail"><strong>{movement.name}</strong><span>{movement.action} <b>{movement.amount}</b> · {movement.person}</span></div><time>{movement.time}</time></div>)}</div><div className="attention-card"><div className="attention-header"><div className="stat-icon amber">!</div><div><h2>Needs attention</h2><p className="muted">Items below their minimum level.</p></div></div>{items.filter((item) => item.quantity <= item.minimum).slice(0, 3).map((item) => <div className="attention-row" key={item.id}><div><strong>{item.name}</strong><span>Minimum: {item.minimum} {item.unit}</span></div><strong className="low">{item.quantity} {item.unit}</strong></div>)}<button className="outline-button" onClick={() => setFilter("Low stock")}>Review low stock <Icon name="arrow" /></button></div></div>
        </div>
      </section>

      {showModal && <div className="modal-backdrop" onMouseDown={() => setShowModal(false)}><form className="modal" onSubmit={submitMovement} onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><div><p className="eyebrow">Inventory movement</p><h2>Update stock</h2></div><button type="button" className="close-button" onClick={() => setShowModal(false)}>×</button></div><label>Item<select value={selectedId} onChange={(event) => setSelectedId(Number(event.target.value))}>{items.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.quantity} {item.unit}</option>)}</select></label><label>Action<select value={movementType} onChange={(event) => setMovementType(event.target.value as "receive" | "use")}><option value="receive">Receive stock</option><option value="use">Use stock</option></select></label><label>Quantity<input type="number" min="1" value={amount} onChange={(event) => setAmount(Number(event.target.value))} /></label><button className="primary-button full" type="submit">Save update</button></form></div>}
    </main></>
  );
}
