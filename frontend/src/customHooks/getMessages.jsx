import axios from "axios";
import { useEffect } from "react";
import { serverUrl } from "../main";
import { useDispatch, useSelector } from "react-redux";
import { setMessages } from "../redux/messageSlice";

const getMessage = () => {
    const dispatch = useDispatch();
    const { selectedUser } = useSelector(state => state.user);

    useEffect(() => {
        if (!selectedUser?._id) {
            dispatch(setMessages(null));
            return;
        }

        let cancelled = false;

        const fetchMessages = async () => {
            dispatch(setMessages([]));

            try {
                const result = await axios.get(
                    `${serverUrl}/api/message/get/${selectedUser._id}`,
                    { withCredentials: true }
                );

                if (!cancelled) {
                    dispatch(setMessages(result.data || []));
                }
            } catch (error) {
                if (!cancelled) {
                    console.log("Fetch messages error:", error);
                    dispatch(setMessages([]));
                }
            }
        };

        fetchMessages();

        return () => {
            cancelled = true;
        };
    }, [selectedUser?._id, dispatch]);
};

export default getMessage;