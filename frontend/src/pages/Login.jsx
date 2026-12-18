import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Existing login functionality

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login({
        email: email.trim(),
        password,
      });

      navigate("/dashboard", { replace: true });
    } catch (error) {
      setError(
        error.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-screen flex items-center
      justify-center px-5 py-10 text-white
      bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/images/auth-bg.png')",
        backgroundColor: "#0c071c",
      }}
    >
      {/* Background Overlay */}

      <div className="absolute inset-0 bg-[#080611]/20" />

      {/* Login Card */}

      <motion.div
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
          className="flex justify-center items-center
          gap-3 mb-7 group"
        >
          <div className="relative">
            <BookOpen size={36} className="text-purple-400" />

            <Sparkles
              size={15}
              className="absolute -top-2 -right-2
              text-pink-300"
            />
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            MyStory
            <span className="text-purple-400">AI</span>
          </h1>
        </Link>

        {/* Heading */}

        <h2
          className="text-4xl sm:text-[42px]
          font-bold text-center text-[#fff2dc]"
          style={{
            fontFamily: "Georgia, serif",
          }}
        >
          Welcome Back
        </h2>

        <p className="text-gray-300 text-center mt-3 mb-8">
          Your next adventure awaits...
        </p>

        {/* Login Form */}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Address */}

          <div>
            <label
              htmlFor="email"
              className="block mb-2 text-sm
              font-medium text-purple-100"
            >
              Email Address
            </label>

            <div
              className="flex items-center gap-3
              bg-purple-300/10 border border-purple-300/30
              rounded-xl px-4
              focus-within:border-purple-400
              focus-within:shadow-[0_0_15px_#a855f733]
              transition-all"
            >
              <Mail size={20} className="text-purple-300 shrink-0" />

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-w-0 bg-transparent
                py-3.5 outline-none text-white
                placeholder:text-gray-400"
                autoComplete="email"
                required
              />
            </div>
          </div>

          {/* Password */}

          <div>
            <label
              htmlFor="password"
              className="block mb-2 text-sm
              font-medium text-purple-100"
            >
              Password
            </label>

            <div
              className="flex items-center gap-3
              bg-purple-300/10 border border-purple-300/30
              rounded-xl px-4
              focus-within:border-purple-400
              focus-within:shadow-[0_0_15px_#a855f733]
              transition-all"
            >
              <Lock size={20} className="text-purple-300 shrink-0" />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-w-0 bg-transparent
                py-3.5 outline-none text-white
                placeholder:text-gray-400"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="text-purple-200
                hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {/* Error Message */}

          {error && (
            <div
              role="alert"
              className="bg-red-500/15
              border border-red-400/40
              text-red-200 text-sm p-3 rounded-xl"
            >
              {error}
            </div>
          )}
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-purple-300
              hover:text-pink-400 transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          {/* Login Button */}

          <motion.button
            type="submit"
            disabled={loading}
            whileHover={loading ? {} : { scale: 1.02 }}
            whileTap={loading ? {} : { scale: 0.98 }}
            className="w-full py-3.5 rounded-full
            font-bold text-lg text-white
            bg-gradient-to-r
            from-[#9333b5] via-[#c026a0] to-[#ec4899]
            border border-pink-300/50
            shadow-[0_0_25px_#ec489944]
            hover:shadow-[0_0_35px_#ec489977]
            transition-all duration-300
            disabled:opacity-50
            disabled:cursor-not-allowed
            flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <Loader2 size={22} className="animate-spin" />
                Logging in...
              </>
            ) : (
              <>
                <LogIn size={22} />
                Login
              </>
            )}
          </motion.button>
        </form>

        {/* Decorative Divider */}

        <div className="flex items-center gap-4 my-7">
          <div className="flex-1 h-px bg-purple-300/20" />

          <Sparkles size={17} className="text-purple-300" />

          <div className="flex-1 h-px bg-purple-300/20" />
        </div>

        {/* Signup Link */}

        <p className="text-center text-gray-300">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="text-pink-300 font-semibold
            hover:text-pink-200 hover:underline"
          >
            Sign Up
          </Link>
        </p>

        {/* Back to Home */}

        <Link
          to="/"
          className="flex items-center justify-center
          gap-2 text-gray-300 mt-6
          hover:text-white transition-colors"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>
      </motion.div>
    </div>
  );
}
