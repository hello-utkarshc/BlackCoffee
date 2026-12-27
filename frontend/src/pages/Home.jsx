
import React from 'react'
import SideBar from '../components/SideBar'
import MessageArea from '../components/MessageArea'
import GroupMessageArea from '../components/GroupMessageArea'
import { useSelector } from 'react-redux'
import getMessage from '../customHooks/getMessages'
import getGroups from '../customHooks/getGroups'

function Home() {
    const { selectedUser, selectedGroup } = useSelector(
        state => state.user
    )

    getMessage()
    getGroups()

    return (
        <div className='w-full h-[100vh] flex'>
            <SideBar />

            {selectedGroup ? (
                <GroupMessageArea />
            ) : (
                <MessageArea />
            )}
        </div>
    )
}

export default Home
