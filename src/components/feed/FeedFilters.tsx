'use client';

import { Search, X, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Category } from '@/types/post';

interface FeedFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string | undefined;
  onCategoryChange: (categoryId: string | undefined) => void;
  categorias?: Category[];
}

export function FeedFilters({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categorias = [],
}: FeedFiltersProps) {
  return (
    <div className="space-y-4 bg-card p-5 rounded-2xl border border-border/80 shadow-sm">
      {/* Barra de Búsqueda */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por palabras clave en publicaciones de todo el campus..."
          className="pl-10 pr-10 h-11 rounded-xl border-border/80 bg-background focus-visible:ring-brand-primary text-sm"
        />
        {searchQuery && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 size-7 text-muted-foreground hover:text-foreground rounded-full"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Insignias de Categorías Generales UNICAH */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <Filter className="size-3.5 text-brand-primary" />
          <span>Filtrar por categoría (Campus UNICAH):</span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge
            variant={selectedCategory === undefined || selectedCategory === '' ? 'default' : 'outline'}
            onClick={() => onCategoryChange(undefined)}
            className={`cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
              selectedCategory === undefined || selectedCategory === ''
                ? 'bg-brand-primary text-white hover:bg-brand-primary/90 shadow-sm'
                : 'hover:bg-muted text-muted-foreground border-border'
            }`}
          >
            Todas las Publicaciones
          </Badge>

          {categorias.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <Badge
                key={cat.id}
                variant={isSelected ? 'default' : 'outline'}
                onClick={() => onCategoryChange(cat.id)}
                className={`cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-brand-primary text-white hover:bg-brand-primary/90 shadow-sm'
                    : 'hover:bg-muted text-muted-foreground border-border'
                }`}
              >
                {cat.nombre}
              </Badge>
            );
          })}
        </div>
      </div>
    </div>
  );
}
