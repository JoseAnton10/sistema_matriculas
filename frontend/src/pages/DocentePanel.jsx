import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { obtenerMisClases, obtenerEstudiantesClase } from "../services/api";

export default function DocentePanel() {
  const [clases, setClases] = useState([]);
  const [claseSeleccionada, setClaseSeleccionada] = useState(null);
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoEstudiantes, setCargandoEstudiantes] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarMisClases() {
      try {
        const data = await obtenerMisClases();
        setClases(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Error al cargar las clases asignadas");
      } finally {
        setCargando(false);
      }
    }
    cargarMisClases();
  }, []);

  async function verEstudiantes(clase) {
    setClaseSeleccionada(clase);
    setCargandoEstudiantes(true);
    try {
      const data = await obtenerEstudiantesClase(clase.clase_id);
      setEstudiantes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Error al cargar estudiantes");
    } finally {
      setCargandoEstudiantes(false);
    }
  }

  return (
    <AppShell rol="docente">
      <div style={{ marginBottom: "24px" }}>
        <h2>Panel del Docente</h2>
        <p style={{ color: "var(--text-muted)", margin: "4px 0 0" }}>
          Consulta tus clases asignadas y el listado de estudiantes matriculados
        </p>
      </div>

      {error && <div className="error-banner">⚠️ {error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: claseSeleccionada ? "1fr 1fr" : "1fr", gap: "24px" }}>
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <h3>Mis Clases Asignadas</h3>
          {cargando && <p>Cargando clases...</p>}
          {!cargando && clases.length === 0 && (
            <p style={{ color: "var(--text-muted)", padding: "20px 0" }}>No tienes clases asignadas actualmente.</p>
          )}
          {!cargando && clases.length > 0 && (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Curso</th>
                    <th>Modalidad</th>
                    <th>Cupos</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {clases.map((c) => (
                    <tr key={c.clase_id}>
                      <td><strong>{c.curso}</strong></td>
                      <td>
                        <span className="badge info">{c.modalidad}</span>
                      </td>
                      <td>
                        {c.cupos_ocupados} / {c.cupo_maximo}
                      </td>
                      <td>
                        <button
                          className="btn-primary btn-sm"
                          onClick={() => verEstudiantes(c)}
                        >
                          Ver Estudiantes
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {claseSeleccionada && (
          <div className="admin-card" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3>Estudiantes: {claseSeleccionada.curso}</h3>
              <button
                className="close-btn"
                onClick={() => { setClaseSeleccionada(null); setEstudiantes([]); }}
              >
                ✕
              </button>
            </div>

            {cargandoEstudiantes && <p>Cargando estudiantes...</p>}
            {!cargandoEstudiantes && estudiantes.length === 0 && (
              <p style={{ color: "var(--text-muted)", padding: "20px 0" }}>No hay estudiantes matriculados en esta clase.</p>
            )}
            {!cargandoEstudiantes && estudiantes.length > 0 && (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th>Correo</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estudiantes.map((e) => (
                      <tr key={e.matricula_id}>
                        <td><strong>{e.nombres} {e.apellidos}</strong></td>
                        <td>{e.correo}</td>
                        <td>{new Date(e.fecha_matricula).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
