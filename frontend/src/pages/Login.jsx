
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { iniciarSesion } from "../services/api";

export default function Login() {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const navigate = useNavigate();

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

      const ruta = rutas[datos.rol.toLowerCase()];

      if (!ruta) {
        throw new Error("El rol del usuario no es válido.");
      }

      localStorage.setItem("token", datos.access_token);
      localStorage.setItem("rol", datos.rol.toLowerCase());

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
    <main className="login-container">
      <form className="login-card" onSubmit={manejarLogin}>
        <h1>Sistema de Matrículas</h1>
        <p>Ingresa a tu cuenta para continuar</p>

        <label htmlFor="correo">Correo electrónico</label>
        <input
          id="correo"
          type="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="correo@ejemplo.com"
          required
        />

        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Tu contraseña"
          required
        />

        {error && <p className="error-message">{error}</p>}

        <button type="submit" disabled={cargando}>
          {cargando ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
}
