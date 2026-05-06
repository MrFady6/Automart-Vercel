import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function MainLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(location.pathname);

  if (isAuthPage) {
    return (
      <div className="site-shell">
        <main>{children}</main>
      </div>
    );
  }

  return (
    <div className="site-shell">
      <header className={`site-header ${isHome ? "site-header--home" : "site-header--plain"}`}>
        <div className="container navbar">
          <Link className="brand brand--image" to="/">
            <img className="brand__image" src="/automart-logo.png" alt="AutoMart" />
          </Link>

          <nav className="navlinks navlinks--pro">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/listings">Used Cars</NavLink>
            {user?.role === "buyer" ? <NavLink to="/profile">Profile</NavLink> : null}
            {user?.role === "seller" ? <NavLink to="/seller">Seller Dashboard</NavLink> : null}
            {user?.role === "admin" ? <NavLink to="/admin">Admin Dashboard</NavLink> : null}
            {user && user.role !== "admin" ? <NavLink to="/chat">Chat</NavLink> : null}
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <span className="nav-user">{user.name}</span>
                <button className="btn btn--primary" onClick={logout}>
                  Logout
                </button>
              </>
            ) : !isAuthPage ? (
              <>
                <Link className="btn btn--ghost" to="/login">
                  Login
                </Link>
                <Link className="btn btn--primary" to="/register">
                  Register
                </Link>
              </>
            ) : null}
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="site-footer site-footer--alt">
        <div className="container footer-grid">
          <div>
            <p className="footer-title">AutoMart</p>
            <p className="footer-copy">
              Used cars marketplace with seller tools, admin controls, vehicle chat, and marketplace filters.
            </p>
          </div>

          <div>
            <p className="footer-title">Quick Links</p>
            <div className="footer-links">
              <Link to="/">Home</Link>
              <Link to="/listings">Browse Cars</Link>
              {user && user.role !== "admin" ? <Link to="/chat">Chat</Link> : null}
            </div>
          </div>

          <div>
            <p className="footer-title">Marketplace</p>
            <div className="footer-links">
              <span>Lahore</span>
              <span>Karachi</span>
              <span>Islamabad</span>
              <span>Multan</span>
            </div>
          </div>
        </div>
        <div className="container partner-strip">
          {["Toyota", "Honda", "Suzuki", "Kia", "Hyundai", "Changan", "MG", "Haval"].map((brand) => (
            <span key={brand} className="partner-chip">
              <span className="partner-chip__mark">{brand.slice(0, 2).toUpperCase()}</span>
              {brand}
            </span>
          ))}
        </div>
      </footer>
    </div>
  );
}
