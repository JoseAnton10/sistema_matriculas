
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { iniciarSesion } from "../services/api";

export default function Login() {
  const [correo, setCorreo] = useState("admin@demo.matriculas");
  const [password, setPassword] = useState("Demo12345!");
  const [rolSeleccionado, setRolSeleccionado] = useState("administrador");
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const navigate = useNavigate();

  const demoCredenciales = {
    estudiante: { correo: "estudiante@demo.matriculas", pass: "Demo12345!" },
    docente: { correo: "docente@demo.matriculas", pass: "Demo12345!" },
    administrador: { correo: "admin@demo.matriculas", pass: "Demo12345!" },
  };

  function seleccionarRol(rol) {
    setRolSeleccionado(rol);
    setCorreo(demoCredenciales[rol].correo);
    setPassword(demoCredenciales[rol].pass);
  }

  async function manejarLogin(e) {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      const datos = await iniciarSesion(correo, password);

      if (!datos.access_token || !datos.rol) {
        throw new Error("La respuesta del servidor está incompleta.");
      }

      const rutas = {
        estudiante: "/estudiante",
        docente: "/docente",
        administrador: "/administrador",
      };

      const rolServidor = datos.rol.toLowerCase();
      const ruta = rutas[rolServidor];

      if (!ruta) {
        throw new Error("El rol del usuario no es válido.");
      }

      localStorage.setItem("token", datos.access_token);
      localStorage.setItem("rol", rolServidor);
      localStorage.setItem(
        "usuario",
        JSON.stringify({
          usuario_id: datos.usuario_id,
          nombres: datos.nombres,
          apellidos: datos.apellidos,
          correo: datos.correo,
          rol: datos.rol,
        })
      );

      navigate(ruta, { replace: true });
    } catch (err) {
      setError(err.message || "Error al iniciar sesión");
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
          <h1>Sistema Integral de Matrículas y Gestión Académica</h1>
          <p>Plataforma moderna diseñada para optimizar la experiencia de estudiantes, docentes y administradores con control total en tiempo real.</p>
          
          <div className="brand-benefits">
            <div className="benefit-item">
              <div className="benefit-check">✓</div>
              <span>Matrículas ágiles y control de cupos</span>
            </div>
            <div className="benefit-item">
              <div className="benefit-check">✓</div>
              <span>Gestión de clases y asistencia docente</span>
            </div>
            <div className="benefit-item">
              <div className="benefit-check">✓</div>
              <span>Estadísticas avanzadas para administración</span>
            </div>
          </div>
        </div>

        <div className="brand-stats">
          <div className="stat-item">
            <h3>+500</h3>
            <p>Estudiantes activos</p>
          </div>
          <div className="stat-item">
            <h3>100%</h3>
            <p>Disponibilidad cloud</p>
          </div>
        </div>
      </div>

      <div className="auth-form-container">
        <form className="auth-card" onSubmit={manejarLogin}>
          <h2>Iniciar sesión</h2>
          <p className="subtitle">Selecciona tu rol de prueba o ingresa tus credenciales</p>

          <div className="role-selector-grid">
            <div
              className={`role-card ${rolSeleccionado === "estudiante" ? "active" : ""}`}
              onClick={() => seleccionarRol("estudiante")}
            >
              <strong>Estudiante</strong>
              <span>Catálogo</span>
            </div>
            <div
              className={`role-card ${rolSeleccionado === "docente" ? "active" : ""}`}
              onClick={() => seleccionarRol("docente")}
            >
              <strong>Docente</strong>
              <span>Clases</span>
            </div>
            <div
              className={`role-card ${rolSeleccionado === "administrador" ? "active" : ""}`}
              onClick={() => seleccionarRol("administrador")}
            >
              <strong>Admin</strong>
              <span>Gestión</span>
            </div>
          </div>

          {error && <div className="error-banner">⚠️ {error}</div>}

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
                placeholder="Tu contraseña"
                required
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

          <button type="submit" className="btn-primary" disabled={cargando}>
            {cargando ? "Ingresando..." : "Acceder al sistema"}
          </button>

          <div className="auth-footer-link">
            ¿No tienes una cuenta? <Link to="/registro">Regístrate aquí</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

