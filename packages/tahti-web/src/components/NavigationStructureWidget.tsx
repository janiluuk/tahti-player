import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  GripVerticalIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input, Tooltip } from '@tahti-player/ui';

import { webT } from '../lib/webT';
import {
  useNavigationStructureStore,
  type NavigationStructureItem,
} from '../stores/navigationStructureStore';

function countAll(items: NavigationStructureItem[]): number {
  return items.reduce(
    (total, item) => total + 1 + countAll(item.children ?? []),
    0,
  );
}

export function NavigationStructureWidget() {
  const { t } = useTranslation('web');
  const items = useNavigationStructureStore((state) => state.items);
  const addItem = useNavigationStructureStore((state) => state.addItem);
  const removeItem = useNavigationStructureStore((state) => state.removeItem);
  const moveItem = useNavigationStructureStore((state) => state.moveItem);
  const [label, setLabel] = useState('');
  const [path, setPath] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const add = () => {
    addItem(label, path);
    setLabel('');
    setPath('');
  };

  const moveTo = (siblings: NavigationStructureItem[], targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      return;
    }
    const fromIndex = siblings.findIndex((item) => item.id === draggedId);
    const toIndex = siblings.findIndex((item) => item.id === targetId);
    if (fromIndex < 0 || toIndex < 0) {
      // Dragged item isn't a sibling of the drop target — reordering only
      // happens within the same nesting level.
      setDraggedId(null);
      return;
    }
    const direction = fromIndex < toIndex ? 1 : -1;
    for (let index = fromIndex; index !== toIndex; index += direction) {
      moveItem(draggedId, direction);
    }
    setDraggedId(null);
  };

  const totalCount = countAll(items);

  return (
    <div
      className="border-primary/40 bg-primary/5 rounded-md border p-4"
      data-testid="navigation-structure-widget"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">
            {t('navStructure.navigationStructure')}
          </h3>
          <p className="text-foreground-secondary mt-0.5 text-sm">
            {t('navStructure.arrangeASavedDraftOf')}
          </p>
        </div>
        <span className="text-foreground-secondary text-xs tracking-wide uppercase">
          {totalCount} item{totalCount === 1 ? '' : 's'}
        </span>
      </div>

      <ul
        className="mt-4 flex flex-col gap-2"
        aria-label={t('navStructure.navigationStructureDraft')}
      >
        {items.map((item, index) => (
          <NavigationItem
            key={item.id}
            item={item}
            index={index}
            total={items.length}
            depth={0}
            siblings={items}
            onDragStart={setDraggedId}
            onDragEnd={() => setDraggedId(null)}
            onDrop={moveTo}
            onMove={(id, direction) => moveItem(id, direction)}
            onRemove={(id) => removeItem(id)}
            onAddChild={(parentId, childLabel, childPath) =>
              addItem(childLabel, childPath, parentId)
            }
          />
        ))}
      </ul>

      <form
        className="border-border mt-4 grid gap-2 border-t pt-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <Input
          label={t('navStructure.label')}
          placeholder={t('navStructure.community')}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
        <Input
          label={t('navStructure.path')}
          placeholder="/community"
          value={path}
          onChange={(event) => setPath(event.target.value)}
        />
        <Button
          size="sm"
          type="submit"
          disabled={!label.trim() || !path.trim()}
          className="gap-1.5"
        >
          <PlusIcon size={15} aria-hidden />
          {t('navStructure.addTopLevelItem')}
        </Button>
      </form>
    </div>
  );
}

function AddChildForm({
  onAdd,
  onCancel,
}: {
  onAdd: (label: string, path: string) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation('web');
  const [label, setLabel] = useState('');
  const [path, setPath] = useState('');

  const submit = () => {
    if (!label.trim() || !path.trim()) {
      return;
    }
    onAdd(label, path);
    setLabel('');
    setPath('');
    onCancel();
  };

  return (
    <form
      className="border-border bg-background-secondary/40 mt-1 grid gap-2 rounded-md border p-2 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Input
        label={t('navStructure.label')}
        placeholder={t('navStructure.subItem')}
        value={label}
        onChange={(event) => setLabel(event.target.value)}
      />
      <Input
        label={t('navStructure.path')}
        placeholder="/parent/sub-item"
        value={path}
        onChange={(event) => setPath(event.target.value)}
      />
      <Button size="sm" type="submit" disabled={!label.trim() || !path.trim()}>
        Add
      </Button>
      <Button size="sm" variant="text" onClick={onCancel}>
        {t('navStructure.cancel')}
      </Button>
    </form>
  );
}

function NavigationItem({
  item,
  index,
  total,
  depth,
  onDragStart,
  onDragEnd,
  onDrop,
  onMove,
  onRemove,
  onAddChild,
  siblings,
}: {
  item: NavigationStructureItem;
  index: number;
  total: number;
  depth: number;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDrop: (siblings: NavigationStructureItem[], targetId: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onAddChild: (parentId: string, label: string, path: string) => void;
  siblings: NavigationStructureItem[];
}) {
  const { t } = useTranslation('web');
  const children = item.children ?? [];
  const [expanded, setExpanded] = useState(true);
  const [addingChild, setAddingChild] = useState(false);

  return (
    <li>
      <div
        draggable
        onDragStart={() => onDragStart(item.id)}
        onDragEnd={onDragEnd}
        onDragOver={(event) => event.preventDefault()}
        onDrop={() => onDrop(siblings, item.id)}
        className="border-border bg-background flex flex-wrap items-center gap-2 rounded-md border px-2 py-1.5"
        style={{ marginLeft: depth * 20 }}
      >
        {children.length > 0 ? (
          <Tooltip
            content={
              expanded
                ? webT()('strings50n.collapseNamed', { name: item.label })
                : webT()('strings50n.expandNamed', { name: item.label })
            }
            side="top"
            wrapperClassName="shrink-0"
          >
            <Button
              size="icon-sm"
              variant="text"
              aria-label={
                expanded
                  ? webT()('strings50n.collapseNamed', { name: item.label })
                  : webT()('strings50n.expandNamed', { name: item.label })
              }
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? (
                <ChevronDownIcon size={15} aria-hidden />
              ) : (
                <ChevronRightIcon size={15} aria-hidden />
              )}
            </Button>
          </Tooltip>
        ) : (
          <span className="size-8 shrink-0" aria-hidden />
        )}
        <GripVerticalIcon
          size={17}
          className="text-foreground-secondary shrink-0 cursor-grab"
          aria-label={t('navStructure.dragToReorder')}
        />
        <div className="min-w-0 flex-1 basis-28">
          <p className="truncate text-sm font-semibold">{item.label}</p>
          <p className="text-foreground-secondary truncate font-mono text-xs">
            {item.path}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Tooltip content={t('tooltips.addSubItem')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              aria-label={t(
                'navigationStructureWidgetLabels.addSubItemUnderLabel',
                { label: item.label },
              )}
              onClick={() => {
                setAddingChild((value) => !value);
                setExpanded(true);
              }}
            >
              <PlusIcon size={15} aria-hidden />
            </Button>
          </Tooltip>
          <Tooltip content={t('tooltips.moveUp')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              disabled={index === 0}
              aria-label={t('navigationStructureWidgetLabels.moveLabelUp', {
                label: item.label,
              })}
              onClick={() => onMove(item.id, -1)}
            >
              <ChevronUpIcon size={15} aria-hidden />
            </Button>
          </Tooltip>
          <Tooltip content={t('tooltips.moveDown')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              disabled={index === total - 1}
              aria-label={t('navigationStructureWidgetLabels.moveLabelDown', {
                label: item.label,
              })}
              onClick={() => onMove(item.id, 1)}
            >
              <ChevronDownIcon size={15} aria-hidden />
            </Button>
          </Tooltip>
          <Tooltip content={t('tooltips.remove')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              intent="danger"
              aria-label={t('navigationStructureWidgetLabels.removeLabel', {
                label: item.label,
              })}
              onClick={() => onRemove(item.id)}
            >
              <Trash2Icon size={15} aria-hidden />
            </Button>
          </Tooltip>
        </div>
      </div>

      {addingChild && (
        <div style={{ marginLeft: (depth + 1) * 20 }}>
          <AddChildForm
            onAdd={(childLabel, childPath) =>
              onAddChild(item.id, childLabel, childPath)
            }
            onCancel={() => setAddingChild(false)}
          />
        </div>
      )}

      {expanded && children.length > 0 && (
        <ul
          className="mt-2 flex flex-col gap-2"
          aria-label={webT()('navStructure30j.submenu', { name: item.label })}
        >
          {children.map((child, childIndex) => (
            <NavigationItem
              key={child.id}
              item={child}
              index={childIndex}
              total={children.length}
              depth={depth + 1}
              siblings={children}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDrop={onDrop}
              onMove={onMove}
              onRemove={onRemove}
              onAddChild={onAddChild}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
