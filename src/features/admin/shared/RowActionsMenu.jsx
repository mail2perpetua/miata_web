import { Eye, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { AnchoredMenu } from './AnchoredMenu';

/** A disabled item's reason, shown under its label. */
const reason = (disabled) => (typeof disabled === 'string' ? disabled : undefined);

/**
 * Three-dot (⋮) menu with View / Edit / Delete for one row of an admin list (admins only). Each item appears when its
 * handler is given; `editDisabled` / `deleteDisabled` (a reason) disable it and show the reason under it. Placement,
 * keyboard and click handling: see AnchoredMenu.
 */
export function RowActionsMenu({ label, onView, onEdit, onDelete, editDisabled, deleteDisabled, deleting = false }) {
  const { user } = useAuth();
  const items = [
    onView && { key: 'view', label: 'View', icon: Eye, onSelect: onView },
    onEdit && { key: 'edit', label: 'Edit', icon: Pencil, onSelect: onEdit, disabled: editDisabled, hint: reason(editDisabled) },
    onDelete && {
      key: 'delete',
      label: 'Delete',
      icon: Trash2,
      onSelect: onDelete,
      disabled: deleteDisabled,
      hint: reason(deleteDisabled),
      danger: true,
    },
  ].filter(Boolean);

  if (user?.role !== 'admin' || !items.length) return null;
  return <AnchoredMenu label={`Actions for ${label}`} items={items} loading={deleting} />;
}
