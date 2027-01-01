import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ChevronRight,
  ChevronDown,
  FilePlus,
  FolderPlus,
  Pencil,
  Trash2,
  RefreshCw,
  PanelLeftClose,
} from 'lucide-react';
import {
  toggleExpand,
  ensureExpanded,
  setSelectedFolder,
} from '../store/editorSlice.js';
import { FileIcon } from './FileIcon.jsx';

export default function FileExplorer({
  onOpenFile,
  onCreateItem,
  onRenameItem,
  onDeleteItem,
  onRefresh,
  onClose,
}) {
  const dispatch = useDispatch();
  const { tree, expandedIds, activeTabId, selectedFolderId } = useSelector((s) => s.editor);

  const [creating, setCreating] = useState(null); // { type: 'file'|'folder', parentId }
  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState(null); // { id, name }
  const [contextMenu, setContextMenu] = useState(null); // { x, y, node }

  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const defaultParentId = () => {
    if (selectedFolderId) return selectedFolderId;
    if (tree.length > 0 && tree[0].type === 'folder') return tree[0]._id;
    return null;
  };

  const startCreate = (type, parentId = defaultParentId()) => {
    if (parentId) dispatch(ensureExpanded(parentId));
    setCreating({ type, parentId });
    setNewName('');
    setContextMenu(null);
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || !creating) {
      setCreating(null);
      return;
    }
    await onCreateItem(creating.type, creating.parentId, trimmed);
    setCreating(null);
    setNewName('');
  };

  const submitRename = async (e) => {
    e.preventDefault();
    if (!renaming || !renaming.name.trim()) {
      setRenaming(null);
      return;
    }
    await onRenameItem(renaming.id, renaming.name.trim());
    setRenaming(null);
  };

  const renderNode = (node, depth = 0) => {
    const isFolder = node.type === 'folder';
    const isExpanded = expandedIds.includes(node._id);
    const isActive = activeTabId === node._id || selectedFolderId === node._id;
    const isRenaming = renaming?.id === node._id;

    return (
      <div key={node._id}>
        <div
          className={`group flex items-center gap-1.5 px-2 py-1 text-xs rounded-md cursor-pointer select-none transition ${
            isActive
              ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
              : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70'
          }`}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => {
            if (isFolder) {
              dispatch(toggleExpand(node._id));
              dispatch(setSelectedFolder(node._id));
            } else {
              onOpenFile(node);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setContextMenu({ x: e.clientX, y: e.clientY, node });
          }}
        >
          <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0 text-zinc-400">
            {isFolder ? (
              isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )
            ) : null}
          </span>
          <FileIcon name={node.name} type={node.type} isOpen={isExpanded} className="w-3.5 h-3.5" />

          {isRenaming ? (
            <form onSubmit={submitRename} className="flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                value={renaming.name}
                onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
                onBlur={submitRename}
                onKeyDown={(e) => e.key === 'Escape' && setRenaming(null)}
                className="w-full px-1 py-0.5 text-xs bg-white dark:bg-zinc-900 border border-indigo-500 rounded outline-none"
              />
            </form>
          ) : (
            <span className="truncate flex-1">{node.name}</span>
          )}
        </div>

        {isFolder && isExpanded && (
          <div>
            {creating && creating.parentId === node._id && (
              <form
                onSubmit={submitCreate}
                style={{ paddingLeft: `${(depth + 1) * 12 + 22}px` }}
                className="pr-2 py-1 flex items-center gap-1.5"
              >
                <FileIcon name={newName} type={creating.type} className="w-3.5 h-3.5" />
                <input
                  autoFocus
                  placeholder={creating.type === 'folder' ? 'folder name' : 'index.html'}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onBlur={submitCreate}
                  onKeyDown={(e) => e.key === 'Escape' && setCreating(null)}
                  className="flex-1 min-w-0 px-1.5 py-0.5 text-xs bg-white dark:bg-zinc-900 border border-indigo-500 rounded outline-none"
                />
              </form>
            )}
            {(node.children || []).map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="h-full flex flex-col bg-zinc-100 dark:bg-zinc-900/90 border-r border-zinc-200 dark:border-zinc-800">
      <div className="h-9 px-3 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Explorer
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => startCreate('file')}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            title="New File"
            type="button"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => startCreate('folder')}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            title="New Folder"
            type="button"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRefresh}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            title="Refresh"
            type="button"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              title="Hide Explorer"
              type="button"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {creating && creating.parentId === null && (
          <form onSubmit={submitCreate} className="px-2 py-1 flex items-center gap-1.5">
            <FileIcon name={newName} type={creating.type} className="w-3.5 h-3.5" />
            <input
              autoFocus
              placeholder={creating.type === 'folder' ? 'folder name' : 'index.html'}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={submitCreate}
              onKeyDown={(e) => e.key === 'Escape' && setCreating(null)}
              className="flex-1 min-w-0 px-1.5 py-0.5 text-xs bg-white dark:bg-zinc-900 border border-indigo-500 rounded outline-none"
            />
          </form>
        )}

        {tree.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-zinc-500">
            No files yet. Create one or ask the AI agent.
          </div>
        ) : (
          tree.map((node) => renderNode(node, 0))
        )}
      </div>

      {contextMenu && (
        <div
          className="fixed z-50 w-40 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl py-1 text-xs"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.node.type === 'folder' && (
            <>
              <button
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                onClick={() => startCreate('file', contextMenu.node._id)}
                type="button"
              >
                <FilePlus className="w-3.5 h-3.5" /> New File
              </button>
              <button
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
                onClick={() => startCreate('folder', contextMenu.node._id)}
                type="button"
              >
                <FolderPlus className="w-3.5 h-3.5" /> New Folder
              </button>
            </>
          )}
          <button
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-left"
            onClick={() => {
              setRenaming({ id: contextMenu.node._id, name: contextMenu.node.name });
              setContextMenu(null);
            }}
            type="button"
          >
            <Pencil className="w-3.5 h-3.5" /> Rename
          </button>
          <button
            className="w-full px-3 py-1.5 flex items-center gap-2 text-red-500 hover:bg-red-500/10 text-left"
            onClick={() => {
              onDeleteItem(contextMenu.node);
              setContextMenu(null);
            }}
            type="button"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      )}
    </aside>
  );
}
