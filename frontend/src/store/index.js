import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice.js';
import projectReducer from './projectSlice.js';
import editorReducer from './editorSlice.js';
import uiReducer from './uiSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    projects: projectReducer,
    editor: editorReducer,
    ui: uiReducer,
  },
});
