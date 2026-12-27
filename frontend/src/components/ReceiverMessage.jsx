
import React, { useEffect, useRef } from 'react'
import dp from "../assets/dp.webp"
import { useSelector } from 'react-redux'

function ReceiverMessage({ image, message, createdAt, showAvatar = true }) {
  const scroll = useRef()
  const { selectedUser } = useSelector(state => state.user)

  const formattedTime = createdAt
    ? new Date(createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    : ''

  useEffect(() => {
    scroll.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [message, image])

  return (
    <div className="flex items-end justify-start gap-2 w-full">
      {showAvatar && (
        <img
          src={selectedUser?.image || dp}
          alt={selectedUser?.name || "User"}
          className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#ffffff18]"
        />
      )}

      <div
        ref={scroll}
        className="w-fit max-w-[75%] sm:max-w-[65%] px-4 py-3 bg-[#24201c] border border-[#ffffff0d] text-[#eee5dc] text-sm sm:text-[15px] leading-relaxed rounded-2xl rounded-bl-sm shadow-[0_5px_20px_rgba(0,0,0,0.16)] flex flex-col gap-2 break-words"
      >
        {image && (
          <img
            src={image}
            alt="Shared attachment"
            className="max-w-full max-h-[280px] object-cover rounded-xl"
            onLoad={() => scroll.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
          />
        )}

        {message && <span className="whitespace-pre-wrap">{message}</span>}

        {formattedTime && (
          <span className="text-[10px] text-[#a69a8d] text-right leading-none">
            {formattedTime}
          </span>
        )}
      </div>
    </div>
  )
}

export default ReceiverMessage
