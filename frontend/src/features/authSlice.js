import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';

function getError(error, defaultMessage) {
  if (!error.response) {
    return { message: 'Server is not reachable. Check your connection', errors: {} };
  }

  const data = error.response.data || {};
  return {
    message: data.error || defaultMessage,
    errors: data.errors || {},
    notConfirmed: Boolean(data.not_confirmed),
  };
}

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/auth/login', credentials);
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Login failed'));
    }
  },
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Registration failed'));
    }
  },
);

export const fetchMe = createAsyncThunk(
  'auth/me',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/auth/me');
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Could not load user'));
    }
  },
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async () => {
    try {
      await axiosClient.post('/auth/logout');
    } catch {}
  },
);

export const confirmEmail = createAsyncThunk(
  'auth/confirmEmail',
  async (token, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get(`/auth/confirm-email/${token}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Confirmation failed'));
    }
  },
);

export const resendConfirm = createAsyncThunk(
  'auth/resendConfirm',
  async (email, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/auth/confirm-email/resend', { email });
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Could not send the letter'));
    }
  },
);

export const passwordReset = createAsyncThunk(
  'auth/passwordReset',
  async (email, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/auth/password-reset', { email });
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Reset failed'));
    }
  },
);

export const confirmPasswordReset = createAsyncThunk(
  'auth/confirmPasswordReset',
  async ({ token, newPassword, passwordConfirm }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post(`/auth/password-reset/${token}`, {
        new_password: newPassword,
        password_confirm: passwordConfirm,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(getError(error, 'Reset password failed'));
    }
  },
);

function setLoading(state) {
  state.status = 'loading';
  state.error = null;
  state.errors = {};
  state.message = null;
  state.notConfirmed = false;
}

function setFailed(state, action) {
  state.status = 'failed';
  state.error = action.payload.message;
  state.errors = action.payload.errors;
  state.notConfirmed = action.payload.notConfirmed;
}

function setMessage(state, action) {
  state.status = 'succeed';
  state.message = action.payload.message;
}

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: localStorage.getItem('token') || null,
    user: null,
    status: 'idle',
    message: null,
    error: null,
    errors: {},
    notConfirmed: false,
  },
  reducers: {
    resetStatus(state) {
      state.status = 'idle';
      state.error = null;
      state.errors = {};
      state.message = null;
      state.notConfirmed = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, setLoading)
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'succeed';
        state.token = action.payload.token;
        state.user = action.payload.user;
        localStorage.setItem('token', action.payload.token);
      })
      .addCase(loginUser.rejected, setFailed)

      .addCase(registerUser.pending, setLoading)
      .addCase(registerUser.fulfilled, setMessage)
      .addCase(registerUser.rejected, setFailed)

      .addCase(fetchMe.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.status = 'succeed'; 
      })
      .addCase(fetchMe.rejected, (state) => {
        state.token = null;
        state.user = null;
        state.status = 'failed'; 
        localStorage.removeItem('token');
      })

      .addCase(logoutUser.fulfilled, (state) => {
        state.token = null;
        state.user = null;
        state.status = 'idle';
        localStorage.removeItem('token');
      })

      .addCase(confirmEmail.pending, setLoading)
      .addCase(confirmEmail.fulfilled, setMessage)
      .addCase(confirmEmail.rejected, setFailed)

      .addCase(resendConfirm.pending, (state) => {
        state.error = null;
        state.message = null;
      })
      .addCase(resendConfirm.fulfilled, (state, action) => {
        state.message = action.payload.message;
        state.notConfirmed = false;
      })
      .addCase(resendConfirm.rejected, (state, action) => {
        state.error = action.payload.message;
      })

      .addCase(passwordReset.pending, setLoading)
      .addCase(passwordReset.fulfilled, setMessage)
      .addCase(passwordReset.rejected, setFailed)

      .addCase(confirmPasswordReset.pending, setLoading)
      .addCase(confirmPasswordReset.fulfilled, setMessage)
      .addCase(confirmPasswordReset.rejected, setFailed);
  },
});

export const { resetStatus } = authSlice.actions;
export default authSlice.reducer;
