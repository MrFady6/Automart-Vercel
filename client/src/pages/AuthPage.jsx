import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

function isValidGmail(email) {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(String(email || "").trim());
}

export default function AuthPage({ mode = "login" }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "buyer",
    city: "Lahore",
    phone: "",
  });
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const user = await login({ email: form.email, password: form.password });
        window.location.href = location.state?.from || routeByRole(user.role);
      } else {
        if (!isValidGmail(form.email)) {
          toast.error("Please enter a valid Gmail address.");
          setLoading(false);
          return;
        }
        const user = await register(form);
        window.location.href = routeByRole(user.role);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-screen">
      <div className="container auth-single">
        <div className="card auth-card auth-card--single">
          <div className="card__body">
            <p className="card__title">{isLogin ? "Login to AutoMart" : "Create your AutoMart account"}</p>
            <p className="card__sub">
              {isLogin
                ? "Enter your email and password to continue."
                : "Create a buyer or seller account using a valid Gmail address."}
            </p>
            <div className="divider" />
            <form className="stack" onSubmit={onSubmit}>
              {!isLogin ? (
                <>
                  <input
                    className="input"
                    placeholder="Full name"
                    value={form.name}
                    onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
                    required
                  />
                  <div className="form-grid">
                    <select
                      className="select"
                      value={form.role}
                      onChange={(e) => setForm((c) => ({ ...c, role: e.target.value }))}
                    >
                      <option value="buyer">Buyer</option>
                      <option value="seller">Seller</option>
                    </select>
                    <input
                      className="input"
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => setForm((c) => ({ ...c, city: e.target.value }))}
                    />
                  </div>
                  <input
                    className="input"
                    placeholder="Phone"
                    value={form.phone}
                    onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
                  />
                </>
              ) : null}

              <input
                className="input"
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
                required
              />
              <input
                className="input"
                type="password"
                placeholder="Password"
                value={form.password}
                onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))}
                required
              />
              <button className="btn btn--primary" type="submit" disabled={loading}>
                {loading ? "Please wait..." : isLogin ? "Login" : "Create Account"}
              </button>
            </form>
            <div className="divider" />
            <p className="small muted">
              {isLogin ? "Need an account?" : "Already have an account?"}{" "}
              <Link className="btn--link" to={isLogin ? "/register" : "/login"}>
                {isLogin ? "Register here" : "Login here"}
              </Link>
            </p>
            {isLogin ? (
              <p className="small muted">
                <Link className="btn--link" to="/forgot-password">
                  Forgot password?
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function routeByRole(role) {
  if (role === "seller") return "/seller";
  if (role === "admin") return "/admin";
  return "/";
}
