import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { obtenerClases, matricularse, obtenerMisMatriculas, cancelarMatricula } from "../services/api";

export default function EstudianteCatalogo() {
  const [clases, setClases] = useState([]);
  const [misMatriculas, setMisMatriculas] = useState([]);
  const [vista, setVista] = useState("catalogo"); // catalogo o mis-matriculas
  const [busqueda, setBusqueda] = useState("");
  const [modalidadFiltro, setModalidadFiltro] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [dataClases, dataMatriculas] = await Promise.all([
          obtenerClases(),
          obtenerMisMatriculas(),
        ]);
        setClases(Array.isArray(dataClases) ? dataClases : []);
        setMisMatriculas(Array.isArray(dataMatriculas) ? dataMatriculas : []);
      } catch (err) {
        setError(err.message || "Error al cargar los datos");
      } finally {
        setCargando(false);
      }
    }
    cargarDatos();
  }, []);

  async function handleMatricular(claseId) {
    setError("");
    setMensajeExito("");
    try {
      await matricularse(claseId);
      setMensajeExito("¡Matrícula realizada con éxito!");
      await cargarDatos();
      setTimeout(() => setMensajeExito(""), 3000);
    } catch (err) {
      setError(err.message || "No se pudo completar la matrícula");
    }
  }

  async function handleCancelar(matriculaId) {
    setError("");
    setMensajeExito("");
    try {
      await cancelarMatricula(matriculaId);
      setMensajeExito("Matrícula cancelada correctamente");
      await cargarDatos();
      setTimeout(() => setMensajeExito(""), 3000);
    } catch (err) {
      setError(err.message || "No se pudo cancelar la matrícula");
    }
  }

  const clasesFiltradas = clases.filter((c) => {
    const matchBusqueda = (c.curso_nombre || c.curso || "").toLowerCase().includes(busqueda.toLowerCase()) ||
                          String(c.curso_id).includes(busqueda);
    const matchModalidad = modalidadFiltro ? c.modalidad === modalidadFiltro : true;
    return matchBusqueda && matchModalidad;
  });

  const idsMatriculados = new Set(misMatriculas.filter(m => m.estado === "activa").map(m => m.clase_id));

  return (
    <AppShell rol="estudiante">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2>{vista === "catalogo" ? "Catálogo de Capacitaciones" : "Mis Matrículas"}</h2>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0" }}>
            {vista === "catalogo" ? "Explora las clases disponibles e inscríbete" : "Consulta y gestiona tus inscripciones activas"}
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className={`btn-secondary ${vista === "catalogo" ? "active" : ""}`}
            onClick={() => setVista("catalogo")}
            style={{ background: vista === "catalogo" ? "var(--primary)" : "white", color: vista === "catalogo" ? "white" : "var(--text-main)" }}
          >
            📚 Catálogo
          </button>
          <button
            className={`btn-secondary ${vista === "mis-matriculas" ? "active" : ""}`}
            onClick={() => setVista("mis-matriculas")}
            style={{ background: vista === "mis-matriculas" ? "var(--primary)" : "white", color: vista === "mis-matriculas" ? "white" : "var(--text-main)" }}
          >
            🎓 Mis Matrículas ({misMatriculas.length})
          </button>
        </div>
      </div>

      {error && <div className="error-banner">⚠️ {error}</div>}
      {mensajeExito && <div className="success-banner">✨ {mensajeExito}</div>}

      {vista === "catalogo" && (
        <>
          <div className="filters-bar">
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por nombre de curso..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <select
              className="filter-select"
              value={modalidadFiltro}
              onChange={(e) => setModalidadFiltro(e.target.value)}
            >
              <option value="">Todas las modalidades</option>
              <option value="Virtual">Virtual</option>
              <option value="Presencial">Presencial</option>
              <option value="Hibrida">Híbrida</option>
            </select>
          </div>

          {cargando && <p>Cargando capacitaciones...</p>}

          {!cargando && clasesFiltradas.length === 0 && (
            <div className="admin-card" style={{ textAlign: "center", padding: "40px" }}>
              <p style={{ color: "var(--text-muted)" }}>No se encontraron clases disponibles.</p>
            </div>
          )}

          <div className="catalog-grid">
            {clasesFiltradas.map((c) => {
              const yaMatriculado = idsMatriculados.has(c.id);
              const cuposAgotados = c.cupos_disponibles <= 0;

              return (
                <div className="course-card" key={c.id}>
                  <div className="course-card-header">
                    <span className="course-category-badge">{c.modalidad || "Capacitación"}</span>
                    <h3>Curso #{c.curso_id}</h3>
                  </div>
                  <div className="course-card-body">
                    <div className="course-meta-list">
                      <div className="course-meta-item">
                        <span>📅 Inicio:</span>
                        <strong>{new Date(c.fecha_inicio).toLocaleDateString()}</strong>
                      </div>
                      <div className="course-meta-item">
                        <span>🏁 Fin:</span>
                        <strong>{new Date(c.fecha_fin).toLocaleDateString()}</strong>
                      </div>
                      <div className="course-meta-item">
                        <span>👥 Cupos disponibles:</span>
                        <strong style={{ color: cuposAgotados ? "var(--danger)" : "var(--success)" }}>
                          {c.cupos_disponibles} / {c.cupo_maximo}
                        </strong>
                      </div>
                    </div>

                    <div className="course-footer">
                      <div className="course-price">S/ {c.precio}</div>
                      {yaMatriculado ? (
                        <span className="badge success">Inscrito ✓</span>
                      ) : cuposAgotados ? (
                        <span className="badge danger">Agotado</span>
                      ) : (
                        <button
                          className="btn-primary btn-sm"
                          onClick={() => handleMatricular(c.id)}
                        >
                          Inscribirme
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {vista === "mis-matriculas" && (
        <div className="admin-card">
          {cargando && <p>Cargando tus matrículas...</p>}
          {!cargando && misMatriculas.length === 0 && (
            <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "20px" }}>
              Aún no te has matriculado en ninguna clase.
            </p>
          )}
          {!cargando && misMatriculas.length > 0 && (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Matrícula ID</th>
                    <th>Clase ID</th>
                    <th>Fecha Matrícula</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {misMatriculas.map((m) => (
                    <tr key={m.id}>
                      <td>#{m.id}</td>
                      <td>Clase #{m.clase_id}</td>
                      <td>{new Date(m.fecha_matricula).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${m.estado === "activa" ? "success" : "danger"}`}>
                          {m.estado}
                        </span>
                      </td>
                      <td>
                        {m.estado === "activa" && (
                          <button
                            className="btn-secondary btn-sm"
                            style={{ color: "var(--danger)", borderColor: "var(--danger)" }}
                            onClick={() => handleCancelar(m.id)}
                          >
                            Cancelar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
