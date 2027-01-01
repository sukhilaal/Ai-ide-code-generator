import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Editor from '@monaco-editor/react';
import { X, Save, Check, Eye, Code2, Loader2, Play } from 'lucide-react';
import {
  setActiveTab,
  closeTab,
  updateTabContent,
  setEditorMode,
} from '../store/editorSlice.js';
import { FileIcon } from './FileIcon.jsx';
import PreviewPane from './PreviewPane.jsx';

export default function EditorPanel({ onSaveTab, onRunProject, running = false, runToken = 0, previewTree }) {
  const dispatch = useDispatch();
  const { tabs, activeTabId, mode, saveStatus, tree } = useSelector((s) => s.editor);
  const theme = useSelector((s) => s.ui.theme);

  const activeTab = tabs.find((t) => t._id === activeTabId) || null;

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (activeTab) {
          onSaveTab(activeTab);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, onSaveTab]);

  return (
    <div className="h-full flex flex-col bg-white dark:bg-zinc-950 min-w-0">
      {/* Tabs + Mode toggle bar */}
      <div className="h-9 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-between shrink-0 overflow-hidden">
        <div className="flex items-center overflow-x-auto no-scrollbar h-full flex-1 min-w-0">
          {tabs.map((tab) => {
            const isActive = tab._id === activeTabId;
            return (
              <div
                key={tab._id}
                onClick={() => {
                  dispatch(setActiveTab(tab._id));
                  dispatch(setEditorMode('editor'));
                }}
                className={`group h-full px-3 flex items-center gap-2 text-xs border-r border-zinc-200 dark:border-zinc-800 cursor-pointer shrink-0 select-none transition ${
                  isActive
                    ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border-t-2 border-t-[#0C75CC]'
                    : 'text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60'
                }`}
              >
                <FileIcon name={tab.name} className="w-3.5 h-3.5" />
                <span className="max-w-[140px] truncate">{tab.name}</span>
                {tab.dirty ? (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-400"
                    title="Unsaved changes"
                  />
                ) : null}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    dispatch(closeTab(tab._id));
                  }}
                  className="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 opacity-60 hover:opacity-100"
                  type="button"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 px-2 shrink-0 border-l border-zinc-200 dark:border-zinc-800">
          {onRunProject && (
            <button
              onClick={onRunProject}
              disabled={running}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-60 transition shadow-sm"
              type="button"
              title="Save, compile, and run all project files"
            >
              {running ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>Run</span>
            </button>
          )}

          {activeTab && mode === 'editor' && (
            <button
              onClick={() => onSaveTab(activeTab)}
              disabled={saveStatus === 'saving'}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#065AA6] hover:bg-[#0C75CC] text-white disabled:opacity-60 transition cursor-pointer"
              type="button"
              title="Save (Ctrl/Cmd + S)"
            >
              {saveStatus === 'saving' ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : saveStatus === 'saved' ? (
                <Check className="w-3 h-3" />
              ) : (
                <Save className="w-3 h-3" />
              )}
              <span>{saveStatus === 'saved' ? 'Saved' : 'Save'}</span>
            </button>
          )}

          <div className="flex items-center rounded-md bg-zinc-200 dark:bg-zinc-800 p-0.5">
            <button
              onClick={() => dispatch(setEditorMode('editor'))}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition ${
                mode === 'editor'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-500'
              }`}
              type="button"
            >
              <Code2 className="w-3 h-3" /> Editor
            </button>
            <button
              onClick={() => dispatch(setEditorMode('preview'))}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition ${
                mode === 'preview'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-500'
              }`}
              type="button"
            >
              <Eye className="w-3 h-3" /> Preview
            </button>
          </div>
        </div>
      </div>

      {/* Main area */}
      <div className="flex-1 min-h-0">
        {mode === 'preview' ? (
          <PreviewPane tree={previewTree || tree} tabs={tabs} runToken={runToken} />
        ) : activeTab ? (
          <Editor
            height="100%"
            language={activeTab.language || 'plaintext'}
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            value={activeTab.content}
            onChange={(val) =>
              dispatch(updateTabContent({ id: activeTab._id, content: val ?? '' }))
            }
            options={{
              fontSize: 13,
              fontFamily: "'JetBrains Mono', monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: 'on',
              padding: { top: 10 },
            }}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-zinc-500">
            <Code2 className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm font-medium text-zinc-400">Open a file to start editing</p>
            <p className="text-xs mt-1 max-w-sm">
              Select a file from the Explorer or ask the AI Agent to generate a complete app for you.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
