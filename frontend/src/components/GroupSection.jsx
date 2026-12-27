
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { serverUrl } from "../main";
import dp from "../assets/dp.webp";

import {
    setGroups,
    setSelectedGroup
} from "../redux/userSlice";

import { setMessages } from "../redux/messageSlice";

function GroupSection() {
    const dispatch = useDispatch();

    const {
        groups,
        selectedGroup,
        otherUsers,
        userData,
        socket
    } = useSelector(state => state.user);

    const [showCreate, setShowCreate] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [groupImage, setGroupImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");

    // Safely insert or update a group.
    const upsertGroup = (group) => {
        if (!group?._id) return;

        const exists = groups.some(
            item => String(item._id) === String(group._id)
        );

        if (exists) {
            dispatch(setGroups(
                groups.map(item =>
                    String(item._id) === String(group._id)
                        ? group
                        : item
                )
            ));
        } else {
            dispatch(setGroups([group, ...groups]));
        }
    };

    // REAL-TIME GROUP EVENTS
    useEffect(() => {
        if (!socket) return;

        const handleGroupCreated = (group) => {
            upsertGroup(group);
        };

        const handleGroupUpdated = (group) => {
            upsertGroup(group);
        };

        const handleGroupRemoved = ({ groupId }) => {
            dispatch(setGroups(
                groups.filter(group =>
                    String(group._id) !== String(groupId)
                )
            ));

            if (String(selectedGroup?._id) === String(groupId)) {
                dispatch(setSelectedGroup(null));
                dispatch(setMessages(null));
            }
        };

        socket.on("groupCreated", handleGroupCreated);
        socket.on("groupUpdated", handleGroupUpdated);
        socket.on("groupRemoved", handleGroupRemoved);

        return () => {
            socket.off("groupCreated", handleGroupCreated);
            socket.off("groupUpdated", handleGroupUpdated);
            socket.off("groupRemoved", handleGroupRemoved);
        };
    }, [socket, groups, selectedGroup?._id, dispatch]);

    // SELECT GROUP
    const handleSelectGroup = (group) => {
        dispatch(setSelectedGroup(group));
        dispatch(setMessages([]));
    };

    // SELECT MEMBERS FOR NEW GROUP
    const toggleMember = (memberId) => {
        setSelectedMembers(previous =>
            previous.includes(memberId)
                ? previous.filter(id => id !== memberId)
                : [...previous, memberId]
        );
    };

    // SELECT GROUP IMAGE
    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }

        setGroupImage(file);
        setImagePreview(URL.createObjectURL(file));
    };

    // CREATE GROUP
    const handleCreateGroup = async (e) => {
        e.preventDefault();

        const name = groupName.trim();

        if (!name) {
            setError("Enter a group name.");
            return;
        }

        if (selectedMembers.length === 0) {
            setError("Select at least one member.");
            return;
        }

        try {
            setCreating(true);
            setError("");

            const formData = new FormData();

            formData.append("groupName", name);
            formData.append(
                "members",
                JSON.stringify(selectedMembers)
            );

            if (groupImage) {
                formData.append("image", groupImage);
            }

            const result = await axios.post(
                `${serverUrl}/api/group/create`,
                formData,
                { withCredentials: true }
            );

            upsertGroup(result.data);

            dispatch(setSelectedGroup(result.data));
            dispatch(setMessages([]));

            setShowCreate(false);
            setGroupName("");
            setSelectedMembers([]);
            setGroupImage(null);

            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }

            setImagePreview(null);

        } catch (error) {
            console.error(
                "Create group error:",
                error.response?.data || error
            );

            setError(
                error.response?.data?.message ||
                "Unable to create group."
            );
        } finally {
            setCreating(false);
        }
    };

    // CLEAN UP IMAGE PREVIEW
    useEffect(() => {
        return () => {
            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    // UNREAD COUNT
    const getUnreadCount = (group) => {
        const counts = group.unreadCounts || {};
        const userId = String(userData?._id);

        if (typeof counts.get === "function") {
            return counts.get(userId) || 0;
        }

        return counts[userId] || 0;
    };

    return (
        <div className="px-4 py-5 border-b border-[#ffffff10]">

            {/* GROUP HEADER */}
            <div className="flex items-center justify-between px-2 mb-4">

                <div>
                    <p className="text-[#a69a8d] text-xs uppercase tracking-[1.5px]">
                        Groups
                    </p>

                    <p className="text-[#786e64] text-[10px] mt-1">
                        {groups.length} group{groups.length !== 1 ? "s" : ""}
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setError("");
                        setShowCreate(true);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#30251d] text-[#e6b987] text-xs hover:bg-[#493525] transition"
                >
                    + Create
                </button>
            </div>

            {/* GROUP LIST */}
            <div className="flex flex-col gap-1">

                {groups.map(group => {
                    const isSelected =
                        String(selectedGroup?._id) === String(group._id);

                    const unreadCount = getUnreadCount(group);

                    return (
                        <button
                            key={group._id}
                            type="button"
                            onClick={() => handleSelectGroup(group)}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition ${
                                isSelected
                                    ? "bg-[#30251d] border border-[#c58b5535]"
                                    : "border border-transparent hover:bg-[#1b1815]"
                            }`}
                        >
                            <div className="relative shrink-0">
                                <img
                                    src={group.groupImage || dp}
                                    alt=""
                                    className="w-11 h-11 rounded-xl object-cover"
                                />
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <p className={`text-sm font-medium truncate ${
                                        isSelected
                                            ? "text-[#e6b987]"
                                            : "text-[#e9e0d7]"
                                    }`}>
                                        {group.groupName}
                                    </p>

                                    {unreadCount > 0 && (
                                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#c58b55] text-[#17110c] text-[10px] font-bold flex items-center justify-center">
                                            {unreadCount > 99 ? "99+" : unreadCount}
                                        </span>
                                    )}
                                </div>

                                <p className="text-[#786e64] text-xs mt-1 truncate">
                                    {group.partcipants?.length || 0} members
                                </p>
                            </div>
                        </button>
                    );
                })}

                {groups.length === 0 && (
                    <p className="text-[#786e64] text-xs text-center py-4">
                        No groups yet. Create your first group.
                    </p>
                )}
            </div>

            {/* CREATE GROUP MODAL */}
            {showCreate && (
                <div className="fixed inset-0 z-[300] bg-black/75 flex items-center justify-center p-4">

                    <div className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl bg-[#17130f] border border-[#ffffff15] shadow-2xl p-5">

                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-[#f4eee7] text-lg font-semibold">
                                Create a group
                            </h2>

                            <button
                                type="button"
                                onClick={() => setShowCreate(false)}
                                className="text-[#a69a8d] hover:text-white text-xl"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleCreateGroup}>

                            {/* GROUP IMAGE */}
                            <div className="flex flex-col items-center mb-5">

                                <label className="cursor-pointer">
                                    <img
                                        src={imagePreview || dp}
                                        alt="Group preview"
                                        className="w-20 h-20 rounded-2xl object-cover border border-[#c58b5550]"
                                    />

                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        hidden
                                        onChange={handleImageChange}
                                    />
                                </label>

                                <p className="text-[#8e8175] text-xs mt-2">
                                    Optional group image
                                </p>
                            </div>

                            {/* GROUP NAME */}
                            <label className="block text-[#a69a8d] text-xs mb-2">
                                Group name
                            </label>

                            <input
                                type="text"
                                maxLength={50}
                                value={groupName}
                                onChange={e => setGroupName(e.target.value)}
                                placeholder="Give your group a name..."
                                className="w-full h-11 px-4 rounded-xl bg-[#211c17] border border-[#ffffff15] text-[#f4eee7] text-sm outline-none focus:border-[#c58b5570]"
                            />

                            {/* MEMBER SELECTION */}
                            <div className="flex items-center justify-between mt-5 mb-3">
                                <p className="text-[#a69a8d] text-xs">
                                    Select members
                                </p>

                                <span className="text-[#c58b55] text-xs">
                                    {selectedMembers.length} selected
                                </span>
                            </div>

                            <div className="max-h-48 overflow-y-auto flex flex-col gap-1">

                                {otherUsers?.map(user => {
                                    const checked = selectedMembers.includes(
                                        String(user._id)
                                    );

                                    return (
                                        <label
                                            key={user._id}
                                            className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#211c17] cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() =>
                                                    toggleMember(String(user._id))
                                                }
                                                className="accent-[#c58b55]"
                                            />

                                            <img
                                                src={user.image || dp}
                                                alt=""
                                                className="w-9 h-9 rounded-full object-cover"
                                            />

                                            <span className="text-[#e9e0d7] text-sm">
                                                {user.name || user.userName}
                                            </span>
                                        </label>
                                    );
                                })}

                                {(!otherUsers || otherUsers.length === 0) && (
                                    <p className="text-[#786e64] text-xs text-center py-5">
                                        No users available.
                                    </p>
                                )}
                            </div>

                            {error && (
                                <p className="text-red-400 text-xs mt-4">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={creating}
                                className="w-full mt-5 h-11 rounded-xl bg-[#c58b55] text-[#17110c] text-sm font-semibold hover:bg-[#dda36b] disabled:opacity-50 transition"
                            >
                                {creating ? "Creating..." : "Create group"}
                            </button>

                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default GroupSection;

