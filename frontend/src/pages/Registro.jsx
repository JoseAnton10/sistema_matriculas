import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registrarUsuario } from "../services/api";

export default function Registro() {
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [rolId, setRolId] = useState(1); // 1: estudiante, 2: docente, 3: admin
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);
  const [cargando, setCargando] = useState(false);

  const navigate = useNavigate();

  async function manejarRegistro(e) {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      await registrarUsuario({
        nombres,
        apellidos,
        correo,
        password,
        rol_id: Number(rolId),
      });

      setExito(true);
      setTimeout(() => {
        navigate("/", { replace: true });
      }, 2000);
    } catch (err) {
      setError(err.message || "Error al registrar el usuario");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-brand-panel">
        <div className="brand-logo">
          Capacita<span>v2</span>
        </div>
        <div className="brand-content">
          <h1>Únete a la Comunidad Académica Líder</h1>
          <p>Crea tu cuenta hoy mismo para acceder a cursos especializados, material exclusivo y certificación oficial.</p>
        </div>
        <div className="brand-stats">
          <div className="stat-item">
            <h3>100%</h3>
            <p>Acceso en línea</p>
          </div>
        </div>
      </div>

      <div className="auth-form-container">
        <form className="auth-card" onSubmit={manejarRegistro}>
          <h2>Crear cuenta</h2>
          <p className="subtitle">Completa tus datos para registrarte</p>

          {error && <div className="error-banner">⚠️ {error}</div>}
          {exito && <div className="success-banner">¡Registro exitoso! Redirigiendo al login...</div>}

          <div className="role-selector-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            <div
              className={`role-card ${rolId === 1 ? "active" : ""}`}
              onClick={() => setRolId(1)}
            >
              <strong>Estudiante</strong>
            </div>
            <div
              className={`role-card ${rolId === 2 ? "active" : ""}`}
              onClick={() => setRolId(2)}
            >
              <strong>Docente</strong>
            </div>
            <div
              className={`role-card ${rolId === 3 ? "active" : ""}`}
              onClick={() => setRolId(3)}
            >
              <strong>Admin</strong>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="nombres">Nombres</label>
            <input
              id="nombres"
              type="text"
              value={nombres}
              onChange={(e) => setNombres(e.target.value)}
              placeholder="Tus nombres"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="apellidos">Apellidos</label>
            <input
              id="apellidos"
              type="text"
              value={apellidos}
              onChange={(e) => setApellidos(e.target.value)}
              placeholder="Tus apellidos"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="correo@ejemplo.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <div className="input-with-icon">
              <input
                id="password"
                type={verPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                required
                minLength={6}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setVerPassword(!verPassword)}
              >
                {verPassword ? "Ocultar" : "Ver"}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={cargando || exito}>
            {cargando ? "Registrando..." : "Crear cuenta"}
          </button>

          <div className="auth-footer-link">
            ¿Ya tienes una cuenta? <Link to="/">Inicia sesión</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
