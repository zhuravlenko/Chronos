import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';

const errMsg = (e) => e.response?.data?.message ?? e.message;

export const fetchCalendars = createAsyncThunk('calendars/fetch', async (_, { rejectWithValue }) => {
  try {
    const { data } = await axiosClient.get('users/me/calendars');
    return data;
  } catch (e) {
    return rejectWithValue(errMsg(e));
  }
});

const slice = createSlice({
  name: 'calendars',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchCalendars.pending, (s) => { s.status = 'loading'; s.error = null; })
     .addCase(fetchCalendars.fulfilled, (s, a) => { s.status = 'succeeded'; s.items = a.payload; })
     .addCase(fetchCalendars.rejected, (s, a) => { s.status = 'failed'; s.error = a.payload; });
  },
});

export default slice.reducer;