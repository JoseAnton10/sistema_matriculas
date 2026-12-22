import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export default function AppShell({ children, rol }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const usuario = JSON.parse(localStorage.getItem("usuario") || "{}");

  function cerrarSesion() {
    localStorage.removeItem("token");
    localStorage.removeItem("rol");
    localStorage.removeItem("usuario");
    navigate("/", { replace: true });
  }

  const navItems = {
    estudiante: [
      { path: "/estudiante", label: "Catálogo de Clases", icon: "📚" },
      { path: "/estudiante/mis-matriculas", label: "Mis Matrículas", icon: "🎓" },
    ],
    docente: [
      { path: "/docente", label: "Mis Clases Asignadas", icon: "👨‍🏫" },
    ],
    administrador: [
      { path: "/administrador", label: "Panel General", icon: "📊" },
      { path: "/administrador/cursos", label: "Cursos", icon: "📖" },
      { path: "/administrador/categorias", label: "Categorías", icon: "🏷️" },
      { path: "/administrador/clases", label: "Clases", icon: "🗓️" },
      { path: "/administrador/usuarios", label: "Usuarios", icon: "👥" },
      { path: "/administrador/matriculas", label: "Matrículas", icon: "📝" },
    ],
  };

  const links = navItems[rol] || [];
  const iniciales = usuario.nombres ? `${usuario.nombres[0]}${usuario.apellidos ? usuario.apellidos[0] : ""}`.toUpperCase() : "U";

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div>
          <div className="sidebar-header">
            <div className="sidebar-logo">
              Capacita<span>v2</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            {links.map((item) => {
              const activo = location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  className={`nav-item ${activo ? "active" : ""}`}
                  onClick={() => navigate(item.path)}
                >
                  <span>{item.icon}</span>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="sidebar-role-card">
          <p>Rol activo</p>
          <h4>{rol.charAt(0).toUpperCase() + rol.slice(1)}</h4>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-title">
            Sistema de Matrículas
          </div>
          <div className="topbar-user">
            <div className="user-chip" onClick={() => setDropdownOpen(!dropdownOpen)}>
              <div className="user-avatar">{iniciales}</div>
              <div className="user-info-text">
                <div className="name">{usuario.nombres || "Usuario"}</div>
                <div className="role">{rol}</div>
              </div>
            </div>
            {dropdownOpen && (
              <div className="user-dropdown show">
                <button className="dropdown-item" onClick={() => { setDropdownOpen(false); navigate(`/${rol}`); }}>
                  🏠 Ir al Panel
                </button>
                <button className="dropdown-item danger" onClick={cerrarSesion}>
                  🚪 Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="app-content">
          {children}
        </div>
      </div>
    </div>
  );
}
