import { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import {
  obtenerAdminEstadisticas,
  obtenerCursos,
  crearCurso,
  cambiarEstadoCurso,
  obtenerCategorias,
  crearCategoria,
  cambiarEstadoCategoria,
  obtenerClases,
  crearClase,
  cambiarEstadoClase,
  obtenerUsuarios,
  cambiarEstadoUsuario,
  cambiarRolUsuario,
  obtenerAdminMatriculas,
  cambiarEstadoMatriculaAdmin,
} from "../services/api";

export default function AdministradorPanel() {
  const [pestana, setPestana] = useState("estadisticas");
  const [refresco, setRefresco] = useState(0);

  function cambiarPestana(clave) {
    setPestana(clave);
    setCargando(true);
    setError("");
  }
  const [estadisticas, setEstadisticas] = useState(null);
  const [cursos, setCursos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [clases, setClases] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [matriculas, setMatriculas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  // Modales
  const [modalCurso, setModalCurso] = useState(false);
  const [nombreCurso, setNombreCurso] = useState("");
  const [descCurso, setDescCurso] = useState("");
  const [modCurso, setModCurso] = useState("Virtual");
  const [capCurso, setCapCurso] = useState(30);

  const [modalCat, setModalCat] = useState(false);
  const [nombreCat, setNombreCat] = useState("");
  const [descCat, setDescCat] = useState("");

  const [modalClase, setModalClase] = useState(false);
  const [formClase, setFormClase] = useState({
    curso_id: "",
    modalidad: "Virtual",
    fecha_inicio: "",
    fecha_fin: "",
    precio: 100,
    cupo_maximo: 30,
    docente_id: "",
  });

  useEffect(() => {
    async function cargarDatosTab(tab) {
    try {
      if (tab === "estadisticas") {
        const data = await obtenerAdminEstadisticas();
        setEstadisticas(data);
      } else if (tab === "cursos") {
        const data = await obtenerCursos();
        setCursos(Array.isArray(data) ? data : []);
      } else if (tab === "categorias") {
        const data = await obtenerCategorias();
        setCategorias(Array.isArray(data) ? data : []);
      } else if (tab === "clases") {
        const [dataC, dataU] = await Promise.all([obtenerClases(), obtenerUsuarios()]);
        setClases(Array.isArray(dataC) ? dataC : []);
        setUsuarios(Array.isArray(dataU) ? dataU : []);
      } else if (tab === "usuarios") {
        const data = await obtenerUsuarios();
        setUsuarios(Array.isArray(data) ? data : []);
      } else if (tab === "matriculas") {
        const data = await obtenerAdminMatriculas();
        setMatriculas(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      setError(err.message || "Error al cargar datos");
    } finally {
      setCargando(false);
    }
    }
    cargarDatosTab(pestana);
  }, [pestana, refresco]);

  function mostrarExito(msg) {
    setExito(msg);
    setTimeout(() => setExito(""), 3000);
  }

  // Manejadores de creación/cambio de estado
  async function handleCrearCurso(e) {
    e.preventDefault();
    try {
      await crearCurso({
        nombre: nombreCurso,
        descripcion: descCurso,
        modalidad: modCurso,
        capacidad: Number(capCurso),
      });
      setModalCurso(false);
      setNombreCurso("");
      setDescCurso("");
      mostrarExito("Curso creado con éxito");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleCurso(id, activoActual) {
    try {
      await cambiarEstadoCurso(id, !activoActual);
      mostrarExito("Estado de curso actualizado");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCrearCat(e) {
    e.preventDefault();
    try {
      await crearCategoria({ nombre: nombreCat, descripcion: descCat });
      setModalCat(false);
      setNombreCat("");
      setDescCat("");
      mostrarExito("Categoría creada con éxito");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleCat(id, activoActual) {
    try {
      await cambiarEstadoCategoria(id, !activoActual);
      mostrarExito("Estado de categoría actualizado");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCrearClase(e) {
    e.preventDefault();
    try {
      await crearClase({
        curso_id: formClase.curso_id,
        modalidad: formClase.modalidad,
        fecha_inicio: formClase.fecha_inicio,
        fecha_fin: formClase.fecha_fin,
        precio: formClase.precio,
        cupo_maximo: formClase.cupo_maximo,
        docente_id: formClase.docente_id,
      });
      setModalClase(false);
      mostrarExito("Clase creada con éxito");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleClase(id, activoActual) {
    try {
      await cambiarEstadoClase(id, !activoActual);
      mostrarExito("Estado de clase actualizado");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleUsuario(id, activoActual) {
    try {
      await cambiarEstadoUsuario(id, !activoActual);
      mostrarExito("Estado de usuario actualizado");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCambiarRol(id, nuevoRolId) {
    try {
      await cambiarRolUsuario(id, Number(nuevoRolId));
      mostrarExito("Rol de usuario actualizado");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEstadoMatricula(id, nuevoEstado) {
    try {
      await cambiarEstadoMatriculaAdmin(id, nuevoEstado);
      mostrarExito("Estado de matrícula actualizado");
      setRefresco((r) => r + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppShell rol="administrador">
      <div style={{ marginBottom: "24px" }}>
        <h2>Panel de Administración</h2>
        <p style={{ color: "var(--text-muted)", margin: "4px 0 0" }}>
          Control total sobre cursos, categorías, clases, usuarios y matrículas
        </p>
      </div>

      <div className="filters-bar" style={{ marginBottom: "20px" }}>
        {[
          { key: "estadisticas", label: "📊 Estadísticas" },
          { key: "cursos", label: "📖 Cursos" },
          { key: "categorias", label: "🏷️ Categorías" },
          { key: "clases", label: "🗓️ Clases" },
          { key: "usuarios", label: "👥 Usuarios" },
          { key: "matriculas", label: "📝 Matrículas" },
        ].map((tab) => (
          <button
            key={tab.key}
            className={`btn-secondary ${pestana === tab.key ? "active" : ""}`}
            onClick={() => cambiarPestana(tab.key)}
            style={{
              background: pestana === tab.key ? "var(--primary)" : "white",
              color: pestana === tab.key ? "white" : "var(--text-main)",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="error-banner">⚠️ {error}</div>}
      {exito && <div className="success-banner">✨ {exito}</div>}

      {cargando && <p>Cargando información...</p>}

      {/* ESTADISTICAS */}
      {!cargando && pestana === "estadisticas" && estadisticas && (
        <div className="stats-grid">
          <div className="stat-card">
            <span>Total Usuarios</span>
            <h2>{estadisticas.total_usuarios || 0}</h2>
          </div>
          <div className="stat-card">
            <span>Total Cursos</span>
            <h2>{estadisticas.total_cursos || 0}</h2>
          </div>
          <div className="stat-card">
            <span>Total Clases</span>
            <h2>{estadisticas.total_clases || 0}</h2>
          </div>
          <div className="stat-card">
            <span>Total Matrículas</span>
            <h2>{estadisticas.total_matriculas || 0}</h2>
          </div>
        </div>
      )}

      {/* CURSOS */}
      {!cargando && pestana === "cursos" && (
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3>Gestión de Cursos</h3>
            <button className="btn-primary btn-sm" onClick={() => setModalCurso(true)}>
              + Nuevo Curso
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Modalidad</th>
                  <th>Capacidad</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cursos.map((c) => (
                  <tr key={c.id}>
                    <td>#{c.id}</td>
                    <td><strong>{c.nombre}</strong></td>
                    <td>{c.modalidad}</td>
                    <td>{c.capacidad}</td>
                    <td>
                      <span className={`badge ${c.activo ? "success" : "danger"}`}>
                        {c.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => handleToggleCurso(c.id, c.activo)}
                      >
                        {c.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CATEGORIAS */}
      {!cargando && pestana === "categorias" && (
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3>Gestión de Categorías</h3>
            <button className="btn-primary btn-sm" onClick={() => setModalCat(true)}>
              + Nueva Categoría
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Descripción</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((cat) => (
                  <tr key={cat.id}>
                    <td>#{cat.id}</td>
                    <td><strong>{cat.nombre}</strong></td>
                    <td>{cat.descripcion}</td>
                    <td>
                      <span className={`badge ${cat.activo ? "success" : "danger"}`}>
                        {cat.activo ? "Activa" : "Inactiva"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => handleToggleCat(cat.id, cat.activo)}
                      >
                        {cat.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLASES */}
      {!cargando && pestana === "clases" && (
        <div className="admin-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h3>Gestión de Clases</h3>
            <button className="btn-primary btn-sm" onClick={() => setModalClase(true)}>
              + Nueva Clase
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Curso ID</th>
                  <th>Modalidad</th>
                  <th>Inicio / Fin</th>
                  <th>Precio</th>
                  <th>Cupos</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clases.map((c) => (
                  <tr key={c.id}>
                    <td>#{c.id}</td>
                    <td>Curso #{c.curso_id}</td>
                    <td>{c.modalidad}</td>
                    <td>{new Date(c.fecha_inicio).toLocaleDateString()} - {new Date(c.fecha_fin).toLocaleDateString()}</td>
                    <td>S/ {c.precio}</td>
                    <td>{c.cupos_disponibles} / {c.cupo_maximo}</td>
                    <td>
                      <span className={`badge ${c.activo ? "success" : "danger"}`}>
                        {c.activo ? "Activa" : "Inactiva"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => handleToggleClase(c.id, c.activo)}
                      >
                        {c.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USUARIOS */}
      {!cargando && pestana === "usuarios" && (
        <div className="admin-card">
          <h3 style={{ marginBottom: "20px" }}>Gestión de Usuarios</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombres</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Cambiar Rol</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td><strong>{u.nombres} {u.apellidos}</strong></td>
                    <td>{u.correo}</td>
                    <td><span className="badge info">{u.rol}</span></td>
                    <td>
                      <span className={`badge ${u.activo ? "success" : "danger"}`}>
                        {u.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <select
                        className="filter-select"
                        style={{ padding: "4px 8px", fontSize: "12px" }}
                        defaultValue={u.rol_id}
                        onChange={(e) => handleCambiarRol(u.id, e.target.value)}
                      >
                        <option value="1">Estudiante</option>
                        <option value="2">Docente</option>
                        <option value="3">Administrador</option>
                      </select>
                    </td>
                    <td>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => handleToggleUsuario(u.id, u.activo)}
                      >
                        {u.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MATRICULAS */}
      {!cargando && pestana === "matriculas" && (
        <div className="admin-card">
          <h3 style={{ marginBottom: "20px" }}>Gestión Global de Matrículas</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Estudiante ID</th>
                  <th>Clase ID</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Cambiar Estado</th>
                </tr>
              </thead>
              <tbody>
                {matriculas.map((m) => (
                  <tr key={m.id}>
                    <td>#{m.id}</td>
                    <td>Estudiante #{m.estudiante_id}</td>
                    <td>Clase #{m.clase_id}</td>
                    <td>{new Date(m.fecha_matricula).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${m.estado === "activa" ? "success" : "danger"}`}>
                        {m.estado}
                      </span>
                    </td>
                    <td>
                      <select
                        className="filter-select"
                        style={{ padding: "4px 8px", fontSize: "12px" }}
                        defaultValue={m.estado}
                        onChange={(e) => handleEstadoMatricula(m.id, e.target.value)}
                      >
                        <option value="activa">Activa</option>
                        <option value="cancelada">Cancelada</option>
                        <option value="completada">Completada</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL CREAR CURSO */}
      {modalCurso && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Crear Nuevo Curso</h3>
              <button className="close-btn" onClick={() => setModalCurso(false)}>✕</button>
            </div>
            <form onSubmit={handleCrearCurso}>
              <div className="form-group">
                <label>Nombre del Curso</label>
                <input
                  type="text"
                  value={nombreCurso}
                  onChange={(e) => setNombreCurso(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <input
                  type="text"
                  value={descCurso}
                  onChange={(e) => setDescCurso(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Modalidad</label>
                <select
                  className="filter-select"
                  style={{ width: "100%" }}
                  value={modCurso}
                  onChange={(e) => setModCurso(e.target.value)}
                >
                  <option value="Virtual">Virtual</option>
                  <option value="Presencial">Presencial</option>
                  <option value="Hibrida">Híbrida</option>
                </select>
              </div>
              <div className="form-group">
                <label>Capacidad</label>
                <input
                  type="number"
                  value={capCurso}
                  onChange={(e) => setCapCurso(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">Guardar Curso</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CREAR CATEGORIA */}
      {modalCat && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Crear Nueva Categoría</h3>
              <button className="close-btn" onClick={() => setModalCat(false)}>✕</button>
            </div>
            <form onSubmit={handleCrearCat}>
              <div className="form-group">
                <label>Nombre</label>
                <input
                  type="text"
                  value={nombreCat}
                  onChange={(e) => setNombreCat(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <input
                  type="text"
                  value={descCat}
                  onChange={(e) => setDescCat(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">Guardar Categoría</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CREAR CLASE */}
      {modalClase && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Crear Nueva Clase</h3>
              <button className="close-btn" onClick={() => setModalClase(false)}>✕</button>
            </div>
            <form onSubmit={handleCrearClase}>
              <div className="form-group">
                <label>ID del Curso</label>
                <input
                  type="number"
                  value={formClase.curso_id}
                  onChange={(e) => setFormClase({ ...formClase, curso_id: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Modalidad</label>
                <select
                  className="filter-select"
                  style={{ width: "100%" }}
                  value={formClase.modalidad}
                  onChange={(e) => setFormClase({ ...formClase, modalidad: e.target.value })}
                >
                  <option value="Virtual">Virtual</option>
                  <option value="Presencial">Presencial</option>
                  <option value="Hibrida">Híbrida</option>
                </select>
              </div>
              <div className="form-group">
                <label>Fecha Inicio</label>
                <input
                  type="date"
                  value={formClase.fecha_inicio}
                  onChange={(e) => setFormClase({ ...formClase, fecha_inicio: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Fecha Fin</label>
                <input
                  type="date"
                  value={formClase.fecha_fin}
                  onChange={(e) => setFormClase({ ...formClase, fecha_fin: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Precio (S/)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formClase.precio}
                  onChange={(e) => setFormClase({ ...formClase, precio: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Cupo Máximo</label>
                <input
                  type="number"
                  value={formClase.cupo_maximo}
                  onChange={(e) => setFormClase({ ...formClase, cupo_maximo: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>ID del Docente</label>
                <input
                  type="number"
                  value={formClase.docente_id}
                  onChange={(e) => setFormClase({ ...formClase, docente_id: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">Guardar Clase</button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
