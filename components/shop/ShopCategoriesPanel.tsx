"use client";

import { Plus, Trash2, FolderTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

type Category = {
  id: string;
  name: string;
  parentId: string | null;
  children?: { id: string; name: string }[];
};

type Props = {
  categories: Category[];
  categoryForm: { name: string; parentId: string };
  setCategoryForm: (v: { name: string; parentId: string }) => void;
  onSubmit: (e: React.FormEvent) => void;
  onDelete: (id: string) => void;
  disabled?: boolean;
};

export default function ShopCategoriesPanel({
  categories,
  categoryForm,
  setCategoryForm,
  onSubmit,
  onDelete,
  disabled,
}: Props) {
  const roots = categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="text-xs font-medium">Nom</label>
          <Input
            value={categoryForm.name}
            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
            placeholder="Ex. Vêtements"
            disabled={disabled}
          />
        </div>
        <div className="min-w-[160px]">
          <label className="text-xs font-medium">Sous-catégorie de</label>
          <select
            value={categoryForm.parentId}
            onChange={(e) => setCategoryForm({ ...categoryForm, parentId: e.target.value })}
            className="flex h-10 w-full rounded-lg border bg-background px-3 text-sm"
            disabled={disabled}
          >
            <option value="">— Catégorie principale —</option>
            {roots.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={disabled}>
          <Plus className="h-4 w-4 mr-1" />
          Ajouter
        </Button>
      </form>

      {roots.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="Aucune catégorie"
          description="Organisez vos produits en catégories et sous-catégories."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {roots.map((cat) => (
            <Card key={cat.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start gap-2">
                  <p className="font-semibold">{cat.name}</p>
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => onDelete(cat.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                {(cat.children ?? []).length > 0 && (
                  <ul className="mt-2 space-y-1 pl-3 border-l">
                    {cat.children!.map((sub) => (
                      <li key={sub.id} className="flex justify-between text-sm text-muted-foreground">
                        <span>{sub.name}</span>
                        <button
                          type="button"
                          className="text-destructive hover:underline text-xs"
                          onClick={() => onDelete(sub.id)}
                        >
                          Supprimer
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
