import { useEffect } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { serverUrl } from "../main";
import { setGroups } from "../redux/userSlice";

const getGroups = () => {
    const dispatch = useDispatch();
    const { userData } = useSelector(state => state.user);

    useEffect(() => {
        if (!userData?._id) {
            dispatch(setGroups([]));
            return;
        }

        let cancelled = false;

        const fetchGroups = async () => {
            try {
                const result = await axios.get(
                    `${serverUrl}/api/group/`,
                    { withCredentials: true }
                );

                if (!cancelled) {
                    dispatch(setGroups(result.data || []));
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(
                        "Fetch groups error:",
                        error.response?.data || error
                    );
                }
            }
        };

        fetchGroups();

        return () => {
            cancelled = true;
        };
    }, [userData?._id, dispatch]);
};

export default getGroups;
