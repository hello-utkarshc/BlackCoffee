
import React, { useEffect, useRef } from 'react'
import dp from "../assets/dp.webp"
import { useSelector } from 'react-redux'
import { BsCheck, BsCheckAll } from "react-icons/bs"

function SenderMessage({
  image,
  message,
  createdAt,
  showAvatar = true,
  delivered = false,
  read = false
}) {
  const scroll = useRef()
  const { userData } = useSelector(state => state.user)

  const formattedTime = createdAt
    ? new Date(createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    : ''

  useEffect(() => {
    scroll.current?.scrollIntoView({
      behavior: "smooth",
      block: "end"
    })
  }, [message, image])

  return (
    <div className="flex items-end justify-end gap-2 w-full">
      <div
        ref={scroll}
        className="w-fit max-w-[75%] sm:max-w-[65%] px-4 py-3 bg-gradient-to-br from-[#a96f40] to-[#82512f] text-[#fff7ef] text-sm sm:text-[15px] leading-relaxed rounded-2xl rounded-br-sm shadow-[0_5px_20px_rgba(0,0,0,0.18)] flex flex-col gap-2 break-words"
      >
        {image && (
          <img
            src={image}
            alt="Shared attachment"
            className="max-w-full max-h-[280px] object-cover rounded-xl"
            onLoad={() =>
              scroll.current?.scrollIntoView({
                behavior: "smooth",
                block: "end"
              })
            }
          />
        )}

        {message && (
          <span className="whitespace-pre-wrap">{message}</span>
        )}

        {formattedTime && (
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[10px] text-[#f0d1b5] leading-none">
              {formattedTime}
            </span>

            {read ? (
              <BsCheckAll
                className="text-[#69c9ff] text-base"
                title="Read"
              />
            ) : delivered ? (
              <BsCheckAll
                className="text-[#f0d1b5] text-base"
                title="Delivered"
              />
            ) : (
              <BsCheck
                className="text-[#f0d1b5] text-base"
                title="Sent"
              />
            )}
          </div>
        )}
      </div>

      {showAvatar && (
        <img
          src={userData?.image || dp}
          alt="You"
          className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#c58b5550]"
        />
      )}
    </div>
  )
}

export default SenderMessage
