
import React, { useEffect, useRef, useState } from 'react'
import { IoIosArrowRoundBack } from "react-icons/io"
import dp from "../assets/dp.webp"
import { useDispatch, useSelector } from 'react-redux'
import { setSelectedUser } from '../redux/userSlice'
import { RiEmojiStickerLine, RiSendPlane2Fill } from "react-icons/ri"
import { FaImages } from "react-icons/fa6"
import { RxCross2 } from "react-icons/rx"
import { BsThreeDotsVertical } from "react-icons/bs"
import EmojiPicker from 'emoji-picker-react'
import SenderMessage from './SenderMessage'
import ReceiverMessage from './ReceiverMessage'
import axios from 'axios'
import { serverUrl } from '../main'
import {
  addMessage,
  setMessages,
  updateMessagesStatus
} from '../redux/messageSlice'

const getDateLabel = (date) => {
  const messageDate = new Date(date)

  if (isNaN(messageDate.getTime())) return ''

  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  const isSameDay = (first, second) =>
    first.getDate() === second.getDate() &&
    first.getMonth() === second.getMonth() &&
    first.getFullYear() === second.getFullYear()

  if (isSameDay(messageDate, today)) return 'Today'
  if (isSameDay(messageDate, yesterday)) return 'Yesterday'

  return messageDate.toLocaleDateString([], {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

function MessageArea() {
  const {
    selectedUser,
    userData,
    socket,
    onlineUsers
  } = useSelector(state => state.user)

  const { messages } = useSelector(state => state.message)

  const dispatch = useDispatch()

  const [showPicker, setShowPicker] = useState(false)
  const [input, setInput] = useState('')
  const [frontendImage, setFrontendImage] = useState(null)
  const [backendImage, setBackendImage] = useState(null)
  const [isTyping, setIsTyping] = useState(false)
  const [activeMenuId, setActiveMenuId] = useState(null)
  const [deletingMessageId, setDeletingMessageId] = useState(null)

  const typingTimeoutRef = useRef(null)
  const remoteTypingTimeoutRef = useRef(null)
  const image = useRef()
  const bottomRef = useRef()

  // IMAGE HANDLING
  const handleImage = (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    if (frontendImage) {
      URL.revokeObjectURL(frontendImage)
    }

    setBackendImage(file)
    setFrontendImage(URL.createObjectURL(file))
  }

  // SEND MESSAGE
  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!input.trim() && !backendImage) return
    if (!selectedUser?._id) return

    try {
      const formData = new FormData()

      formData.append("message", input)

      if (backendImage) {
        formData.append("image", backendImage)
      }

      const result = await axios.post(
        `${serverUrl}/api/message/send/${selectedUser._id}`,
        formData,
        { withCredentials: true }
      )

      dispatch(addMessage(result.data))

      setInput('')
      setFrontendImage(null)
      setBackendImage(null)

      if (image.current) {
        image.current.value = ''
      }
    } catch (error) {
      console.error("Message sending error:", error)
    }
  }

  // DELETE MESSAGE FOR ME
  const handleDeleteForMe = async (messageId) => {
    try {
      setDeletingMessageId(messageId)

      await axios.delete(
        `${serverUrl}/api/message/delete/me/${messageId}`,
        { withCredentials: true }
      )

      dispatch(setMessages(
        (messages || []).filter(
          mess => String(mess._id) !== String(messageId)
        )
      ))

      setActiveMenuId(null)

    } catch (error) {
      console.error(
        "Delete message for me error:",
        error.response?.data || error
      )
      alert(error.response?.data?.message || "Unable to delete message")
    } finally {
      setDeletingMessageId(null)
    }
  }

  // DELETE MESSAGE FOR EVERYONE
  const handleDeleteForEveryone = async (messageId) => {
    try {
      setDeletingMessageId(messageId)

      await axios.delete(
        `${serverUrl}/api/message/delete/everyone/${messageId}`,
        { withCredentials: true }
      )

      dispatch(setMessages(
        (messages || []).map(mess =>
          String(mess._id) === String(messageId)
            ? {
                ...mess,
                message: '',
                image: '',
                deletedForEveryone: true
              }
            : mess
        )
      ))

      setActiveMenuId(null)

    } catch (error) {
      console.error(
        "Delete message for everyone error:",
        error.response?.data || error
      )
      alert(error.response?.data?.message || "Unable to delete message")
    } finally {
      setDeletingMessageId(null)
    }
  }

  // EMOJI PICKER
  const onEmojiClick = (emojiData) => {
    setInput(prev => prev + emojiData.emoji)
    setShowPicker(false)
  }

  // RECEIVE NEW MESSAGES
  useEffect(() => {
    if (!socket || !selectedUser?._id) return

    const selectedUserId = selectedUser._id

    const handleNewMessage = (mess) => {
      if (
        String(mess.sender) === String(selectedUserId) ||
        String(mess.receiver) === String(selectedUserId)
      ) {
        dispatch(addMessage(mess))
      }
    }

    socket.on("newMessage", handleNewMessage)

    return () => {
      socket.off("newMessage", handleNewMessage)
    }
  }, [socket, selectedUser?._id, dispatch])

  // DELIVERY AND READ RECEIPTS
  useEffect(() => {
    if (!socket) return

    const handleDelivered = ({ receiverId }) => {
      dispatch(updateMessagesStatus({
        receiverId,
        delivered: true
      }))
    }

    const handleRead = ({ readerId }) => {
      dispatch(updateMessagesStatus({
        receiverId: readerId,
        delivered: true,
        read: true
      }))
    }

    socket.on("messagesDelivered", handleDelivered)
    socket.on("messagesRead", handleRead)

    return () => {
      socket.off("messagesDelivered", handleDelivered)
      socket.off("messagesRead", handleRead)
    }
  }, [socket, dispatch])

  // REAL-TIME MESSAGE DELETION EVENTS
  useEffect(() => {
    if (!socket) return

    const handleDeleteForMe = ({ messageId }) => {
      dispatch(setMessages(
        (messages || []).filter(
          mess => String(mess._id) !== String(messageId)
        )
      ))

      setActiveMenuId(null)
    }

    const handleDeleteForEveryone = ({ messageId }) => {
      dispatch(setMessages(
        (messages || []).map(mess =>
          String(mess._id) === String(messageId)
            ? {
                ...mess,
                message: '',
                image: '',
                deletedForEveryone: true
              }
            : mess
        )
      ))

      setActiveMenuId(null)
    }

    socket.on("messageDeletedForMe", handleDeleteForMe)
    socket.on("messageDeletedForEveryone", handleDeleteForEveryone)

    return () => {
      socket.off("messageDeletedForMe", handleDeleteForMe)
      socket.off("messageDeletedForEveryone", handleDeleteForEveryone)
    }
  }, [socket, messages, dispatch])

  // TYPING INDICATOR
  useEffect(() => {
    if (!socket || !selectedUser?._id) {
      setIsTyping(false)
      return
    }

    const selectedUserId = selectedUser._id

    const handleTyping = ({ senderId }) => {
      if (String(senderId) !== String(selectedUserId)) return

      setIsTyping(true)

      clearTimeout(remoteTypingTimeoutRef.current)

      remoteTypingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false)
      }, 2500)
    }

    const handleStopTyping = ({ senderId }) => {
      if (String(senderId) !== String(selectedUserId)) return

      clearTimeout(remoteTypingTimeoutRef.current)
      setIsTyping(false)
    }

    socket.on("typing", handleTyping)
    socket.on("stopTyping", handleStopTyping)

    return () => {
      socket.off("typing", handleTyping)
      socket.off("stopTyping", handleStopTyping)

      clearTimeout(remoteTypingTimeoutRef.current)
      setIsTyping(false)
    }
  }, [socket, selectedUser?._id])

  // AUTO SCROLL
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    })
  }, [messages])

  // CLEAN UP IMAGE URL
  useEffect(() => {
    return () => {
      if (frontendImage) {
        URL.revokeObjectURL(frontendImage)
      }
    }
  }, [frontendImage])

  // CLEAN UP TYPING TIMEOUT
  useEffect(() => {
    return () => {
      clearTimeout(typingTimeoutRef.current)
      clearTimeout(remoteTypingTimeoutRef.current)
    }
  }, [])

  return (
    <div
      className={`lg:w-[70%] w-full h-full min-w-0 bg-[#0b0a09] border-l border-[#ffffff0d] overflow-hidden ${
        selectedUser ? "flex" : "hidden lg:flex"
      } flex-col relative`}
    >
      {selectedUser ? (
        <>
          {/* CHAT HEADER */}
          <header className="h-[76px] shrink-0 px-4 sm:px-7 flex items-center gap-3 border-b border-[#ffffff10] bg-[#100e0c]">

            <button
              onClick={() => {
                dispatch(setSelectedUser(null))
                setShowPicker(false)
                setActiveMenuId(null)
              }}
              className="lg:hidden text-[#a69a8d] hover:text-[#e6b987] transition"
              aria-label="Back to conversations"
            >
              <IoIosArrowRoundBack className="text-3xl" />
            </button>

            <img
              src={selectedUser.image || dp}
              alt=""
              className="w-11 h-11 rounded-full object-cover border border-[#c58b5550]"
            />

            <div className="flex-1 min-w-0">
              <h2 className="text-[#f4eee7] text-sm sm:text-base font-semibold truncate">
                {selectedUser.name || selectedUser.userName || "User"}
              </h2>

              <p className="text-xs mt-1 flex items-center gap-1.5 text-[#8e8175]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    onlineUsers?.includes(selectedUser._id)
                      ? "bg-[#8fbd83]"
                      : "bg-[#786e64]"
                  }`}
                />

                {isTyping ? (
                  <span className="flex items-center gap-1 text-[#dda36b]">
                    Typing
                    <span className="animate-bounce">.</span>
                    <span className="animate-bounce [animation-delay:150ms]">.</span>
                    <span className="animate-bounce [animation-delay:300ms]">.</span>
                  </span>
                ) : (
                  onlineUsers?.includes(selectedUser._id)
                    ? "Online"
                    : "Offline"
                )}
              </p>
            </div>

            <span className="hidden sm:block text-[#786e64] text-xs tracking-wide">
              BLACKCOFFEE
            </span>
          </header>

          {/* MESSAGES */}
          <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-7 py-6">
            <div className="flex flex-col gap-5">

              {messages?.map((mess, index) => {
                const currentDate = getDateLabel(mess.createdAt)

                const previousMessage =
                  index > 0 ? messages[index - 1] : null

                const previousDate = previousMessage
                  ? getDateLabel(previousMessage.createdAt)
                  : null

                const isOwnMessage =
                  String(mess.sender) === String(userData?._id)

                const isPreviousSameSender =
                  previousMessage &&
                  String(previousMessage.sender) === String(mess.sender)

                const timeDifference = previousMessage
                  ? new Date(mess.createdAt).getTime() -
                    new Date(previousMessage.createdAt).getTime()
                  : Infinity

                const isSameGroup =
                  isPreviousSameSender &&
                  previousDate === currentDate &&
                  timeDifference >= 0 &&
                  timeDifference <= 5 * 60 * 1000

                const nextMessage = messages[index + 1]

                const isNextSameSender =
                  nextMessage &&
                  String(nextMessage.sender) === String(mess.sender)

                const nextDate = nextMessage
                  ? getDateLabel(nextMessage.createdAt)
                  : null

                const nextTimeDifference = nextMessage
                  ? new Date(nextMessage.createdAt).getTime() -
                    new Date(mess.createdAt).getTime()
                  : Infinity

                const isLastInGroup =
                  !isNextSameSender ||
                  nextDate !== currentDate ||
                  nextTimeDifference < 0 ||
                  nextTimeDifference > 5 * 60 * 1000

                const isDeleting = deletingMessageId === mess._id

                return (
                  <React.Fragment key={mess._id || index}>

                    {currentDate && currentDate !== previousDate && (
                      <div className="flex justify-center py-2">
                        <span className="px-4 py-1.5 rounded-full bg-[#211c17] border border-[#ffffff10] text-[#a69a8d] text-[11px] tracking-wide">
                          {currentDate}
                        </span>
                      </div>
                    )}

                    <div className={`flex flex-col ${isSameGroup ? 'mt-[-14px]' : ''}`}>

                      <div className="relative group">

                        {mess.deletedForEveryone ? (
                          <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} w-full`}>
                            <div className="px-4 py-3 rounded-2xl bg-[#211c17] border border-[#ffffff0d] text-[#94877b] text-sm italic">
                              This message was deleted.
                            </div>
                          </div>
                        ) : (
                          <>
                            {isOwnMessage ? (
                              <SenderMessage
                                image={mess.image}
                                message={mess.message}
                                createdAt={mess.createdAt}
                                showAvatar={isLastInGroup}
                                delivered={mess.delivered}
                                read={mess.read}
                              />
                            ) : (
                              <ReceiverMessage
                                image={mess.image}
                                message={mess.message}
                                createdAt={mess.createdAt}
                                showAvatar={isLastInGroup}
                              />
                            )}

                            {/* MESSAGE MENU BUTTON */}
                            <button
                              type="button"
                              onClick={() => setActiveMenuId(
                                activeMenuId === mess._id ? null : mess._id
                              )}
                              disabled={isDeleting}
                              className={`absolute top-0 z-20 w-8 h-8 rounded-full bg-[#30251d] border border-[#ffffff15] text-[#c5b5a5] flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition ${
                                isOwnMessage ? 'right-1' : 'left-1'
                              }`}
                              aria-label="Message options"
                            >
                              <BsThreeDotsVertical />
                            </button>

                            {/* MESSAGE MENU */}
                            {activeMenuId === mess._id && (
                              <div className={`absolute top-9 z-30 w-48 rounded-xl bg-[#211c17] border border-[#ffffff18] shadow-2xl p-1 ${
                                isOwnMessage ? 'right-1' : 'left-1'
                              }`}>

                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDeleteForMe(mess._id)}
                                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#eee5dc] hover:bg-[#30251d] disabled:opacity-50"
                                >
                                  {isDeleting ? "Deleting..." : "Delete for me"}
                                </button>

                                {isOwnMessage && (
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => handleDeleteForEveryone(mess._id)}
                                    className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#e5a08e] hover:bg-[#38231e] disabled:opacity-50"
                                  >
                                    Delete for everyone
                                  </button>
                                )}

                              </div>
                            )}
                          </>
                        )}

                      </div>
                    </div>
                  </React.Fragment>
                )
              })}

              <div ref={bottomRef} />

            </div>
          </main>

          {/* IMAGE PREVIEW */}
          {frontendImage && (
            <div className="shrink-0 px-5 pb-2">
              <div className="relative w-fit">
                <img
                  src={frontendImage}
                  alt="Selected attachment"
                  className="w-20 h-20 rounded-xl object-cover border border-[#c58b5550]"
                />

                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(frontendImage)
                    setFrontendImage(null)
                    setBackendImage(null)

                    if (image.current) {
                      image.current.value = ''
                    }
                  }}
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#30251d] text-[#f4eee7] flex items-center justify-center border border-[#ffffff20]"
                  aria-label="Remove image"
                >
                  <RxCross2 className="text-sm" />
                </button>
              </div>
            </div>
          )}

          {/* EMOJI PICKER */}
          {showPicker && (
            <div className="absolute bottom-[90px] left-4 z-50 shadow-2xl">
              <EmojiPicker
                width={280}
                height={350}
                onEmojiClick={onEmojiClick}
                theme="dark"
              />
            </div>
          )}

          {/* MESSAGE COMPOSER */}
          <footer className="shrink-0 px-3 sm:px-7 py-4 border-t border-[#ffffff0d] bg-[#100e0c]">
            <form
              onSubmit={handleSendMessage}
              className="w-full min-h-[54px] flex items-center gap-3 px-3 sm:px-4 rounded-2xl bg-[#211c17] border border-[#ffffff12] focus-within:border-[#c58b5570] transition"
            >
              <button
                type="button"
                onClick={() => setShowPicker(prev => !prev)}
                className="text-[#a69a8d] hover:text-[#e6b987] transition shrink-0"
                aria-label="Open emoji picker"
              >
                <RiEmojiStickerLine className="text-xl" />
              </button>

              <input
                type="file"
                accept="image/*"
                ref={image}
                hidden
                onChange={handleImage}
              />

              <input
                type="text"
                value={input}
                onChange={(e) => {
                  const value = e.target.value
                  setInput(value)

                  if (!socket || !selectedUser?._id) return

                  if (value.trim()) {
                    socket.emit("typing", {
                      receiverId: selectedUser._id
                    })

                    clearTimeout(typingTimeoutRef.current)

                    typingTimeoutRef.current = setTimeout(() => {
                      socket.emit("stopTyping", {
                        receiverId: selectedUser._id
                      })
                    }, 1200)

                  } else {
                    clearTimeout(typingTimeoutRef.current)

                    socket.emit("stopTyping", {
                      receiverId: selectedUser._id
                    })
                  }
                }}
                onFocus={() => {
                  setShowPicker(false)
                  setActiveMenuId(null)
                }}
                placeholder="Write a message..."
                className="flex-1 min-w-0 h-12 bg-transparent text-sm text-[#f4eee7] placeholder:text-[#786e64] outline-none"
              />

              <button
                type="button"
                onClick={() => image.current?.click()}
                className="text-[#a69a8d] hover:text-[#e6b987] transition shrink-0"
                aria-label="Attach image"
              >
                <FaImages className="text-lg" />
              </button>

              <button
                type="submit"
                disabled={!input.trim() && !backendImage}
                className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center bg-[#c58b55] text-[#17110c] hover:bg-[#dda36b] disabled:opacity-30 disabled:cursor-not-allowed transition"
                aria-label="Send message"
              >
                <RiSendPlane2Fill className="text-lg" />
              </button>
            </form>
          </footer>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center">

          <div className="w-20 h-20 rounded-3xl bg-[#211c17] border border-[#c58b5530] flex items-center justify-center mb-6">
            <span className="text-[#c58b55] text-4xl font-semibold">
              B
            </span>
          </div>

          <h1 className="text-[#f4eee7] text-2xl sm:text-3xl font-semibold tracking-tight">
            Welcome to BlackCoffee
          </h1>

          <p className="text-[#8e8175] text-sm sm:text-base mt-3 max-w-sm leading-relaxed">
            A quieter place to connect. Choose a conversation and make it meaningful.
          </p>

          <div className="w-12 h-px bg-[#c58b55] mt-7 opacity-60" />
        </div>
      )}
    </div>
  )
}

export default MessageArea
