
import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
  name: "message",

  initialState: {
    messages: null
  },

  reducers: {
    setMessages: (state, action) => {
      state.messages = action.payload;
    },

    addMessage: (state, action) => {
      if (!state.messages) {
        state.messages = [];
      }

      const newMessage = action.payload;

      const alreadyExists = state.messages.some(
        message => message._id === newMessage._id
      );

      if (!alreadyExists) {
        state.messages.push(newMessage);
      }
    },

    updateMessagesStatus: (state, action) => {
      const { receiverId, delivered, read } = action.payload;

      if (!state.messages) return;

      state.messages = state.messages.map(message => {
        if (String(message.receiver) !== String(receiverId)) {
          return message;
        }

        return {
          ...message,
          ...(delivered !== undefined && { delivered }),
          ...(read !== undefined && { read })
        };
      });
    }
  }
});

export const {
  setMessages,
  addMessage,
  updateMessagesStatus
} = messageSlice.actions;

export default messageSlice.reducer;
