
const API_URL = "http://127.0.0.1:8000";

export async function iniciarSesion(correo, password) {
  const respuesta = await fetch(`${API_URL}/usuarios/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      correo,
      password,
    }),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudo iniciar sesión"
    );
  }

  return datos;
}



export async function obtenerMisClases() {
  const token = localStorage.getItem("token");

  const respuesta = await fetch(
    `${API_URL}/docente/mis-clases`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudieron obtener las clases"
    );
  }

  return datos;
}

export async function obtenerClases() {
  const token = localStorage.getItem("token");

  const respuesta = await fetch(`${API_URL}/clases`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudieron obtener las clases"
    );
  }

  return datos;
}