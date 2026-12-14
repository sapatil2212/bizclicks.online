"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { BookOpenText, ImagePlus, Loader2, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DietMark, EmptyState, LoadState, PageHeader, inputCls, money, rApi, selectCls, useRestaurantData, useSettings } from "@/components/restaurant/shared";
import type { MenuCategory, MenuData, MenuItem } from "@/components/restaurant/types";
import { DIET_LABEL, DIET_TYPES, type DietType } from "@/lib/restaurant/constants";
import { cn } from "@/lib/utils";

type ItemForm = { name: string; description: string; categoryId: string; price: string; imageUrl: string; dietType: DietType; isAvailable: boolean; isFeatured: boolean; prepMinutes: string; sortOrder: string };
const EMPTY_ITEM: ItemForm = { name: "", description: "", categoryId: "", price: "", imageUrl: "", dietType: "veg", isAvailable: true, isFeatured: false, prepMinutes: "", sortOrder: "0" };

export default function MenuManagementPage() {
  const { data, setData, error, loading, reload } = useRestaurantData<MenuData>("/menu", { kinds: ["menu"], pollMs: 300_000 });
  const currency = useSettings()?.currency ?? "INR";
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [editingItem, setEditingItem] = useState<MenuItem | "new" | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm>(EMPTY_ITEM);
  const [editingCat, setEditingCat] = useState<MenuCategory | "new" | null>(null);
  const [catForm, setCatForm] = useState({ name: "", description: "", isActive: true });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<{ kind: "item" | "category"; id: string; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => data?.categories ?? [], [data]);
  const items = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (data?.items ?? []).filter((i) => (category === "all" || (category === "none" ? !i.categoryId : i.categoryId === category)) && (!s || i.name.toLowerCase().includes(s) || (i.description ?? "").toLowerCase().includes(s)));
  }, [data, category, search]);
  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "Uncategorised";

  const openItem = (i: MenuItem | "new") => {
    setEditingItem(i);
    setItemForm(
      i === "new"
        ? { ...EMPTY_ITEM, categoryId: category !== "all" && category !== "none" ? category : categories[0]?.id ?? "" }
        : { name: i.name, description: i.description ?? "", categoryId: i.categoryId ?? "", price: String(i.price), imageUrl: i.imageUrl ?? "", dietType: i.dietType as DietType, isAvailable: i.isAvailable, isFeatured: i.isFeatured, prepMinutes: i.prepMinutes ? String(i.prepMinutes) : "", sortOrder: String(i.sortOrder) },
    );
  };
  const openCat = (c: MenuCategory | "new") => {
    setEditingCat(c);
    setCatForm(c === "new" ? { name: "", description: "", isActive: true } : { name: c.name, description: c.description ?? "", isActive: c.isActive });
  };

  const saveItem = async () => {
    if (!editingItem) return;
    setSaving(true);
    try {
      const json = {
        name: itemForm.name,
        description: itemForm.description || null,
        categoryId: itemForm.categoryId || null,
        price: Number(itemForm.price),
        imageUrl: itemForm.imageUrl || null,
        dietType: itemForm.dietType,
        isAvailable: itemForm.isAvailable,
        isFeatured: itemForm.isFeatured,
        prepMinutes: itemForm.prepMinutes ? Number(itemForm.prepMinutes) : null,
        sortOrder: Number(itemForm.sortOrder) || 0,
      };
      if (editingItem === "new") await rApi("/menu/items", { method: "POST", json });
      else await rApi(`/menu/items/${editingItem.id}`, { method: "PATCH", json });
      toast.success(editingItem === "new" ? "Item added" : "Item saved");
      setEditingItem(null);
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const saveCat = async () => {
    if (!editingCat) return;
    setSaving(true);
    try {
      const json = { name: catForm.name, description: catForm.description || null, isActive: catForm.isActive, sortOrder: editingCat === "new" ? categories.length + 1 : editingCat.sortOrder };
      if (editingCat === "new") await rApi("/menu/categories", { method: "POST", json });
      else await rApi(`/menu/categories/${editingCat.id}`, { method: "PATCH", json });
      toast.success("Category saved");
      setEditingCat(null);
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailable = async (i: MenuItem) => {
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === i.id ? { ...x, isAvailable: !i.isAvailable } : x)) } : d));
    try {
      await rApi(`/menu/items/${i.id}/availability`, { method: "PATCH", json: { isAvailable: !i.isAvailable } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
      void reload();
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/restaurant/menu/upload", { method: "POST", body: form });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.success) throw new Error(body?.message || "Upload failed");
      setItemForm((f) => ({ ...f, imageUrl: body.data.url }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Menu Management"
        subtitle="Dishes, prices and availability. Changes show on every table's QR menu immediately."
        actions={
          <>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openCat("new")}><Plus className="size-3.5" /> Category</Button>
            <Button size="sm" className="gap-1.5" onClick={() => openItem("new")}><Plus className="size-3.5" /> Add item</Button>
          </>
        }
      />
      <LoadState loading={loading && !data} error={data ? null : error} onRetry={reload}>
        <div className="grid gap-5 lg:grid-cols-[14rem_1fr]">
          <aside className="space-y-1">
            {[{ id: "all", name: "All items", count: data?.items.length ?? 0 }, ...categories.map((c) => ({ id: c.id, name: c.name, count: c.itemCount, cat: c })), ...((data?.items ?? []).some((i) => !i.categoryId) ? [{ id: "none", name: "Uncategorised", count: (data?.items ?? []).filter((i) => !i.categoryId).length }] : [])].map((c) => (
              <div key={c.id} className={cn("group flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm", category === c.id ? "bg-primary/10 text-primary" : "hover:bg-accent")}>
                <button className="min-w-0 flex-1 truncate text-left" onClick={() => setCategory(c.id)}>
                  {c.name}{"cat" in c && c.cat && !c.cat.isActive ? <span className="ml-1 text-[10px] text-muted-foreground">(hidden)</span> : null}
                </button>
                <span className="text-[11px] text-muted-foreground">{c.count}</span>
                {"cat" in c && c.cat && (
                  <span className="hidden gap-0.5 group-hover:flex">
                    <button onClick={() => openCat(c.cat!)} aria-label={`Edit ${c.name}`} className="p-0.5 text-muted-foreground hover:text-foreground"><Pencil className="size-3" /></button>
                    <button onClick={() => setDeleting({ kind: "category", id: c.id, name: c.name })} aria-label={`Delete ${c.name}`} className="p-0.5 text-muted-foreground hover:text-destructive"><Trash2 className="size-3" /></button>
                  </span>
                )}
              </div>
            ))}
          </aside>
          <div className="min-w-0 space-y-3">
            <div className="relative max-w-sm">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input className={`${inputCls} pl-8`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes" />
            </div>
            {!items.length ? (
              <EmptyState icon={BookOpenText} title={data?.items.length ? "No items here" : "Your menu is empty"} text="Add categories (Starters, Mains, Drinks…) and dishes with prices." action={<Button size="sm" onClick={() => openItem("new")}><Plus className="size-3.5" /> Add item</Button>} />
            ) : (
              <ul className="divide-y divide-border/60 rounded-2xl border border-border/70 bg-card">
                {items.map((i) => (
                  <li key={i.id} className={cn("flex items-center gap-3 px-4 py-3", !i.isAvailable && "opacity-60")}>
                    {i.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.imageUrl} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted"><DietMark diet={i.dietType} /></span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-medium"><DietMark diet={i.dietType} />{i.name}{i.isFeatured && <Star className="size-3 fill-amber-400 text-amber-400" />}</p>
                      <p className="truncate text-xs text-muted-foreground">{catName(i.categoryId)}{i.description ? ` · ${i.description}` : ""}</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{money(i.price, currency)}</span>
                    <label className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Switch checked={i.isAvailable} onCheckedChange={() => toggleAvailable(i)} aria-label={`${i.name} available`} />
                      <span className="hidden w-14 sm:inline">{i.isAvailable ? "In stock" : "Sold out"}</span>
                    </label>
                    <Button size="icon-sm" variant="ghost" onClick={() => openItem(i)} aria-label={`Edit ${i.name}`}><Pencil className="size-3.5" /></Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => setDeleting({ kind: "item", id: i.id, name: i.name })} aria-label={`Delete ${i.name}`}><Trash2 className="size-3.5" /></Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </LoadState>

      <Dialog open={editingItem !== null} onOpenChange={(o) => !o && setEditingItem(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogTitle className="text-base">{editingItem === "new" ? "Add menu item" : "Edit menu item"}</DialogTitle>
          <div className="space-y-3">
            <div><Label className="text-xs">Name</Label><Input className={inputCls} value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} placeholder="e.g. Paneer Tikka" maxLength={120} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-xs">Price ({currency})</Label><Input className={inputCls} type="number" min="0" step="0.01" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} /></div>
              <div>
                <Label className="text-xs">Category</Label>
                <select className={`${selectCls} w-full`} value={itemForm.categoryId} onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}>
                  <option value="">Uncategorised</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div><Label className="text-xs">Description</Label><Textarea className="min-h-16 text-[13px]" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} maxLength={1000} placeholder="Ingredients, portion, spice level…" /></div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">Type</Label>
                <select className={`${selectCls} w-full`} value={itemForm.dietType} onChange={(e) => setItemForm({ ...itemForm, dietType: e.target.value as DietType })}>
                  {DIET_TYPES.map((d) => <option key={d} value={d}>{DIET_LABEL[d]}</option>)}
                </select>
              </div>
              <div><Label className="text-xs">Prep (min)</Label><Input className={inputCls} type="number" min="0" value={itemForm.prepMinutes} onChange={(e) => setItemForm({ ...itemForm, prepMinutes: e.target.value })} /></div>
              <div><Label className="text-xs">Sort order</Label><Input className={inputCls} type="number" min="0" value={itemForm.sortOrder} onChange={(e) => setItemForm({ ...itemForm, sortOrder: e.target.value })} /></div>
            </div>
            <div>
              <Label className="text-xs">Photo</Label>
              <div className="mt-1 flex items-center gap-2">
                {itemForm.imageUrl ? (
                  <span className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={itemForm.imageUrl} alt="" className="size-14 rounded-lg object-cover" />
                    <button onClick={() => setItemForm({ ...itemForm, imageUrl: "" })} className="absolute -right-1.5 -top-1.5 rounded-full bg-background p-0.5 shadow" aria-label="Remove photo"><X className="size-3" /></button>
                  </span>
                ) : null}
                <Button size="sm" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()} className="gap-1.5">{uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} Upload</Button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                <Input className={`${inputCls} flex-1`} value={itemForm.imageUrl} onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })} placeholder="or paste an https:// image link" maxLength={500} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-sm">Available <Switch checked={itemForm.isAvailable} onCheckedChange={(v) => setItemForm({ ...itemForm, isAvailable: v })} /></label>
              <label className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-sm">Chef&apos;s pick <Switch checked={itemForm.isFeatured} onCheckedChange={(v) => setItemForm({ ...itemForm, isFeatured: v })} /></label>
            </div>
            <Button className="w-full" disabled={saving || !itemForm.name.trim() || itemForm.price === ""} onClick={saveItem}>{saving && <Loader2 className="size-3.5 animate-spin" />} Save item</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editingCat !== null} onOpenChange={(o) => !o && setEditingCat(null)}>
        <DialogContent>
          <DialogTitle className="text-base">{editingCat === "new" ? "Add category" : "Edit category"}</DialogTitle>
          <div className="space-y-3">
            <div><Label className="text-xs">Name</Label><Input className={inputCls} value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="e.g. Starters" maxLength={80} /></div>
            <div><Label className="text-xs">Description (optional)</Label><Input className={inputCls} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} maxLength={300} /></div>
            <label className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-sm">Show on the QR menu <Switch checked={catForm.isActive} onCheckedChange={(v) => setCatForm({ ...catForm, isActive: v })} /></label>
            <Button className="w-full" disabled={saving || !catForm.name.trim()} onClick={saveCat}>{saving && <Loader2 className="size-3.5 animate-spin" />} Save category</Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        isOpen={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting?.kind === "category" ? "Delete this category?" : "Delete this item?"}
        description={deleting?.kind === "category" ? "Its items stay on the menu as Uncategorised." : "It disappears from the QR menu. Past orders keep its name and price."}
        details={deleting?.name}
        confirmText="Delete"
        variant="destructive"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await rApi(deleting.kind === "category" ? `/menu/categories/${deleting.id}` : `/menu/items/${deleting.id}`, { method: "DELETE" });
            if (deleting.kind === "category" && category === deleting.id) setCategory("all");
            toast.success("Deleted");
            setDeleting(null);
            void reload();
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Failed");
          }
        }}
      />
    </div>
  );
}
