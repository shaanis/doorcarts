import React, { useState, useEffect } from "react";
import { auth, database } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { ref, get, query, orderByChild, equalTo } from "firebase/database";
import { Eye, EyeOff, LogIn, Shield, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";

const Auth = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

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

  const handleFocus = (field) => {
    setFocusedField(field);
  };

  const handleBlur = () => {
    setFocusedField(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Show loading toast
    const loadingToast = toast.loading("Authenticating...");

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
        
        // Success toast
        toast.success(`Welcome back, ${staffData.name || user.email}!`, {
          id: loadingToast,
        });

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

        // Success toast for generic user
        toast.success(`Welcome back, ${user.email}!`, {
          id: loadingToast,
        });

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
      if (error.code === "auth/too-many-requests") errorMsg = "Too many attempts. Please try again later.";

      // Error toast
      toast.error(errorMsg, {
        id: loadingToast,
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toast Container */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #374151',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: '500',
          },
          success: {
            style: {
              background: '#065f46',
              color: '#ecfdf5',
              border: '1px solid #047857',
            },
            iconTheme: {
              primary: '#10b981',
              secondary: '#ecfdf5',
            },
          },
          error: {
            style: {
              background: '#7f1d1d',
              color: '#fef2f2',
              border: '1px solid #dc2626',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fef2f2',
            },
          },
          loading: {
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: "1px solid '#374151",
            },
          },
        }}
      />

      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
        <div className="w-full max-w-md">
          {/* Security Badge */}
          <div className="flex justify-center mb-6">
            <div className="flex items-center gap-2 bg-gray-800/50 border border-gray-700 rounded-full px-4 py-2">
              <Shield size={16} className="text-green-400" />
              <span className="text-sm text-gray-300">Secure Authentication</span>
            </div>
          </div>

          <div className="bg-gray-800/40 backdrop-blur-lg rounded-2xl shadow-2xl overflow-hidden border border-gray-700/50">
            {/* Header */}
            <div className="relative bg-gradient-to-r from-gray-900 to-gray-800 py-10 px-8 text-center border-b border-gray-700/50">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10"></div>
              <div className="relative z-10">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl shadow-lg">
                    <LogIn size={32} className="text-white" />
                  </div>
                </div>
                <h1 className="text-white text-2xl font-bold mb-2">
                  Secure Access Portal
                </h1>
                <p className="text-gray-400 text-sm">
                  Enter your credentials to continue
                </p>
              </div>
            </div>

            {/* Form */}
            <div className="py-8 px-8">
              <form onSubmit={handleSubmit}>
                {/* Email */}
                <div className="mb-6">
                  <label
                    className="block text-gray-300 text-sm font-medium mb-3"
                    htmlFor="email"
                  >
                    <div className="flex items-center gap-2">
                      <User size={16} />
                      Email Address
                    </div>
                  </label>
                  <div className={`relative transition-all duration-200 ${
                    focusedField === 'email' ? 'transform scale-[1.02]' : ''
                  }`}>
                    <input
                      id="email"
                      type="email"
                      placeholder="name@company.com"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      onFocus={() => handleFocus('email')}
                      onBlur={handleBlur}
                      required
                      className="w-full p-4 bg-gray-700/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all duration-200 text-white placeholder-gray-400"
                    />
                    {focusedField === 'email' && (
                      <div className="absolute inset-0 rounded-xl border-2 border-blue-500/30 pointer-events-none"></div>
                    )}
                  </div>
                </div>

                {/* Password */}
                <div className="mb-8">
                  <label
                    className="block text-gray-300 text-sm font-medium mb-3"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <div className={`relative transition-all duration-200 ${
                    focusedField === 'password' ? 'transform scale-[1.02]' : ''
                  }`}>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      onFocus={() => handleFocus('password')}
                      onBlur={handleBlur}
                      required
                      className="w-full p-4 bg-gray-700/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all duration-200 text-white placeholder-gray-400 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-300 transition-colors duration-200 p-1 rounded-lg hover:bg-gray-600/50"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                    {focusedField === 'password' && (
                      <div className="absolute inset-0 rounded-xl border-2 border-blue-500/30 pointer-events-none"></div>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-xl py-4 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-blue-500/25 flex items-center justify-center gap-3 group"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={20} className="group-hover:translate-x-0.5 transition-transform" />
                      <span>Sign In</span>
                    </>
                  )}
                </button>
              </form>

              {/* Footer Note */}
              <div className="mt-6 text-center">
                <p className="text-xs text-gray-500">
                  Protected by enterprise-grade security
                </p>
              </div>
            </div>
          </div>

          {/* Version Info */}
          <div className="text-center mt-6">
            <p className="text-xs text-gray-500">
              System v2.4.1 • Secure Access
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Auth;