import type { FormEventHandler } from "react";
import { ActionButton, FormField, ItemPicture } from "./ui";
import { suggestItemImage } from "../lib/item-images";

export type StockItem = {
  id: number;
  name: string;
  nameGujarati: string;
  category: string;
  image: string;
  quantity: number;
  unit: string;
  minimum: number;
  location: string;
  updated: string;
};

export type StockCategory = { id: string; english: string; gujarati: string; picture: string };
export type NewItemDraft = { name: string; nameGujarati: string; category: string; image: string; quantity: number; unit: string; minimum: number; location: string };
export type StockModalMode = "count" | "newItem";

type StockModalProps = {
  mode: StockModalMode;
  gu: boolean;
  items: StockItem[];
  visibleItems: StockItem[];
  locations: string[];
  categories: StockCategory[];
  countDrafts: Record<number, string>;
  countQuery: string;
  countCategory: string;
  countLocation: string;
  countChanged: number;
  saving: boolean;
  saveError: string;
  newItem: NewItemDraft;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  onCountQuery: (value: string) => void;
  onCountCategory: (value: string) => void;
  onCountLocation: (value: string) => void;
  onCountValue: (id: number, value: string) => void;
  onNewItemChange: <K extends keyof NewItemDraft>(key: K, value: NewItemDraft[K]) => void;
  onOpenCount: () => void;
};

export function StockModal({ mode, gu, items, visibleItems, locations, categories, countDrafts, countQuery, countCategory, countLocation, countChanged, saving, saveError, newItem, onSubmit, onClose, onCountQuery, onCountCategory, onCountLocation, onCountValue, onNewItemChange, onOpenCount }: StockModalProps) {
  const isCount = mode === "count";
  const heading = isCount ? (gu ? "હાલનો સ્ટોક ગણો" : "Count current stock") : (gu ? "વસ્તુ અથવા સ્થળ ઉમેરો" : "Add item or location");
  const saveLabel = saving
    ? (gu ? "સાચવી રહ્યું છે…" : "Saving…")
    : isCount
      ? (gu ? `ફેરફાર સાચવો (${countChanged})` : `Save ${countChanged} change${countChanged === 1 ? "" : "s"}`)
      : (gu ? "વસ્તુ ઉમેરો" : "Add item / location");

  return <div className={`modal-backdrop${isCount ? " stock-count-backdrop" : ""}`} onMouseDown={onClose}>
    <form className={`modal${isCount ? " stock-count-modal" : ""}`} onSubmit={onSubmit} onMouseDown={(event) => event.stopPropagation()}>
      <div className="modal-heading">
        <div>
          <p className="eyebrow">{isCount ? (gu ? "સ્ટોક ગણતરી" : "Stock count") : (gu ? "વસ્તુ અને સંગ્રહ સ્થળ" : "Item and storage record")}</p>
          <h2>{heading}</h2>
          {isCount && <p className="muted">{gu ? "ગણતરી મુજબ જથ્થો બદલો. અપરિવર્તિત વસ્તુઓ સાચવવામાં નહીં આવે." : "Adjust quantities to match your count. Unchanged items won’t be saved."}</p>}
        </div>
        <button type="button" className="close-button" onClick={onClose}>×</button>
      </div>

      {isCount ? <>
        <div className="stock-count-tools">
          <label className="stock-count-search"><span>{gu ? "વસ્તુ શોધો" : "Find an item"}</span><input value={countQuery} onChange={(event) => onCountQuery(event.target.value)} placeholder={gu ? "વસ્તુનું નામ લખો" : "Search item names"} /></label>
          <label className="stock-count-category"><span>{gu ? "કેટેગરી" : "Category"}</span><select value={countCategory} onChange={(event) => onCountCategory(event.target.value)}><option value="All">{gu ? "બધી કેટેગરી" : "All categories"}</option>{Array.from(new Set(items.map((item) => item.category))).sort().map((category) => <option key={category} value={category}>{categories.find((option) => option.id === category)?.[gu ? "gujarati" : "english"] || category}</option>)}</select></label>
          <label className="stock-count-category"><span>{gu ? "સંગ્રહ સ્થળ" : "Storage location"}</span><select value={countLocation} onChange={(event) => onCountLocation(event.target.value)}><option value="All locations">{gu ? "બધા સ્થળો" : "All locations"}</option>{locations.map((location) => <option key={location} value={location}>{location}</option>)}</select></label>
        </div>
        <div className="stock-count-summary">{gu ? `${visibleItems.length} વસ્તુઓ દેખાય છે · ${countChanged} ફેરફાર` : `${visibleItems.length} items shown · ${countChanged} changed`}</div>
        <div className="stock-count-list">
          {visibleItems.map((item) => <label className="stock-count-row" key={item.id}>
            <span className="stock-count-item"><span className="stock-count-picture"><ItemPicture name={item.name} image={item.image} /></span><span><strong>{gu && item.nameGujarati && item.nameGujarati !== "Loading..." ? item.nameGujarati : item.name}</strong><small>{item.location} · {gu ? "હાલનો જથ્થો" : "Current stock"}: {item.quantity} {item.unit}</small></span></span>
            <span className="stock-count-input"><input aria-label={`${item.name} ${gu ? "ગણેલો જથ્થો" : "counted quantity"}`} type="number" min="0" step="any" inputMode="decimal" value={countDrafts[item.id] ?? ""} onChange={(event) => onCountValue(item.id, event.target.value)} /><small>{item.unit}</small></span>
          </label>)}
          {visibleItems.length === 0 && <p className="empty-state">{gu ? "આ શોધ માટે કોઈ વસ્તુ મળી નથી." : "No items match this search."}</p>}
        </div>
      </> : <>
        <p className="muted location-entry-help">{gu ? "એ જ વસ્તુને બીજા સ્થળે રાખવા માટે એનું નામ ફરી લખો અને નવું સ્થળ પસંદ કરો. જથ્થો દરેક સ્થળે અલગ ગણાશે." : "To track the same item in another place, enter its name again and choose the new location. Counts stay separate by location."}</p>
        <FormField label={gu ? "વસ્તુનું નામ" : "Item name"}><input required value={newItem.name} onChange={(event) => { const name = event.target.value; onNewItemChange("name", name); const existing = items.find((item) => item.name.trim().toLowerCase() === name.trim().toLowerCase()); if (existing && name.trim()) { onNewItemChange("nameGujarati", existing.nameGujarati); onNewItemChange("category", existing.category); onNewItemChange("unit", existing.unit); onNewItemChange("minimum", existing.minimum); onNewItemChange("image", existing.image); } else { onNewItemChange("nameGujarati", ""); onNewItemChange("image", suggestItemImage(name, newItem.category)); } }} placeholder={gu ? "દા.ત. બાસમતી ચોખા" : "e.g. Basmati rice"} /></FormField>
        <FormField label={gu ? "વસ્તુનું નામ (ગુજરાતી)" : "Item name (Gujarati)"}><input value={newItem.nameGujarati} onChange={(event) => onNewItemChange("nameGujarati", event.target.value)} placeholder={gu ? "ગુજરાતી નામ લખો" : "Optional Gujarati name"} /></FormField>
        <div className="form-row">
          <FormField label={gu ? "કેટેગરી" : "Category"}><select value={newItem.category} onChange={(event) => { const category = event.target.value; onNewItemChange("category", category); onNewItemChange("image", suggestItemImage(newItem.name, category)); }}>{categories.map((category) => <option value={category.english} key={category.id}>{gu ? category.gujarati : category.english}</option>)}</select></FormField>
          <FormField label={gu ? "વસ્તુનું ચિત્ર" : "Item picture"}><div className="picture-preview"><ItemPicture name={newItem.name} image={newItem.image} category={newItem.category} /><span>{newItem.name.trim() ? (gu ? "વસ્તુના નામ પ્રમાણે ચિત્ર" : "Matched to item name") : (gu ? "વસ્તુનું નામ લખો" : "Enter an item name")}</span></div></FormField>
        </div>
        <div className="form-row">
          <FormField label={gu ? "હાલનો જથ્થો" : "Current quantity"}><input type="number" min="0" step="any" value={newItem.quantity} onChange={(event) => onNewItemChange("quantity", Number(event.target.value))} /></FormField>
          <FormField label={gu ? "એકમ" : "Unit"}><input required value={newItem.unit} onChange={(event) => onNewItemChange("unit", event.target.value)} placeholder="bags, cases, lb" /></FormField>
        </div>
        <div className="form-row">
          <FormField label={gu ? "ઓછા સ્ટોકની મર્યાદા" : "Low-stock minimum"}><input type="number" min="0" step="any" value={newItem.minimum} onChange={(event) => onNewItemChange("minimum", Number(event.target.value))} /></FormField>
          <FormField label={gu ? "સંગ્રહ સ્થળ" : "Storage location"}><input required value={newItem.location} onChange={(event) => onNewItemChange("location", event.target.value)} placeholder={gu ? "ફ્રીઝર, બહારનું સ્ટોરેજ…" : "Type a location, e.g. Freezer or Outside storage"} /></FormField>
        </div>
        <ActionButton type="button" variant="text" className="modal-switch" onClick={onOpenCount}>{gu ? "સ્ટોક ગણતરી પર પાછા જાઓ" : "Back to stock count"}</ActionButton>
      </>}

      {saveError && <p className="form-error" role="alert">{saveError}</p>}
      <ActionButton className="full" type="submit" disabled={saving || (isCount && countChanged === 0)}>{saveLabel}</ActionButton>
    </form>
  </div>;
}
