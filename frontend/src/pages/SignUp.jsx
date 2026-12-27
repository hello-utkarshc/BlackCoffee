
import axios from 'axios'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { serverUrl } from '../main'
import { useDispatch } from 'react-redux'
import { setUserData } from '../redux/userSlice'
import { RiEyeLine, RiEyeOffLine, RiArrowRightLine } from 'react-icons/ri'

function SignUp() {
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const [show, setShow] = useState(false)
  const [userName, setUserName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState("")

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErr("")

    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/signup`,
        { userName, email, password },
        { withCredentials: true }
      )

      dispatch(setUserData(result.data))
      navigate("/profile")
      setUserName("")
      setEmail("")
      setPassword("")
    } catch (error) {
      console.log(error)
      setErr(error?.response?.data?.message || "Unable to create account. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#0b0a09] text-[#f4eee7] flex items-center justify-center px-5 py-10 relative overflow-hidden">

      {/* BACKGROUND */}
      <div className="absolute -top-40 -left-40 w-[450px] h-[450px] rounded-full bg-[#a96f40]/10 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[450px] h-[450px] rounded-full bg-[#82512f]/10 blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-[1050px] min-h-[650px] grid md:grid-cols-2 overflow-hidden rounded-3xl border border-[#ffffff12] bg-[#12100e] shadow-[0_30px_100px_rgba(0,0,0,0.45)]">

        {/* BRAND PANEL */}
        <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-[#241b14] via-[#19140f] to-[#100e0c] border-r border-[#ffffff0d]">

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#c58b55] text-[#17110c] flex items-center justify-center font-bold text-xl">
              B
            </div>
            <span className="text-xl font-semibold tracking-tight">
              blackcoffee
            </span>
          </div>

          <div className="max-w-sm">
            <p className="text-[#c58b55] text-xs uppercase tracking-[3px] mb-6">
              Start somewhere.
            </p>

            <h1 className="text-5xl font-semibold leading-[1.15] tracking-tight">
              Good things
              <span className="block text-[#c58b55]">start with a hello.</span>
            </h1>

            <p className="text-[#a69a8d] text-base leading-7 mt-7">
              Create your space. Find your people. Make room for conversations that matter.
            </p>

            <div className="w-16 h-px bg-[#c58b55] mt-10 opacity-70" />
          </div>

          <p className="text-[#786e64] text-xs tracking-wide">
            YOUR SPACE. YOUR CONVERSATIONS.
          </p>
        </div>

        {/* SIGNUP FORM */}
        <div className="flex flex-col justify-center px-6 sm:px-12 py-12">

          <div className="md:hidden flex items-center gap-3 mb-10">
            <div className="w-9 h-9 rounded-xl bg-[#c58b55] text-[#17110c] flex items-center justify-center font-bold text-lg">
              B
            </div>
            <span className="text-xl font-semibold">blackcoffee</span>
          </div>

          <div className="max-w-[380px] w-full mx-auto">

            <p className="text-[#c58b55] text-xs uppercase tracking-[2.5px] mb-4">
              Join the community
            </p>

            <h2 className="text-3xl font-semibold tracking-tight">
              Create account.
            </h2>

            <p className="text-[#8e8175] text-sm mt-3 mb-8">
              A fresh start for better conversations.
            </p>

            <form onSubmit={handleSignUp} className="flex flex-col gap-5">

              <div>
                <label className="block text-[#c9bdb1] text-sm mb-2">
                  Username
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Choose a username"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#1d1915] border border-[#ffffff15] text-[#f4eee7] text-sm placeholder:text-[#786e64] outline-none focus:border-[#c58b55] focus:ring-1 focus:ring-[#c58b5530] transition"
                />
              </div>

              <div>
                <label className="block text-[#c9bdb1] text-sm mb-2">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#1d1915] border border-[#ffffff15] text-[#f4eee7] text-sm placeholder:text-[#786e64] outline-none focus:border-[#c58b55] focus:ring-1 focus:ring-[#c58b5530] transition"
                />
              </div>

              <div>
                <label className="block text-[#c9bdb1] text-sm mb-2">
                  Password
                </label>

                <div className="relative">
                  <input
                    type={show ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 pr-12 py-3 rounded-xl bg-[#1d1915] border border-[#ffffff15] text-[#f4eee7] text-sm placeholder:text-[#786e64] outline-none focus:border-[#c58b55] focus:ring-1 focus:ring-[#c58b5530] transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShow(prev => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8e8175] hover:text-[#c58b55] transition"
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show ? <RiEyeOffLine size={19} /> : <RiEyeLine size={19} />}
                  </button>
                </div>
              </div>

              {err && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-red-300 text-sm">
                  {err}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 mt-2 rounded-xl bg-[#c58b55] text-[#17110c] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#dda36b] disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {loading ? "Creating account..." : "Create account"}
                {!loading && <RiArrowRightLine size={19} />}
              </button>

            </form>

            <div className="border-t border-[#ffffff12] mt-8 pt-6 text-center">
              <p className="text-[#8e8175] text-sm">
                Already have an account?
                <button
                  onClick={() => navigate("/login")}
                  className="ml-2 text-[#dca36e] font-semibold hover:text-[#f0c18f] transition"
                >
                  Sign in
                </button>
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default SignUp
