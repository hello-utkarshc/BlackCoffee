
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import EmojiPicker from "emoji-picker-react";

import { IoIosArrowRoundBack } from "react-icons/io";
import { RiEmojiStickerLine, RiSendPlane2Fill } from "react-icons/ri";
import { FaImages } from "react-icons/fa6";
import { RxCross2 } from "react-icons/rx";
import { BsThreeDotsVertical } from "react-icons/bs";

import dp from "../assets/dp.webp";
import { serverUrl } from "../main";

import {
    setSelectedGroup,
    setGroups,
    updateGroupUnreadCount
} from "../redux/userSlice";

import {
    addMessage,
    setMessages
} from "../redux/messageSlice";

function formatTime(date) {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function formatDate(date) {
    const value = new Date(date);
    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    if (value.toDateString() === today.toDateString()) {
        return "Today";
    }

    if (value.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    }

    return value.toLocaleDateString([], {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function GroupMessageArea() {
    const dispatch = useDispatch();

    const {
    selectedGroup,
    userData,
    socket,
    groups
} = useSelector(state => state.user);

    const { messages } = useSelector(state => state.message);

    const [input, setInput] = useState("");
    const [showPicker, setShowPicker] = useState(false);
    const [frontendImage, setFrontendImage] = useState(null);
    const [backendImage, setBackendImage] = useState(null);
    const [sending, setSending] = useState(false);
    const [activeMenuId, setActiveMenuId] = useState(null);
    const [deletingMessageId, setDeletingMessageId] = useState(null);
    const [deletingGroup, setDeletingGroup] = useState(false);

    const bottomRef = useRef(null);
    const imageRef = useRef(null);

    const selectedGroupId = selectedGroup?._id;

    const isGroupCreator =
        String(selectedGroup?.createdBy?._id || selectedGroup?.createdBy) ===
        String(userData?._id);

    // PERMANENTLY DELETE GROUP — CREATOR ONLY
    const handleDeleteGroup = async () => {
        if (!selectedGroupId || !isGroupCreator || deletingGroup) return;

        const confirmed = window.confirm(
            `Permanently delete "${selectedGroup.groupName}"?\n\nAll group messages will be deleted. This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setDeletingGroup(true);

            await axios.delete(
                `${serverUrl}/api/group/${selectedGroupId}`,
                { withCredentials: true }
            );

            dispatch(setGroups(
    groups.filter(group =>
        String(group._id) !== String(selectedGroupId)
    )
));

dispatch(setSelectedGroup(null));
dispatch(setMessages(null));

setActiveMenuId(null);

        } catch (error) {
            console.error(
                "Delete group error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                "Failed to delete group. Please try again."
            );

        } finally {
            setDeletingGroup(false);
        }
    };

    // FETCH GROUP MESSAGES
    useEffect(() => {
        if (!selectedGroupId) {
            dispatch(setMessages(null));
            return;
        }

        let cancelled = false;

        const fetchGroupMessages = async () => {
            dispatch(setMessages([]));

            try {
                const result = await axios.get(
                    `${serverUrl}/api/group/${selectedGroupId}/messages`,
                    { withCredentials: true }
                );

                if (!cancelled) {
                    dispatch(setMessages(result.data || []));

                    dispatch(updateGroupUnreadCount({
                        groupId: selectedGroupId,
                        count: 0
                    }));
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(
                        "Fetch group messages error:",
                        error.response?.data || error
                    );

                    dispatch(setMessages([]));
                }
            }
        };

        fetchGroupMessages();

        return () => {
            cancelled = true;
        };
    }, [selectedGroupId, dispatch]);

    // GROUP SOCKET EVENTS
    useEffect(() => {
        if (!socket || !selectedGroupId) return;

        const handleNewGroupMessage = (message) => {
            if (String(message.groupId) !== String(selectedGroupId)) {
                return;
            }

            dispatch(addMessage(message));
        };

        const handleMessageDeletedForMe = ({ messageId }) => {
            dispatch(setMessages(
                (messages || []).filter(
                    message => String(message._id) !== String(messageId)
                )
            ));
        };

        const handleMessageDeletedForEveryone = ({ messageId }) => {
            const currentMessages = messages || [];

            dispatch(setMessages(
                currentMessages.map(message =>
                    String(message._id) === String(messageId)
                        ? {
                            ...message,
                            message: "",
                            image: "",
                            deletedForEveryone: true
                        }
                        : message
                )
            ));
        };

        socket.on("newGroupMessage", handleNewGroupMessage);
        socket.on("messageDeletedForMe", handleMessageDeletedForMe);
        socket.on("messageDeletedForEveryone", handleMessageDeletedForEveryone);

        return () => {
            socket.off("newGroupMessage", handleNewGroupMessage);
            socket.off("messageDeletedForMe", handleMessageDeletedForMe);
            socket.off("messageDeletedForEveryone", handleMessageDeletedForEveryone);
        };
    }, [socket, selectedGroupId, messages, dispatch]);

    // AUTO SCROLL
    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // IMAGE CLEANUP
    useEffect(() => {
        return () => {
            if (frontendImage) {
                URL.revokeObjectURL(frontendImage);
            }
        };
    }, [frontendImage]);

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (frontendImage) {
            URL.revokeObjectURL(frontendImage);
        }

        setBackendImage(file);
        setFrontendImage(URL.createObjectURL(file));
        setShowPicker(false);

        e.target.value = "";
    };

    // SEND GROUP MESSAGE
    const handleSendMessage = async (e) => {
        e?.preventDefault();

        if (!selectedGroupId || sending) return;

        const messageText = input.trim();

        if (!messageText && !backendImage) return;

        try {
            setSending(true);

            const formData = new FormData();

            formData.append("message", messageText);

            if (backendImage) {
                formData.append("image", backendImage);
            }

            const result = await axios.post(
                `${serverUrl}/api/group/${selectedGroupId}/send`,
                formData,
                { withCredentials: true }
            );

            dispatch(addMessage(result.data));

            setInput("");
            setBackendImage(null);

            if (frontendImage) {
                URL.revokeObjectURL(frontendImage);
            }

            setFrontendImage(null);
            setShowPicker(false);

        } catch (error) {
            console.error(
                "Send group message error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                "Unable to send message."
            );
        } finally {
            setSending(false);
        }
    };

    // DELETE MESSAGE FOR ME
    const handleDeleteForMe = async (messageId) => {
        if (!selectedGroupId) return;

        try {
            setDeletingMessageId(messageId);

            await axios.delete(
                `${serverUrl}/api/group/${selectedGroupId}/messages/${messageId}/me`,
                { withCredentials: true }
            );

            dispatch(setMessages(
                (messages || []).filter(
                    message => String(message._id) !== String(messageId)
                )
            ));

            setActiveMenuId(null);

        } catch (error) {
            console.error(
                "Delete group message error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                "Unable to delete message."
            );
        } finally {
            setDeletingMessageId(null);
        }
    };

    // DELETE MESSAGE FOR EVERYONE
    const handleDeleteForEveryone = async (messageId) => {
        if (!selectedGroupId) return;

        try {
            setDeletingMessageId(messageId);

            await axios.delete(
                `${serverUrl}/api/group/${selectedGroupId}/messages/${messageId}/everyone`,
                { withCredentials: true }
            );

            dispatch(setMessages(
                (messages || []).map(message =>
                    String(message._id) === String(messageId)
                        ? {
                            ...message,
                            message: "",
                            image: "",
                            deletedForEveryone: true
                        }
                        : message
                )
            ));

            setActiveMenuId(null);

        } catch (error) {
            console.error(
                "Delete group message for everyone error:",
                error.response?.data || error
            );

            alert(
                error.response?.data?.message ||
                "Unable to delete message."
            );
        } finally {
            setDeletingMessageId(null);
        }
    };

    const handleBack = () => {
        dispatch(setSelectedGroup(null));
        dispatch(setMessages(null));
    };

    if (!selectedGroup) return null;

    const groupMembers = selectedGroup.partcipants || [];

    return (
        <div className="lg:w-[70%] w-full h-full min-w-0 flex flex-col relative bg-[#100e0c]">

            {/* HEADER */}
            <div className="w-full min-h-[75px] px-4 md:px-6 flex items-center gap-3 border-b border-[#ffffff10] bg-[#17130f]">

                <button
                    type="button"
                    onClick={handleBack}
                    className="lg:hidden text-[#d9c8b8] text-3xl"
                >
                    <IoIosArrowRoundBack />
                </button>

                <img
                    src={selectedGroup.groupImage || dp}
                    alt=""
                    className="w-11 h-11 rounded-xl object-cover"
                />

                <div className="flex-1 min-w-0">
                    <h2 className="text-[#f4eee7] text-sm md:text-base font-semibold truncate">
                        {selectedGroup.groupName}
                    </h2>

                    <p className="text-[#8e8175] text-xs mt-1">
                        {groupMembers.length} members
                    </p>
                </div>

                {/* GROUP MENU */}
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setActiveMenuId(
                            activeMenuId === "group-info" ? null : "group-info"
                        )}
                        className="text-[#a69a8d] text-xl p-2"
                    >
                        <BsThreeDotsVertical />
                    </button>

                    {activeMenuId === "group-info" && (
                        <div
                            onClick={e => e.stopPropagation()}
                            className="absolute right-0 top-10 z-50 w-56 rounded-xl bg-[#211c17] border border-[#ffffff15] shadow-xl p-3"
                        >
                            <p className="text-[#e6b987] text-sm font-semibold mb-3">
                                Group members
                            </p>

                            <div className="max-h-52 overflow-y-auto flex flex-col gap-3">
                                {groupMembers.map(member => (
                                    <div
                                        key={member._id}
                                        className="flex items-center gap-2"
                                    >
                                        <img
                                            src={member.image || dp}
                                            alt=""
                                            className="w-8 h-8 rounded-full object-cover"
                                        />

                                        <div className="min-w-0">
                                            <p className="text-[#e9e0d7] text-xs truncate">
                                                {member.name || member.userName}
                                            </p>

                                            {String(member._id) ===
                                                String(selectedGroup.createdBy?._id || selectedGroup.createdBy) && (
                                                <p className="text-[#c58b55] text-[10px]">
                                                    Group creator
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* CREATOR-ONLY DELETE OPTION */}
                            {isGroupCreator && (
                                <div className="border-t border-[#ffffff15] mt-3 pt-3">
                                    <button
                                        type="button"
                                        disabled={deletingGroup}
                                        onClick={handleDeleteGroup}
                                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors text-sm disabled:opacity-50"
                                    >
                                        {deletingGroup
                                            ? "Deleting group..."
                                            : "Delete Group"}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* MESSAGES */}
            <div
                className="flex-1 min-h-0 overflow-y-auto px-3 md:px-8 py-5 flex flex-col gap-3"
                onClick={() => {
                    if (activeMenuId) setActiveMenuId(null);
                }}
            >
                {(!messages || messages.length === 0) && (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <img
                                src={selectedGroup.groupImage || dp}
                                alt=""
                                className="w-20 h-20 rounded-2xl object-cover mx-auto mb-4 opacity-70"
                            />

                            <p className="text-[#e6b987] text-sm font-medium">
                                {selectedGroup.groupName}
                            </p>

                            <p className="text-[#786e64] text-xs mt-2">
                                Start the conversation.
                            </p>
                        </div>
                    </div>
                )}

                {(messages || []).map((message, index) => {
                    const isOwnMessage =
                        String(message.sender?._id || message.sender) ===
                        String(userData?._id);

                    const previousMessage = messages[index - 1];

                    const showDate =
                        !previousMessage ||
                        new Date(previousMessage.createdAt).toDateString() !==
                        new Date(message.createdAt).toDateString();

                    const senderName =
                        message.sender?.name ||
                        message.sender?.userName ||
                        "User";

                    const isMenuOpen = activeMenuId === message._id;

                    const readCount = (message.readBy || []).filter(
                        id => String(id) !== String(message.sender?._id || message.sender)
                    ).length;

                    const deliveredCount = (message.deliveredTo || []).length;

                    return (
                        <React.Fragment key={message._id}>
                            {showDate && (
                                <div className="flex justify-center my-3">
                                    <span className="px-3 py-1 rounded-full bg-[#211c17] text-[#8e8175] text-[10px]">
                                        {formatDate(message.createdAt)}
                                    </span>
                                </div>
                            )}

                            <div className={`w-full flex ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[85%] md:max-w-[65%] flex gap-2 ${isOwnMessage ? "flex-row-reverse" : "flex-row"}`}>

                                    {!isOwnMessage && (
                                        <img
                                            src={message.sender?.image || dp}
                                            alt=""
                                            className="w-8 h-8 rounded-full object-cover self-end shrink-0"
                                        />
                                    )}

                                    <div className={`min-w-0 flex flex-col ${isOwnMessage ? "items-end" : "items-start"}`}>

                                        {!isOwnMessage && (
                                            <p className="text-[#c58b55] text-[11px] mb-1 px-1">
                                                {senderName}
                                            </p>
                                        )}

                                        <div className={`relative rounded-2xl px-3 py-2.5 ${
                                            isOwnMessage
                                                ? "bg-[#63452e] text-[#fff3e7] rounded-br-sm"
                                                : "bg-[#211c17] text-[#e9e0d7] rounded-bl-sm"
                                        }`}>
                                            {message.deletedForEveryone ? (
                                                <p className="text-xs italic text-[#b6a99d]">
                                                    This message was deleted.
                                                </p>
                                            ) : (
                                                <>
                                                    {message.image && (
                                                        <img
                                                            src={message.image}
                                                            alt="Shared image"
                                                            className="max-w-full max-h-72 rounded-lg object-contain mb-2"
                                                        />
                                                    )}

                                                    {message.message && (
                                                        <p className="text-sm whitespace-pre-wrap break-words">
                                                            {message.message}
                                                        </p>
                                                    )}
                                                </>
                                            )}

                                            <div className="flex items-center justify-end gap-2 mt-1">
                                                <span className="text-[9px] opacity-60">
                                                    {formatTime(message.createdAt)}
                                                </span>

                                                {isOwnMessage && !message.deletedForEveryone && (
                                                    <span className="text-[9px] opacity-70">
                                                        {readCount > 0
                                                            ? `Read by ${readCount}`
                                                            : deliveredCount > 0
                                                                ? `Delivered to ${deliveredCount}`
                                                                : "Sent"}
                                                    </span>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveMenuId(
                                                        isMenuOpen ? null : message._id
                                                    );
                                                }}
                                                className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#30251d] border border-[#ffffff15] text-[#d9c8b8] flex items-center justify-center"
                                            >
                                                <BsThreeDotsVertical size={13} />
                                            </button>

                                            {isMenuOpen && (
                                                <div
                                                    onClick={e => e.stopPropagation()}
                                                    className={`absolute ${
                                                        isOwnMessage ? "right-0" : "left-0"
                                                    } top-full mt-2 z-[200] min-w-44 rounded-xl bg-[#17130f] border border-[#ffffff15] shadow-xl p-1`}
                                                >
                                                    {isOwnMessage && !message.deletedForEveryone && (
                                                        <button
                                                            type="button"
                                                            disabled={deletingMessageId === message._id}
                                                            onClick={() => handleDeleteForEveryone(message._id)}
                                                            className="w-full text-left px-3 py-2.5 text-xs text-red-400 hover:bg-[#ffffff10] rounded-lg disabled:opacity-50"
                                                        >
                                                            Delete for everyone
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        disabled={deletingMessageId === message._id}
                                                        onClick={() => handleDeleteForMe(message._id)}
                                                        className="w-full text-left px-3 py-2.5 text-xs text-[#d9c8b8] hover:bg-[#ffffff10] rounded-lg disabled:opacity-50"
                                                    >
                                                        Delete for me
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </React.Fragment>
                    );
                })}

                <div ref={bottomRef} />
            </div>

            {/* IMAGE PREVIEW */}
            {frontendImage && (
                <div className="px-4 py-3 border-t border-[#ffffff10] bg-[#17130f] flex items-center gap-3">
                    <div className="relative">
                        <img
                            src={frontendImage}
                            alt="Preview"
                            className="w-16 h-16 rounded-xl object-cover"
                        />

                        <button
                            type="button"
                            onClick={() => {
                                URL.revokeObjectURL(frontendImage);
                                setFrontendImage(null);
                                setBackendImage(null);
                            }}
                            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center"
                        >
                            <RxCross2 size={14} />
                        </button>
                    </div>

                    <p className="text-[#a69a8d] text-xs">
                        Image ready to send
                    </p>
                </div>
            )}

            {/* EMOJI PICKER */}
            {showPicker && (
                <div className="absolute bottom-20 left-3 z-50">
                    <EmojiPicker
                        theme="dark"
                        onEmojiClick={(emojiObject) => {
                            setInput(previous =>
                                previous + emojiObject.emoji
                            );
                        }}
                    />
                </div>
            )}

            {/* MESSAGE COMPOSER */}
            <form
                onSubmit={handleSendMessage}
                className="w-full px-3 md:px-5 py-3 border-t border-[#ffffff10] bg-[#17130f] flex items-center gap-2"
            >
                <button
                    type="button"
                    onClick={() => setShowPicker(previous => !previous)}
                    className="text-[#b69a80] text-xl p-2 hover:text-[#e6b987]"
                >
                    <RiEmojiStickerLine />
                </button>

                <button
                    type="button"
                    onClick={() => imageRef.current?.click()}
                    className="text-[#b69a80] text-lg p-2 hover:text-[#e6b987]"
                >
                    <FaImages />
                </button>

                <input
                    ref={imageRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    hidden
                    onChange={handleImageChange}
                />

                <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Message the group..."
                    maxLength={5000}
                    className="flex-1 min-w-0 h-11 px-4 rounded-full bg-[#211c17] border border-[#ffffff10] text-[#f4eee7] text-sm outline-none focus:border-[#c58b5570] placeholder:text-[#786e64]"
                />

                <button
                    type="submit"
                    disabled={sending || (!input.trim() && !backendImage)}
                    className="w-11 h-11 shrink-0 rounded-full bg-[#c58b55] text-[#17110c] flex items-center justify-center text-xl hover:bg-[#dda36b] disabled:opacity-40 transition"
                >
                    <RiSendPlane2Fill />
                </button>
            </form>
        </div>
    );
}

export default GroupMessageArea;
