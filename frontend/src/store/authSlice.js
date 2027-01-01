import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { signInWithPopup, signOut } from 'firebase/auth';
import { api, getErrorMessage } from '../lib/api.js';
import { getFirebaseClientAuth, googleProvider } from '../lib/firebase.js';

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/api/auth/me');
      return data.user;
    } catch {
      return rejectWithValue(null);
    }
  }
);

export const loginWithGoogle = createAsyncThunk(
  'auth/loginWithGoogle',
  async (_, { rejectWithValue }) => {
    try {
      const auth = getFirebaseClientAuth();
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const { data } = await api.post('/api/auth/login', { idToken });
      return data.user;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Google sign-in failed'));
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logoutUser', async () => {
  try {
    await api.post('/api/auth/logout');
  } catch {
    // ignore
  }
  try {
    const auth = getFirebaseClientAuth();
    await signOut(auth);
  } catch {
    // ignore if firebase not initialized
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    loading: true,
    signingIn: false,
    error: null,
  },
  reducers: {
    setCredits(state, action) {
      if (state.user) {
        state.user.credits = action.payload;
      }
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.loading = false;
      })
      .addCase(loginWithGoogle.pending, (state) => {
        state.signingIn = true;
        state.error = null;
      })
      .addCase(loginWithGoogle.fulfilled, (state, action) => {
        state.user = action.payload;
        state.signingIn = false;
      })
      .addCase(loginWithGoogle.rejected, (state, action) => {
        state.signingIn = false;
        state.error = action.payload || 'Sign-in failed';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.error = null;
      });
  },
});

export const { setCredits, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
