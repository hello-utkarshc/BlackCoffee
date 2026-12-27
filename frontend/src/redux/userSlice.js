
import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
  name: "user",

  initialState: {
    userData: null,
    otherUsers: null,
    selectedUser: null,
    socket: null,
    onlineUsers: null,
    searchData: null
  },

  reducers: {
    setUserData: (state, action) => {
      state.userData = action.payload;
    },

    setOtherUsers: (state, action) => {
      state.otherUsers = action.payload;
    },

    setSelectedUser: (state, action) => {
      state.selectedUser = action.payload;
    },

    setSocket: (state, action) => {
      state.socket = action.payload;
    },

    setOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },

    setSearchData: (state, action) => {
      state.searchData = action.payload;
    },

    updateUnreadCount: (state, action) => {
      const { userId, count } = action.payload;

      if (state.otherUsers) {
        state.otherUsers = state.otherUsers.map(user =>
          String(user._id) === String(userId)
            ? { ...user, unreadCount: count }
            : user
        );
      }
    }
  }
});

export const {
  setUserData,
  setOtherUsers,
  setSelectedUser,
  setSocket,
  setOnlineUsers,
  setSearchData,
  updateUnreadCount
} = userSlice.actions;

export default userSlice.reducer;
