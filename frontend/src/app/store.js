import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/authSlice';
import calendarReducer from '../features/calendarSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    calendars: calendarReducer,
  },
});
