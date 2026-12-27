
import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import dp from "../assets/dp.webp"
import GroupSection from "./GroupSection"
import { IoIosSearch } from "react-icons/io"
import { RxCross2 } from "react-icons/rx"
import { BiLogOutCircle } from "react-icons/bi"
import { serverUrl } from '../main'
import axios from 'axios'
import {
  setOtherUsers,
  setGroups,
  setSelectedGroup,
  setSearchData,
  setSelectedUser,
  setUserData,
  updateUnreadCount
} from '../redux/userSlice'
import { useNavigate } from 'react-router-dom'

function SideBar() {
  const {
    userData,
    otherUsers,
    selectedUser,
    selectedGroup,
    onlineUsers,
    searchData,
    socket
  } = useSelector(state => state.user)

  const [input, setInput] = useState('')
  const dispatch = useDispatch()
  const navigate = useNavigate()

  // LOGOUT
  const handleLogOut = async () => {
    try {
      await axios.get(`${serverUrl}/api/auth/logout`, {
        withCredentials: true
      })

      dispatch(setUserData(null))
      dispatch(setOtherUsers(null))
      dispatch(setSelectedUser(null))
      dispatch(setGroups([]))
      dispatch(setSelectedGroup(null))

      navigate("/login")
    } catch (error) {
      console.log(error)
    }
  }

  // SEARCH USERS
  const handleSearch = async () => {
    try {
      const result = await axios.get(
        `${serverUrl}/api/user/search?query=${encodeURIComponent(input)}`,
        { withCredentials: true }
      )

      dispatch(setSearchData(result.data))
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    if (!input.trim()) {
      dispatch(setSearchData([]))
      return
    }

    const timer = setTimeout(() => {
      handleSearch()
    }, 300)

    return () => clearTimeout(timer)
  }, [input])

  // SELECT CONVERSATION
  const selectUser = (user) => {
    dispatch(setSelectedUser(user))

    dispatch(updateUnreadCount({
      userId: user._id,
      count: 0
    }))

    setInput('')
    dispatch(setSearchData([]))
  }

  // HANDLE INCOMING MESSAGES AND RECEIPTS
  useEffect(() => {
    if (!socket) return

    const handleIncomingMessage = async (message) => {
      const senderId = String(message.sender)
      const selectedUserId = String(selectedUser?._id || '')

      const isChatOpen = senderId === selectedUserId

      try {
        if (isChatOpen) {
          // Chat is open: mark incoming messages as read.
          await axios.patch(
            `${serverUrl}/api/message/read/${senderId}`,
            {},
            { withCredentials: true }
          )

          dispatch(updateUnreadCount({
            userId: senderId,
            count: 0
          }))
        } else {
          // Chat is closed: message has reached this user's device.
          await axios.patch(
            `${serverUrl}/api/message/delivered/${senderId}`,
            {},
            { withCredentials: true }
          )

          const sender = otherUsers?.find(
            user => String(user._id) === senderId
          )

          if (sender) {
            dispatch(updateUnreadCount({
              userId: senderId,
              count: (sender.unreadCount || 0) + 1
            }))
          }
        }
      } catch (error) {
        console.error("Message acknowledgement error:", error)
      }
    }

    socket.on("newMessage", handleIncomingMessage)

    return () => {
      socket.off("newMessage", handleIncomingMessage)
    }
  }, [socket, selectedUser?._id, otherUsers, dispatch])

  // ONLINE USERS
  const onlineList = otherUsers?.filter(user =>
    onlineUsers?.includes(user._id)
  ) || []

  return (
    <div className={`w-full lg:w-[30%] h-full flex flex-col overflow-hidden relative bg-[#100e0c] border-r border-[#ffffff10] ${
      !selectedUser && !selectedGroup ? "flex" : "hidden lg:flex"
    }`}>

      {/* HEADER */}
      <div className="px-6 pt-7 pb-5">

        <div className="flex items-center justify-between mb-7">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#c58b55] flex items-center justify-center text-[#17110c] font-bold text-lg">
                B
              </div>

              <h1 className="text-[#f4eee7] text-xl font-semibold tracking-tight">
                blackcoffee
              </h1>
            </div>

            <p className="text-[#8e8175] text-xs mt-2 ml-10 tracking-wide">
              A quieter place to connect.
            </p>
          </div>

          <button
            onClick={() => navigate("/profile")}
            className="w-11 h-11 rounded-full overflow-hidden border border-[#c58b5540] hover:border-[#c58b55] transition"
            aria-label="Open profile"
          >
            <img
              src={userData?.image || dp}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          </button>
        </div>

        <div className="mb-5">
          <p className="text-[#8e8175] text-xs uppercase tracking-[2px]">
            Your space
          </p>

          <h2 className="text-[#f4eee7] text-2xl font-semibold mt-1">
            Hello, {userData?.name || "there"}.
          </h2>
        </div>

        {/* SEARCH */}
        <div className="h-12 flex items-center gap-3 px-4 rounded-xl bg-[#1b1815] border border-[#ffffff0d] focus-within:border-[#c58b5570] transition">
          <IoIosSearch className="text-[#a69a8d] text-xl shrink-0" />

          <input
            type="text"
            placeholder="Search people..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full h-full bg-transparent text-sm text-[#f4eee7] placeholder:text-[#786e64] outline-none"
          />

          {input && (
            <button
              onClick={() => {
                setInput('')
                dispatch(setSearchData([]))
              }}
              aria-label="Clear search"
            >
              <RxCross2 className="text-[#a69a8d] text-lg" />
            </button>
          )}
        </div>

        {/* SEARCH RESULTS */}
        {input.trim().length > 0 && (
          <div className="absolute top-[205px] left-5 right-5 z-[150] max-h-[300px] overflow-y-auto rounded-xl bg-[#211c17] border border-[#ffffff15] shadow-2xl p-2">
            {searchData?.length > 0 ? (
              searchData.map(user => (
                <button
                  key={user._id}
                  onClick={() => selectUser(user)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg text-left hover:bg-[#30251d] transition"
                >
                  <img
                    src={user.image || dp}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover"
                  />

                  <div className="min-w-0">
                    <p className="text-[#f4eee7] text-sm font-medium truncate">
                      {user.name || user.userName}
                    </p>

                    <p className="text-[#8e8175] text-xs mt-1">
                      {onlineUsers?.includes(user._id) ? "Online" : "Offline"}
                    </p>
                  </div>
                </button>
              ))
            ) : (
              <p className="text-center text-[#8e8175] text-sm py-5">
                No people found.
              </p>
            )}
          </div>
        )}

        {/* ONLINE USERS */}
        <div className="mt-7">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[#a69a8d] text-xs uppercase tracking-[1.5px]">
              Around you
            </p>

            <span className="text-[#8e8175] text-xs">
              {onlineList.length} online
            </span>
          </div>

          <div className="flex items-center gap-4 overflow-x-auto pb-2">
            {onlineList.map(user => (
              <button
                key={user._id}
                onClick={() => selectUser(user)}
                className="flex flex-col items-center gap-2 shrink-0"
                title={user.name || user.userName}
              >
                <div className="relative">
                  <img
                    src={user.image || dp}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover border border-[#c58b5550]"
                  />

                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#8fbd83] border-2 border-[#100e0c]" />
                </div>

                <span className="text-[#a69a8d] text-[10px] max-w-14 truncate">
                  {user.name || user.userName}
                </span>
              </button>
            ))}

            {onlineList.length === 0 && (
              <p className="text-[#786e64] text-xs">
                No one's around right now.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* DIVIDER */}
      <div className="mx-6 border-t border-[#ffffff10]" />

      {/* CONVERSATIONS */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <GroupSection />
        <div className="flex items-center justify-between px-2 mb-4">
          <p className="text-[#a69a8d] text-xs uppercase tracking-[1.5px]">
            Messages
          </p>

          <span className="text-[#786e64] text-xs">
            {otherUsers?.length || 0}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          {otherUsers?.map(user => {
            const isOnline = onlineUsers?.includes(user._id)
            const isSelected = selectedUser?._id === user._id
            const unreadCount = user.unreadCount || 0

            return (
              <button
                key={user._id}
                onClick={() => selectUser(user)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${
                  isSelected
                    ? "bg-[#30251d] border border-[#c58b5535]"
                    : "border border-transparent hover:bg-[#1b1815]"
                }`}
              >
                <div className="relative shrink-0">
                  <img
                    src={user.image || dp}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover"
                  />

                  {isOnline && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#8fbd83] border-2 border-[#100e0c]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm font-medium truncate ${
                      isSelected ? "text-[#e6b987]" : "text-[#e9e0d7]"
                    }`}>
                      {user.name || user.userName}
                    </p>

                    <div className="flex items-center gap-2 shrink-0">
                      {isOnline && (
                        <span className="text-[#8fbd83] text-[10px]">
                          Online
                        </span>
                      )}

                      {unreadCount > 0 && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#c58b55] text-[#17110c] text-[10px] font-bold flex items-center justify-center">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[#786e64] text-xs mt-1">
                    {unreadCount > 0
                      ? `${unreadCount} unread message${unreadCount > 1 ? 's' : ''}`
                      : isOnline
                        ? "Available to chat"
                        : "Start a conversation"}
                  </p>
                </div>
              </button>
            )
          })}

          {(!otherUsers || otherUsers.length === 0) && (
            <p className="text-[#786e64] text-sm text-center py-8">
              Your conversations will appear here.
            </p>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className="px-5 py-4 border-t border-[#ffffff10] flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={userData?.image || dp}
            alt=""
            className="w-9 h-9 rounded-full object-cover"
          />

          <div className="min-w-0">
            <p className="text-[#e9e0d7] text-sm font-medium truncate">
              {userData?.name || "User"}
            </p>

            <p className="text-[#786e64] text-xs">
              Your account
            </p>
          </div>
        </div>

        <button
          onClick={handleLogOut}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#a69a8d] hover:text-[#e6b987] hover:bg-[#30251d] transition"
          title="Logout"
          aria-label="Logout"
        >
          <BiLogOutCircle className="text-xl" />
        </button>
      </div>
    </div>
  )
}

export default SideBar
