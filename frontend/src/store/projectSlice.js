import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api, getErrorMessage } from '../lib/api.js';

export const fetchProjects = createAsyncThunk(
  'projects/fetchAll',
  async (filter = 'all', { rejectWithValue }) => {
    try {
      const endpoint = filter === 'starred' ? '/api/project/starred' : '/api/project';
      const { data } = await api.get(endpoint);
      return data.projects || [];
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to load projects'));
    }
  }
);

export const createProject = createAsyncThunk(
  'projects/create',
  async ({ name, description }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/api/project', { name, description });
      return data.project;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to create project'));
    }
  }
);

export const toggleStarProject = createAsyncThunk(
  'projects/toggleStar',
  async ({ id, starred }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/api/project/${id}/star`, { starred });
      return data.project;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to update star status'));
    }
  }
);

export const deleteProject = createAsyncThunk(
  'projects/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/api/project/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to delete project'));
    }
  }
);

const projectSlice = createSlice({
  name: 'projects',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(toggleStarProject.fulfilled, (state, action) => {
        const idx = state.items.findIndex((p) => p._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.items = state.items.filter((p) => p._id !== action.payload);
      });
  },
});

export default projectSlice.reducer;
