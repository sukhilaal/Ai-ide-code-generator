import { createSlice } from '@reduxjs/toolkit';

function loadTheme() {
  try {
    const saved = localStorage.getItem('ai_ide_theme');
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: loadTheme(),
    showExplorer: true,
    showAiPanel: true,
    showTerminal: true,
  },
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('ai_ide_theme', state.theme);
      } catch {
        // ignore
      }
    },
    toggleExplorer(state) {
      state.showExplorer = !state.showExplorer;
    },
    toggleAiPanel(state) {
      state.showAiPanel = !state.showAiPanel;
    },
    toggleTerminal(state) {
      state.showTerminal = !state.showTerminal;
    },
    setPanelVisibility(state, action) {
      Object.assign(state, action.payload);
    },
  },
});

export const {
  toggleTheme,
  toggleExplorer,
  toggleAiPanel,
  toggleTerminal,
  setPanelVisibility,
} = uiSlice.actions;

export default uiSlice.reducer;
