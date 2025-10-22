import React, { useState, useEffect } from "react";
import { auth, database } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { ref, get, query, orderByChild, equalTo } from "firebase/database";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Auth = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // ✅ Auto-redirect if user already logged in
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      const userType = user?.userType?.toLowerCase?.();
      if (userType === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/staff", { replace: true });
      }
    }
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // ✅ Firebase Auth
      const userCredential = await signInWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );
      const { user } = userCredential;
      console.log("User signed in:", user);

      // ✅ Query staff collection
      const usersRef = ref(database, "staff");
      const userQuery = query(
        usersRef,
        orderByChild("email"),
        equalTo(formData.email.toLowerCase().trim())
      );
      const snapshot = await get(userQuery);

      if (snapshot.exists()) {
        const staffData = Object.values(snapshot.val())[0];
        console.log("Matched staff data:", staffData);

        // ✅ Store staff details + uid
        localStorage.setItem(
          "user",
          JSON.stringify({ ...staffData, uid: user.uid })
        );

        const userType = staffData?.userType?.toLowerCase();
        if (userType === "admin") {
          navigate("/admin");
        } else {
          navigate("/staff");
        }
      } else {
        // ✅ If no staff record found, still allow login
        localStorage.setItem(
          "user",
          JSON.stringify({ email: user.email, uid: user.uid })
        );
        navigate("/staff");
      }
    } catch (error) {
      console.error("Login error:", error);

      let errorMsg = "Login failed. Please try again.";
      if (error.code === "auth/invalid-email") errorMsg = "Invalid email format.";
      if (error.code === "auth/user-not-found") errorMsg = "No account found with this email.";
      if (error.code === "auth/wrong-password") errorMsg = "Incorrect password.";
      if (error.code === "auth/invalid-credential") errorMsg = "Invalid email or password.";
      if (error.code === "auth/network-request-failed") errorMsg = "Network error. Please check your connection.";

      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
          {/* Header */}
          <div className="relative bg-gradient-to-r from-indigo-600 to-purple-600 py-8 px-8 text-center">
            <h1 className="text-white text-3xl font-bold relative z-10">
              Welcome Back
            </h1>
            <p className="text-indigo-100 mt-2 text-sm relative z-10">
              Sign in to continue your journey
            </p>
          </div>

          {/* Form */}
          <div className="py-8 px-8">
            <form onSubmit={handleSubmit}>
              {/* Email */}
              <div className="mb-5">
                <label
                  className="block text-gray-700 text-sm font-medium mb-2"
                  htmlFor="email"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full p-3.5 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Password */}
              <div className="mb-6 relative">
                <label
                  className="block text-gray-700 text-sm font-medium mb-2"
                  htmlFor="password"
                >
                  Password
                </label>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  className="w-full p-3.5 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-[38px] text-gray-500"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl py-3 font-medium hover:opacity-90 transition disabled:opacity-70"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
