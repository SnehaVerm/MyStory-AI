import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  BookOpen,
  Sparkles,
  Mail,
  Lock,
  KeyRound,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  ShieldCheck
} from "lucide-react";

import api from "../services/api.js";

const field = `mt-2 block w-full rounded-xl
border border-purple-300/30 bg-purple-300/10
px-4 py-3.5 text-white outline-none
placeholder:text-gray-400
focus:border-purple-400
focus:shadow-[0_0_15px_#a855f733]
transition-all`;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [ticket, setTicket] = useState(null);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!seconds) return;

    const timer = setTimeout(
      () => setSeconds(s => Math.max(0, s - 1)),
      1000
    );

    return () => clearTimeout(timer);
  }, [seconds]);

  // Send OTP

  async function send() {
    if (busy || seconds) return;

    setBusy(true);
    setError("");

    try {
      const { data } = await api.post(
        "/auth/forgot-password",
        { email: email.trim() }
      );

      if (!data.challenge) {
        throw Error("Reset service unavailable.");
      }

      setTicket(data);
      setOtp("");
      setSeconds(60);

    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );

    } finally {
      setBusy(false);
    }
  }

  // Verify OTP and reset password

  async function submit(event) {
    event.preventDefault();

    if (busy) return;
    if (!ticket) return send();

    if (password !== confirm) {
      return setError("Passwords do not match.");
    }

    setBusy(true);
    setError("");

    try {
      const { data } = await api.post(
        "/auth/reset-password",
        {
          challenge: ticket.challenge,
          otp,
          newPassword: password
        },
        {
          withCredentials: true
        }
      );

      if (!data.success) {
        throw Error("Could not reset password.");
      }

      setPassword("");
      setConfirm("");
      setOtp("");
      setTicket(null);
      setDone(true);

    } catch (err) {
      setError(
        err.response?.data?.message || err.message
      );

    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="relative min-h-screen flex
      items-center justify-center px-5 py-10
      text-white bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/images/auth-bg.png')",
        backgroundColor: "#0c071c"
      }}
    >

      {/* Cinematic Background Overlay */}

      <div className="absolute inset-0 bg-[#080611]/20" />

      {/* Password Reset Card */}

      <motion.section
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7 }}
        className="relative z-10 w-full max-w-[460px]
        rounded-[32px] p-7 sm:p-10
        bg-[#151027]/75 backdrop-blur-xl
        border border-purple-300/60
        shadow-[0_0_45px_rgba(192,132,252,0.25)]"
      >

        {/* Logo */}

        <Link
          to="/"
          className="flex justify-center
          items-center gap-3 mb-7"
        >
          <div className="relative">

            <BookOpen
              size={36}
              className="text-purple-400"
            />

            <Sparkles
              size={15}
              className="absolute -top-2 -right-2
              text-pink-300"
            />

          </div>

          <h1 className="text-3xl font-bold">
            MyStory
            <span className="text-purple-400">AI</span>
          </h1>
        </Link>

        {/* Header Icon */}

        <div className="flex justify-center mb-5">

          <div className="p-4 rounded-full
          bg-purple-400/10 border border-purple-300/30
          shadow-[0_0_25px_#a855f733]">

            {done ? (
              <CheckCircle2
                size={36}
                className="text-green-400"
              />
            ) : ticket ? (
              <ShieldCheck
                size={36}
                className="text-purple-300"
              />
            ) : (
              <KeyRound
                size={36}
                className="text-purple-300"
              />
            )}

          </div>

        </div>

        {/* Heading */}

        <h2
          className="text-3xl sm:text-4xl font-bold
          text-center text-[#fff2dc]"
          style={{ fontFamily: "Georgia, serif" }}
        >
          {done
            ? "Password Updated!"
            : ticket
            ? "Reset Password"
            : "Forgot Password?"}
        </h2>

        <p
          role="status"
          className="text-gray-300 text-center
          mt-3 mb-7 break-words"
        >
          {done
            ? "You can now log in with your new password."
            : ticket
            ? `${ticket.message} Use the latest code within ${ticket.minutes} minutes. Keep this tab open.`
            : "Enter your registered email to reset your password."}
        </p>

        {!done && (
          <form
            onSubmit={submit}
            className="space-y-5"
          >

            {/* Email */}

            <label className="block
            text-sm font-medium text-purple-100">

              <span className="flex items-center gap-2">
                <Mail size={17} />
                Email Address
              </span>

              <input
                className={field}
                type="email"
                placeholder="Enter your registered email"
                required
                autoComplete="email"
                value={email}
                disabled={busy || !!ticket}
                onChange={e => setEmail(e.target.value)}
              />

            </label>

            {ticket && (
              <>

                {/* OTP */}

                <label className="block
                text-sm font-medium text-purple-100">

                  Verification Code

                  <input
                    className={`${field} text-center
                    text-2xl tracking-[0.4em]`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    required
                    disabled={busy}
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otp}
                    onChange={e =>
                      setOtp(
                        e.target.value.replace(/\D/g, "")
                      )
                    }
                  />

                </label>

                {/* New Password */}

                <label className="block
                text-sm font-medium text-purple-100">

                  <span className="flex items-center gap-2">
                    <Lock size={17} />
                    New Password
                  </span>

                  <input
                    className={field}
                    type="password"
                    placeholder="Enter new password"
                    required
                    disabled={busy}
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={e =>
                      setPassword(e.target.value)
                    }
                  />

                </label>

                {/* Confirm Password */}

                <label className="block
                text-sm font-medium text-purple-100">

                  Confirm New Password

                  <input
                    className={field}
                    type="password"
                    placeholder="Confirm new password"
                    required
                    disabled={busy}
                    minLength={8}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={e =>
                      setConfirm(e.target.value)
                    }
                  />

                </label>

              </>
            )}

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="bg-red-500/15
                border border-red-400/40
                text-red-200 text-sm
                p-3 rounded-xl"
              >
                {error}
              </div>
            )}

            {/* Submit Button */}

            <motion.button
              type="submit"
              disabled={
                busy || (!ticket && seconds > 0)
              }
              whileHover={busy ? {} : { scale: 1.02 }}
              whileTap={busy ? {} : { scale: 0.98 }}
              className="w-full py-3.5 rounded-full
              font-bold text-white
              bg-gradient-to-r from-[#9333b5]
              via-[#c026a0] to-[#ec4899]
              border border-pink-300/50
              shadow-[0_0_25px_#ec489944]
              hover:shadow-[0_0_35px_#ec489977]
              transition-all duration-300
              disabled:opacity-50
              disabled:cursor-not-allowed
              flex items-center justify-center gap-3"
            >

              {busy ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />
                  Please wait...
                </>
              ) : ticket ? (
                <>
                  <ShieldCheck size={20} />
                  Verify & Reset Password
                </>
              ) : seconds ? (
                `Wait ${seconds}s`
              ) : (
                <>
                  <Mail size={20} />
                  Send OTP
                </>
              )}

            </motion.button>

            {/* Resend OTP */}

            {ticket && (
              <div className="flex justify-between
              text-sm text-purple-200">

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTicket(null);
                    setOtp("");
                    setPassword("");
                    setConfirm("");
                    setError("");
                  }}
                  className="hover:text-pink-300"
                >
                  Edit Email
                </button>

                <button
                  type="button"
                  disabled={busy || seconds > 0}
                  onClick={send}
                  className="hover:text-pink-300
                  disabled:opacity-50"
                >
                  {seconds
                    ? `Resend in ${seconds}s`
                    : "Resend OTP"}
                </button>

              </div>
            )}

          </form>
        )}

        {/* Decorative Divider */}

        <div className="flex items-center gap-4 my-7">

          <div className="flex-1 h-px bg-purple-300/20" />

          <Sparkles
            size={17}
            className="text-purple-300"
          />

          <div className="flex-1 h-px bg-purple-300/20" />

        </div>

        {/* Back to Login */}

        <Link
          to="/login"
          className="flex items-center justify-center
          gap-2 text-purple-200 font-medium
          hover:text-pink-300 transition-colors"
        >
          <ArrowLeft size={18} />
          Back to Login
        </Link>

      </motion.section>
    </main>
  );
}