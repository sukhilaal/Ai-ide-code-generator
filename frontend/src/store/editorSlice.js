import { createSlice } from '@reduxjs/toolkit';

const editorSlice = createSlice({
  name: 'editor',
  initialState: {
    tree: [],
    tabs: [], // { _id, name, language, extension, content, savedContent, dirty }
    activeTabId: null,
    selectedFolderId: null,
    expandedIds: [],
    mode: 'editor', // 'editor' | 'preview'
    saveStatus: 'idle', // 'idle' | 'saving' | 'saved'
  },
  reducers: {
    resetEditor(state) {
      state.tree = [];
      state.tabs = [];
      state.activeTabId = null;
      state.selectedFolderId = null;
      state.expandedIds = [];
      state.mode = 'editor';
      state.saveStatus = 'idle';
    },
    setTree(state, action) {
      state.tree = action.payload || [];
      if (state.expandedIds.length === 0 && state.tree.length > 0) {
        const root = state.tree[0];
        if (root?.type === 'folder') {
          state.expandedIds = [root._id];
        }
      }
    },
    toggleExpand(state, action) {
      const id = action.payload;
      if (state.expandedIds.includes(id)) {
        state.expandedIds = state.expandedIds.filter((x) => x !== id);
      } else {
        state.expandedIds.push(id);
      }
    },
    ensureExpanded(state, action) {
      const id = action.payload;
      if (id && !state.expandedIds.includes(id)) {
        state.expandedIds.push(id);
      }
    },
    setSelectedFolder(state, action) {
      state.selectedFolderId = action.payload;
    },
    openTab(state, action) {
      const file = action.payload;
      if (!file || !file._id) return;
      const existing = state.tabs.find((t) => t._id === file._id);
      if (existing) {
        // Update content from disk/AI only if tab is clean
        if (!existing.dirty && file.content !== undefined) {
          existing.content = file.content;
          existing.savedContent = file.content;
        }
        existing.name = file.name || existing.name;
        existing.language = file.language || existing.language;
      } else {
        const content = file.content ?? '';
        state.tabs.push({
          _id: file._id,
          name: file.name,
          language: file.language || 'plaintext',
          extension: file.extension || '',
          content,
          savedContent: content,
          dirty: false,
        });
      }
      state.activeTabId = file._id;
    },
    closeTab(state, action) {
      const id = action.payload;
      const idx = state.tabs.findIndex((t) => t._id === id);
      if (idx === -1) return;
      state.tabs.splice(idx, 1);
      if (state.activeTabId === id) {
        const next = state.tabs[idx] || state.tabs[idx - 1] || null;
        state.activeTabId = next ? next._id : null;
      }
    },
    setActiveTab(state, action) {
      state.activeTabId = action.payload;
    },
    updateTabContent(state, action) {
      const { id, content } = action.payload;
      const tab = state.tabs.find((t) => t._id === id);
      if (!tab) return;
      tab.content = content;
      tab.dirty = content !== tab.savedContent;
    },
    syncTabFromServer(state, action) {
      const file = action.payload;
      const tab = state.tabs.find((t) => t._id === file._id);
      if (!tab) return;
      tab.name = file.name;
      tab.language = file.language || tab.language;
      if (file.content !== undefined) {
        tab.content = file.content;
        tab.savedContent = file.content;
        tab.dirty = false;
      }
    },
    markTabSaved(state, action) {
      const { id, content } = action.payload;
      const tab = state.tabs.find((t) => t._id === id);
      if (!tab) return;
      tab.savedContent = content;
      tab.dirty = tab.content !== tab.savedContent;
    },
    removeTabIfDeleted(state, action) {
      const id = action.payload;
      const idx = state.tabs.findIndex((t) => t._id === id);
      if (idx === -1) return;
      state.tabs.splice(idx, 1);
      if (state.activeTabId === id) {
        state.activeTabId = state.tabs[0]?._id || null;
      }
    },
    setEditorMode(state, action) {
      state.mode = action.payload;
    },
    setSaveStatus(state, action) {
      state.saveStatus = action.payload;
    },
  },
});

export const {
  resetEditor,
  setTree,
  toggleExpand,
  ensureExpanded,
  setSelectedFolder,
  openTab,
  closeTab,
  setActiveTab,
  updateTabContent,
  syncTabFromServer,
  markTabSaved,
  removeTabIfDeleted,
  setEditorMode,
  setSaveStatus,
} = editorSlice.actions;

export default editorSlice.reducer;
