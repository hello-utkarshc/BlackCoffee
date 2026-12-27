import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
  name: "user",

  initialState: {
    userData: null,
    otherUsers: null,
    selectedUser: null,

    // Group chat state
    groups: [],
    selectedGroup: null,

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

      if (action.payload) {
        state.selectedGroup = null;
      }
    },

    setGroups: (state, action) => {
      state.groups = action.payload || [];
    },

    setSelectedGroup: (state, action) => {
      state.selectedGroup = action.payload;

      if (action.payload) {
        state.selectedUser = null;
      }
    },

    updateGroupUnreadCount: (state, action) => {
      const { groupId, count } = action.payload;

      state.groups = state.groups.map(group =>
        String(group._id) === String(groupId)
          ? {
              ...group,
              unreadCounts: {
                ...(group.unreadCounts || {}),
                [String(state.userData?._id)]: count
              }
            }
          : group
      );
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
  setGroups,
  setSelectedGroup,
  updateGroupUnreadCount,
  setSocket,
  setOnlineUsers,
  setSearchData,
  updateUnreadCount
} = userSlice.actions;

export default userSlice.reducer;