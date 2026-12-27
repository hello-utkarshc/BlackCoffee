import React, { useEffect, useRef, useState } from 'react'
import dp from "../assets/dp.webp"
import { IoCameraOutline } from "react-icons/io5"
import { IoIosArrowRoundBack } from "react-icons/io"
import { RiArrowRightLine } from "react-icons/ri"
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { serverUrl } from '../main'
import { setUserData } from '../redux/userSlice'

function Profile() {
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [name, setName] = useState(userData?.name || "")
  const [frontendImage, setFrontendImage] = useState(userData?.image || dp)
  const [backendImage, setBackendImage] = useState(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState("")

  const image = useRef()

  useEffect(() => {
    return () => {
      if (frontendImage?.startsWith("blob:")) {
        URL.revokeObjectURL(frontendImage)
      }
    }
  }, [frontendImage])

  const handleImage = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setErr("Please select a valid image.")
      return
    }

    setErr("")
    setBackendImage(file)
    setFrontendImage(URL.createObjectURL(file))
  }

  const handleProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErr("")

    try {
      const formData = new FormData()
      formData.append("name", name.trim())

      if (backendImage) {
        formData.append("image", backendImage)
      }

      const result = await axios.put(
        `${serverUrl}/api/user/profile`,
        formData,
        { withCredentials: true }
      )

      dispatch(setUserData(result.data))
      navigate("/")
    } catch (error) {
      console.log(error)
      setErr(error?.response?.data?.message || "Unable to update profile. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0b0a09] text-[#f4eee7] flex items-center justify-center px-5 py-12 relative overflow-hidden">

      {/* Background glow */}
      <div className="absolute -top-40 -right-40 w-[450px] h-[450px] rounded-full bg-[#a96f40]/10 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-[450px] h-[450px] rounded-full bg-[#82512f]/10 blur-[120px] pointer-events-none" />

      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate("/")}
        className="absolute top-6 left-5 sm:left-10 flex items-center gap-2 text-[#a69a8d] hover:text-[#dda36b] transition z-10"
      >
        <IoIosArrowRoundBack size={30} />
        <span className="text-sm">Back to chats</span>
      </button>

      {/* Main card */}
      <div className="relative z-10 w-full max-w-[520px] rounded-3xl border border-[#ffffff12] bg-[#141210] shadow-[0_30px_100px_rgba(0,0,0,0.45)] p-6 sm:p-10">

        <div className="mb-8">
          <p className="text-[#c58b55] text-xs uppercase tracking-[2.5px] mb-3">
            Your account
          </p>

          <h1 className="text-3xl font-semibold tracking-tight">
            Profile settings
          </h1>

          <p className="text-[#8e8175] text-sm mt-2">
            Make your profile feel like yours.
          </p>
        </div>

        <form onSubmit={handleProfile} className="flex flex-col gap-6">

          {/* Profile image */}
          <div className="flex flex-col items-center gap-3">

            <input
              type="file"
              accept="image/*"
              ref={image}
              hidden
              onChange={handleImage}
            />

            <button
              type="button"
              onClick={() => image.current.click()}
              className="relative w-36 h-36 rounded-full border-2 border-[#c58b55] p-1 group"
              aria-label="Change profile photo"
            >
              <img
                src={frontendImage}
                alt="Profile"
                className="w-full h-full rounded-full object-cover"
              />

              <span className="absolute bottom-1 right-1 w-10 h-10 rounded-full bg-[#c58b55] text-[#17110c] flex items-center justify-center border-4 border-[#141210] group-hover:bg-[#dda36b] transition">
                <IoCameraOutline size={21} />
              </span>
            </button>

            <p className="text-[#8e8175] text-xs">
              Click to change profile picture
            </p>
          </div>

          {/* Editable name */}
          <div>
            <label className="block text-[#c9bdb1] text-sm mb-2">
              Display name
            </label>

            <input
              type="text"
              required
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#1d1915] border border-[#ffffff15] text-[#f4eee7] text-sm placeholder:text-[#786e64] outline-none focus:border-[#c58b55] transition"
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-[#8e8175] text-sm mb-2">
              Username
            </label>

            <input
              type="text"
              readOnly
              value={userData?.userName || ""}
              className="w-full px-4 py-3 rounded-xl bg-[#191613] border border-[#ffffff0d] text-[#8e8175] text-sm outline-none cursor-not-allowed"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-[#8e8175] text-sm mb-2">
              Email address
            </label>

            <input
              type="email"
              readOnly
              value={userData?.email || ""}
              className="w-full px-4 py-3 rounded-xl bg-[#191613] border border-[#ffffff0d] text-[#8e8175] text-sm outline-none cursor-not-allowed"
            />
          </div>

          {/* Error */}
          {err && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-red-300 text-sm">
              {err}
            </div>
          )}

          {/* Save */}
          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="w-full py-3.5 mt-2 rounded-xl bg-[#c58b55] text-[#17110c] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#dda36b] disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {saving ? "Saving changes..." : "Save changes"}
            {!saving && <RiArrowRightLine size={19} />}
          </button>

        </form>

        <div className="border-t border-[#ffffff12] mt-8 pt-5 text-center">
          <p className="text-[#786e64] text-xs tracking-wide">
            BLACKCOFFEE · YOUR SPACE, YOUR CONVERSATIONS
          </p>
        </div>

      </div>
    </div>
  )
}

export default Profile