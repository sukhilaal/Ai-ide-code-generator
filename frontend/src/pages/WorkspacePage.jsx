import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Files,
  MessageSquareCode,
  Terminal as TerminalIcon,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import FileExplorer from '../components/FileExplorer.jsx';
import EditorPanel from '../components/EditorPanel.jsx';
import AiChatPanel from '../components/AiChatPanel.jsx';
import TerminalPanel from '../components/TerminalPanel.jsx';
import { api, getErrorMessage } from '../lib/api.js';
import {
  resetEditor,
  setTree,
  openTab,
  syncTabFromServer,
  markTabSaved,
  removeTabIfDeleted,
  setSaveStatus,
  setEditorMode,
} from '../store/editorSlice.js';
import {
  toggleExplorer,
  toggleAiPanel,
  toggleTerminal,
  setPanelVisibility,
} from '../store/uiSlice.js';

export default function WorkspacePage() {
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const { showExplorer, showAiPanel, showTerminal } = useSelector((s) => s.ui);
  const openTabs = useSelector((s) => s.editor.tabs);

  const [project, setProject] = useState(null);
  const [previewTree, setPreviewTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [error, setError] = useState('');

  const loadTree = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/file/tree/${projectId}?includeContent=true`);
      dispatch(setTree(data.tree || []));
      setPreviewTree(data.tree || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load file tree'));
    }
  }, [projectId, dispatch]);

  useEffect(() => {
    dispatch(resetEditor());
    let active = true;

    async function init() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/api/project/${projectId}`);
        if (!active) return;
        setProject(data.project);
        await loadTree();
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Project not found'));
      } finally {
        if (active) setLoading(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [projectId, dispatch, loadTree]);

  const handleOpenFile = async (node) => {
    try {
      const { data } = await api.get(`/api/file/${node._id}`);
      dispatch(openTab(data.file));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not open file'));
    }
  };

  const handleCreateItem = async (type, parentId, name) => {
    try {
      const endpoint = type === 'folder' ? '/api/file/folder' : '/api/file/file';
      const { data } = await api.post(endpoint, { projectId, parentId, name, content: '' });
      await loadTree();
      if (type === 'file' && data.file) {
        dispatch(openTab(data.file));
      }
    } catch (err) {
      setError(getErrorMessage(err, `Failed to create ${type}`));
    }
  };

  const handleRenameItem = async (id, name) => {
    try {
      const { data } = await api.patch(`/api/file/${id}`, { name });
      await loadTree();
      if (data.file?.type === 'file') {
        dispatch(syncTabFromServer(data.file));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Rename failed'));
    }
  };

  const handleDeleteItem = async (node) => {
    try {
      await api.delete(`/api/file/${node._id}`);
      dispatch(removeTabIfDeleted(node._id));
      await loadTree();
    } catch (err) {
      setError(getErrorMessage(err, 'Delete failed'));
    }
  };

  const handleSaveTab = useCallback(
    async (tab) => {
      if (!tab) return;
      dispatch(setSaveStatus('saving'));
      try {
        await api.patch(`/api/file/${tab._id}`, { content: tab.content });
        dispatch(markTabSaved({ id: tab._id, content: tab.content }));
        dispatch(setSaveStatus('saved'));
        await loadTree();
        setTimeout(() => dispatch(setSaveStatus('idle')), 1500);
      } catch (err) {
        dispatch(setSaveStatus('idle'));
        setError(getErrorMessage(err, 'Failed to save file'));
      }
    },
    [dispatch, loadTree]
  );

  // Save all dirty tabs, re-sync tree, and compile/run all files together
  const handleRunProject = useCallback(async () => {
    setRunning(true);
    setError('');
    try {
      const dirtyTabs = openTabs.filter((t) => t.dirty);
      for (const tab of dirtyTabs) {
        await api.patch(`/api/file/${tab._id}`, { content: tab.content });
        dispatch(markTabSaved({ id: tab._id, content: tab.content }));
      }

      const { data } = await api.get(`/api/file/tree/${projectId}?includeContent=true`);
      const nextTree = data.tree || [];
      dispatch(setTree(nextTree));
      setPreviewTree(nextTree);

      // Detect whether project has static HTML files vs Node/React package.json
      const hasFile = (nodes, predicate) => {
        for (const n of nodes || []) {
          if (n.type === 'file' && predicate(n)) return true;
          if (n.type === 'folder' && hasFile(n.children, predicate)) return true;
        }
        return false;
      };

      const hasHtml = hasFile(
        nextTree,
        (f) => f.name.toLowerCase() === 'index.html' || f.extension === 'html'
      );
      const hasPackageJson = hasFile(
        nextTree,
        (f) => f.name.toLowerCase() === 'package.json'
      );

      if (hasHtml) {
        dispatch(setEditorMode('preview'));
        setRunToken((n) => n + 1);
      } else if (hasPackageJson) {
        dispatch(setPanelVisibility({ showTerminal: true }));
      } else {
        dispatch(setEditorMode('preview'));
        setRunToken((n) => n + 1);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to run project'));
    } finally {
      setRunning(false);
    }
  }, [openTabs, projectId, dispatch]);

  // Live updates as AI agent streams file_changed SSE events
  const handleAiFileChanged = useCallback(
    async (payload) => {
      await loadTree();
      if (payload?.action === 'delete' && payload?.item?._id) {
        dispatch(removeTabIfDeleted(payload.item._id));
      } else if (
        (payload?.action === 'create' || payload?.action === 'update') &&
        payload?.type === 'file' &&
        payload?.item?._id
      ) {
        dispatch(openTab(payload.item));
      }
    },
    [dispatch, loadTree]
  );

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-950 text-zinc-300 text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" /> Loading workspace...
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden">
      <Navbar
        rightSlot={
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/dashboard"
              className="p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <span className="text-sm font-medium truncate max-w-[200px]">
              {project?.name || 'Workspace'}
            </span>
          </div>
        }
      />

      {error && (
        <div className="px-4 py-1.5 bg-red-500/15 border-b border-red-500/30 text-red-400 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="underline" type="button">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Activity Bar */}
        <div className="w-11 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 flex flex-col items-center py-2 gap-1 shrink-0">
          <button
            onClick={() => dispatch(toggleExplorer())}
            className={`p-2 rounded-lg transition ${
              showExplorer
                ? 'bg-indigo-500/15 text-indigo-500'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Toggle Explorer"
            type="button"
          >
            <Files className="w-4 h-4" />
          </button>
          <button
            onClick={() => dispatch(toggleAiPanel())}
            className={`p-2 rounded-lg transition ${
              showAiPanel
                ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Toggle Agent Chat"
            type="button"
          >
            <MessageSquareCode className="w-4 h-4" />
          </button>
          <button
            onClick={() => dispatch(toggleTerminal())}
            className={`p-2 rounded-lg transition ${
              showTerminal
                ? 'bg-indigo-500/15 text-indigo-500'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
            title="Toggle Terminal"
            type="button"
          >
            <TerminalIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Explorer */}
        {showExplorer && (
          <div className="w-56 max-w-[42vw] shrink-0 h-full overflow-hidden">
            <FileExplorer
              onOpenFile={handleOpenFile}
              onCreateItem={handleCreateItem}
              onRenameItem={handleRenameItem}
              onDeleteItem={handleDeleteItem}
              onRefresh={loadTree}
              onClose={() => dispatch(toggleExplorer())}
            />
          </div>
        )}

        {/* Center Editor + Bottom Terminal */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-hidden">
            <EditorPanel
              onSaveTab={handleSaveTab}
              onRunProject={handleRunProject}
              running={running}
              runToken={runToken}
              previewTree={previewTree}
            />
          </div>
          {showTerminal && (
            <div className="h-56 shrink-0 overflow-hidden">
              <TerminalPanel projectId={projectId} />
            </div>
          )}
        </div>

        {/* Right AI Chat */}
        {showAiPanel && (
          <div className="w-72 lg:w-80 max-w-[45vw] shrink-0 h-full overflow-hidden">
            <AiChatPanel
              projectId={projectId}
              onFileChanged={handleAiFileChanged}
              onClose={() => dispatch(toggleAiPanel())}
            />
          </div>
        )}
      </div>
    </div>
  );
}
