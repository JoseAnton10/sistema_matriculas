
import token

from datetime import datetime
from decimal import Decimal

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from fastapi import FastAPI, HTTPException
from fastapi import Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jwt import InvalidTokenError
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.models import Rol, Usuario, Curso, Categoria, Clase, Matricula
from app.schemas.usuario import UsuarioRegistro, UsuarioLogin
from app.security import (
    crear_hash_password,
    verificar_password,
    crear_access_token,
    decodificar_access_token
)

app = FastAPI(

    title="Sistema de Matrículas",
    description="API para gestionar cursos y matrículas",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

def get_usuario_actual(
    credenciales: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        datos = decodificar_access_token(
            credenciales.credentials
        )

        usuario_id = int(datos["sub"])

    except (InvalidTokenError, ValueError, KeyError):
        raise HTTPException(
            status_code=401,
            detail="Token inválido o expirado"
        )

    db = Session(bind=engine)

    try:
        usuario = db.query(Usuario).filter(
            Usuario.id == usuario_id
        ).first()

        if not usuario:
            raise HTTPException(
                status_code=401,
                detail="Usuario no encontrado"
            )

        if not usuario.activo:
            raise HTTPException(
                status_code=403,
                detail="La cuenta está desactivada"
            )

        # Obtener el rol mientras la sesión está abierta
        nombre_rol = usuario.rol.nombre

        return {
            "id": usuario.id,
            "nombres": usuario.nombres,
            "apellidos": usuario.apellidos,
            "correo": usuario.correo,
            "rol": nombre_rol
        }

    finally:
        db.close()


def verificar_rol(roles_permitidos: list[str]):
    def dependencia(
        usuario: dict = Depends(get_usuario_actual)
    ):
        if usuario["rol"] not in roles_permitidos:
            raise HTTPException(
                status_code=403,
                detail="No tienes permisos para realizar esta acción"
            )

        return usuario

    return dependencia

@app.on_event("startup")
def crear_tablas():
    Base.metadata.create_all(bind=engine)

    from sqlalchemy.orm import Session

    db = Session(bind=engine)

    roles_iniciales = [
        "estudiante",
        "docente",
        "administrador"
    ]

    for nombre_rol in roles_iniciales:
        rol_existente = db.query(Rol).filter(
            Rol.nombre == nombre_rol
        ).first()

        if not rol_existente:
            db.add(Rol(nombre=nombre_rol))

    db.commit()
    db.close()


@app.get("/")
def inicio():
    return {
        "mensaje": "Sistema de Matrículas",
        "estado": "Backend funcionando"
    }




@app.get("/health")
def verificar_estado():
    return {"estado": "activo"}


@app.get("/health/database")
def verificar_base_datos():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "estado": "conectado",
            "base_datos": "Supabase PostgreSQL"
        }

    except SQLAlchemyError as error:
        print(f"Error de conexión: {error}")

        raise HTTPException(
            status_code=503,
            detail="No se pudo conectar con la base de datos"
        )


@app.post("/usuarios/registro")
def registrar_usuario(usuario: UsuarioRegistro):
    db = Session(bind=engine)

    try:
        usuario_existente = db.query(Usuario).filter(
            Usuario.correo == usuario.correo
        ).first()

        if usuario_existente:
            raise HTTPException(
                status_code=400,
                detail="El correo ya está registrado"
            )

        rol = db.query(Rol).filter(
            Rol.id == usuario.rol_id
        ).first()

        if not rol:
            raise HTTPException(
                status_code=400,
                detail="El rol no existe"
            )

        # Guardar el nombre del rol antes de crear el usuario
        nombre_rol = rol.nombre

        nuevo_usuario = Usuario(
            nombres=usuario.nombres,
            apellidos=usuario.apellidos,
            correo=usuario.correo,
            password_hash=crear_hash_password(usuario.password),
            rol_id=usuario.rol_id
        )

        db.add(nuevo_usuario)
        db.commit()
        db.refresh(nuevo_usuario)

        return {
            "mensaje": "Usuario registrado correctamente",
            "usuario_id": nuevo_usuario.id,
            "correo": nuevo_usuario.correo,
            "rol": nombre_rol
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()



@app.post("/usuarios/login")
def iniciar_sesion(datos: UsuarioLogin):
    db = Session(bind=engine)

    try:
        # Buscar al usuario por su correo
        usuario = db.query(Usuario).filter(
            Usuario.correo == datos.correo
        ).first()

        # Verificar correo y contraseña
        if not usuario or not verificar_password(
            datos.password, usuario.password_hash
        ):
            raise HTTPException(
                status_code=401,
                detail="Correo o contraseña incorrectos"
            )

        # Verificar si la cuenta está activa
        if not usuario.activo:
            raise HTTPException(
                status_code=403,
                detail="La cuenta está desactivada"
            )

        # Obtener el rol antes de cerrar la conexión
        nombre_rol = usuario.rol.nombre

        token = crear_access_token({
            "sub": str(usuario.id)
        })
        return {
            "mensaje": "Inicio de sesión exitoso",
            "access_token": token,
            "token_type": "bearer",
            "usuario_id": usuario.id,
            "nombres": usuario.nombres,
            "apellidos": usuario.apellidos,
            "correo": usuario.correo,
            "rol": usuario.rol.nombre
        }

    finally:
        db.close()



@app.get("/usuarios/me")
def obtener_usuario_actual(
    credenciales: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        datos = decodificar_access_token(
            credenciales.credentials
        )
        usuario_id = int(datos["sub"])
    except (InvalidTokenError, ValueError, KeyError):
        raise HTTPException(
            status_code=401,
            detail="Token inválido o expirado"
        )

    db = Session(bind=engine)

    try:
        usuario = db.query(Usuario).filter(
            Usuario.id == usuario_id
        ).first()

        if not usuario or not usuario.activo:
            raise HTTPException(
                status_code=401,
                detail="Usuario no válido o cuenta desactivada"
            )

        return {
            "usuario_id": usuario.id,
            "nombres": usuario.nombres,
            "apellidos": usuario.apellidos,
            "correo": usuario.correo,
            "rol": usuario.rol.nombre
        }
    finally:
        db.close()

@app.get("/cursos")
def listar_cursos(
    usuario: dict = Depends(get_usuario_actual)
):
    db = Session(bind=engine)

    try:
        cursos = db.query(Curso).filter(
            Curso.activo == True
        ).all()

        return [
            {
                "id": curso.id,
                "nombre": curso.nombre,
                "descripcion": curso.descripcion,
                "modalidad": curso.modalidad,
                "capacidad": curso.capacidad,
                "activo": curso.activo
            }
            for curso in cursos
        ]

    finally:
        db.close()


@app.post("/cursos")
def crear_curso(
    nombre: str,
    descripcion: str = "",
    modalidad: str = "virtual",
    capacidad: int = 30,
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    if capacidad <= 0:
        raise HTTPException(
            status_code=400,
            detail="La capacidad debe ser mayor que cero"
        )

    if modalidad not in ["virtual", "presencial", "mixta"]:
        raise HTTPException(
            status_code=400,
            detail="Modalidad no válida"
        )

    db = Session(bind=engine)

    try:
        nuevo_curso = Curso(
            nombre=nombre,
            descripcion=descripcion,
            modalidad=modalidad,
            capacidad=capacidad,
            activo=True
        )

        db.add(nuevo_curso)
        db.commit()
        db.refresh(nuevo_curso)

        return {
            "mensaje": "Curso creado correctamente",
            "id": nuevo_curso.id,
            "nombre": nuevo_curso.nombre,
            "modalidad": nuevo_curso.modalidad
        }

    finally:
        db.close()


@app.put("/cursos/{id_curso}")
def editar_curso(
    id_curso: int,
    nombre: str,
    descripcion: str = "",
    modalidad: str = "virtual",
    capacidad: int = 30,
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    if capacidad <= 0:
        raise HTTPException(
            status_code=400,
            detail="La capacidad debe ser mayor que cero"
        )

    if modalidad not in ["virtual", "presencial", "mixta"]:
        raise HTTPException(
            status_code=400,
            detail="Modalidad no válida"
        )

    db = Session(bind=engine)

    try:
        curso = db.query(Curso).filter(
            Curso.id == id_curso
        ).first()

        if not curso:
            raise HTTPException(
                status_code=404,
                detail="Curso no encontrado"
            )

        curso.nombre = nombre
        curso.descripcion = descripcion
        curso.modalidad = modalidad
        curso.capacidad = capacidad

        db.commit()
        db.refresh(curso)

        return {
            "mensaje": "Curso actualizado correctamente",
            "id": curso.id,
            "nombre": curso.nombre,
            "descripcion": curso.descripcion,
            "modalidad": curso.modalidad,
            "capacidad": curso.capacidad
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@app.patch("/cursos/{id_curso}/estado")
def cambiar_estado_curso(
    id_curso: int,
    activo: bool,
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    db = Session(bind=engine)

    try:
        curso = db.query(Curso).filter(
            Curso.id == id_curso
        ).first()

        if not curso:
            raise HTTPException(
                status_code=404,
                detail="Curso no encontrado"
            )

        curso.activo = activo

        db.commit()
        db.refresh(curso)

        return {
            "mensaje": (
                "Curso activado correctamente"
                if activo
                else "Curso desactivado correctamente"
            ),
            "id": curso.id,
            "nombre": curso.nombre,
            "activo": curso.activo
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@app.get("/categorias")
def listar_categorias(
    usuario: dict = Depends(get_usuario_actual)
):
    db = Session(bind=engine)

    try:
        categorias = db.query(Categoria).filter(
            Categoria.activo == True
        ).order_by(Categoria.id).all()

        return [
            {
                "id": categoria.id,
                "nombre": categoria.nombre,
                "descripcion": categoria.descripcion
            }
            for categoria in categorias
        ]

    finally:
        db.close()


@app.post("/categorias")
def crear_categoria(
    nombre: str,
    descripcion: str = "",
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    nombre = nombre.strip()

    if not nombre:
        raise HTTPException(
            status_code=400,
            detail="El nombre es obligatorio"
        )

    db = Session(bind=engine)

    try:
        existente = db.query(Categoria).filter(
            Categoria.nombre == nombre
        ).first()

        if existente:
            raise HTTPException(
                status_code=400,
                detail="La categoría ya existe"
            )

        nueva_categoria = Categoria(
            nombre=nombre,
            descripcion=descripcion
        )

        db.add(nueva_categoria)
        db.commit()
        db.refresh(nueva_categoria)

        return {
            "mensaje": "Categoría creada correctamente",
            "id": nueva_categoria.id,
            "nombre": nueva_categoria.nombre,
            "descripcion": nueva_categoria.descripcion
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@app.put("/categorias/{id_categoria}")
def editar_categoria(
    id_categoria: int,
    nombre: str,
    descripcion: str = "",
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    nombre = nombre.strip()

    if not nombre:
        raise HTTPException(
            status_code=400,
            detail="El nombre es obligatorio"
        )

    db = Session(bind=engine)

    try:
        categoria = db.query(Categoria).filter(
            Categoria.id == id_categoria
        ).first()

        if not categoria:
            raise HTTPException(
                status_code=404,
                detail="Categoría no encontrada"
            )

        duplicada = db.query(Categoria).filter(
            Categoria.nombre == nombre,
            Categoria.id != id_categoria
        ).first()

        if duplicada:
            raise HTTPException(
                status_code=400,
                detail="Ya existe otra categoría con ese nombre"
            )

        categoria.nombre = nombre
        categoria.descripcion = descripcion

        db.commit()
        db.refresh(categoria)

        return {
            "mensaje": "Categoría actualizada correctamente",
            "id": categoria.id,
            "nombre": categoria.nombre,
            "descripcion": categoria.descripcion
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()



@app.patch("/categorias/{id_categoria}/estado")
def cambiar_estado_categoria(
    id_categoria: int,
    activo: bool,
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    db = Session(bind=engine)

    try:
        categoria = db.query(Categoria).filter(
            Categoria.id == id_categoria
        ).first()

        if not categoria:
            raise HTTPException(
                status_code=404,
                detail="Categoría no encontrada"
            )

        categoria.activo = activo

        db.commit()
        db.refresh(categoria)

        return {
            "mensaje": (
                "Categoría activada correctamente"
                if activo
                else "Categoría desactivada correctamente"
            ),
            "id": categoria.id,
            "nombre": categoria.nombre,
            "activo": categoria.activo
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

@app.get("/usuarios")
def listar_usuarios(
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    db = Session(bind=engine)

    try:
        usuarios = db.query(Usuario).order_by(
            Usuario.id
        ).all()

        return [
            {
                "id": user.id,
                "nombres": user.nombres,
                "apellidos": user.apellidos,
                "correo": user.correo,
                "rol": user.rol.nombre,
                "activo": user.activo
            }
            for user in usuarios
        ]

    finally:
        db.close()


@app.patch("/usuarios/{id_usuario}/estado")
def cambiar_estado_usuario(
    id_usuario: int,
    activo: bool,
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    db = Session(bind=engine)

    try:
        usuario_obj = db.query(Usuario).filter(
            Usuario.id == id_usuario
        ).first()

        if not usuario_obj:
            raise HTTPException(
                status_code=404,
                detail="Usuario no encontrado"
            )

        usuario_obj.activo = activo

        db.commit()
        db.refresh(usuario_obj)

        return {
            "mensaje": (
                "Usuario activado correctamente"
                if activo
                else "Usuario desactivado correctamente"
            ),
            "id": usuario_obj.id,
            "correo": usuario_obj.correo,
            "activo": usuario_obj.activo
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@app.patch("/usuarios/{id_usuario}/rol")
def cambiar_rol_usuario(
    id_usuario: int,
    rol_id: int,
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    db = Session(bind=engine)

    try:
        usuario_obj = db.query(Usuario).filter(
            Usuario.id == id_usuario
        ).first()

        if not usuario_obj:
            raise HTTPException(
                status_code=404,
                detail="Usuario no encontrado"
            )

        rol = db.query(Rol).filter(
            Rol.id == rol_id
        ).first()

        if not rol:
            raise HTTPException(
                status_code=404,
                detail="Rol no encontrado"
            )

        usuario_obj.rol_id = rol.id

        db.commit()
        db.refresh(usuario_obj)

        return {
            "mensaje": "Rol actualizado correctamente",
            "id": usuario_obj.id,
            "correo": usuario_obj.correo,
            "rol_id": rol.id,
            "rol": rol.nombre
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

@app.get("/clases")
def listar_clases(
    usuario: dict = Depends(get_usuario_actual)
):
    db = Session(bind=engine)

    try:
        clases = db.query(Clase).filter(
            Clase.activo == True
        ).order_by(Clase.id).all()

        return [
            {
                "id": clase.id,
                "curso_id": clase.curso_id,
                "docente_id": clase.docente_id,
                "modalidad": clase.modalidad,
                "fecha_inicio": clase.fecha_inicio,
                "fecha_fin": clase.fecha_fin,
                "cupo_maximo": clase.cupo_maximo,
                "precio": float(clase.precio),
                "enlace_virtual": clase.enlace_virtual,
                "activo": clase.activo
            }
            for clase in clases
        ]

    finally:
        db.close()



@app.post("/clases")
def crear_clase(
    curso_id: int,
    docente_id: int,
    modalidad: str,
    fecha_inicio: datetime,
    fecha_fin: datetime,
    cupo_maximo: int,
    precio: Decimal = Decimal("0"),
    enlace_virtual: str = "",
    usuario: dict = Depends(
        verificar_rol(["administrador"])
    )
):
    if modalidad not in ["virtual", "presencial", "mixta"]:
        raise HTTPException(
            status_code=400,
            detail="Modalidad no válida"
        )

    if fecha_fin <= fecha_inicio:
        raise HTTPException(
            status_code=400,
            detail="La fecha de fin debe ser posterior al inicio"
        )

    if cupo_maximo <= 0:
        raise HTTPException(
            status_code=400,
            detail="El cupo debe ser mayor que cero"
        )

    if precio < 0:
        raise HTTPException(
            status_code=400,
            detail="El precio no puede ser negativo"
        )

    if modalidad == "virtual" and not enlace_virtual:
        raise HTTPException(
            status_code=400,
            detail="Las clases virtuales necesitan un enlace"
        )

    db = Session(bind=engine)

    try:
        curso = db.query(Curso).filter(
            Curso.id == curso_id,
            Curso.activo == True
        ).first()

        if not curso:
            raise HTTPException(
                status_code=404,
                detail="Curso no encontrado o inactivo"
            )

        docente = db.query(Usuario).join(Rol).filter(
            Usuario.id == docente_id,
            Usuario.activo == True,
            Rol.nombre == "docente"
        ).first()

        if not docente:
            raise HTTPException(
                status_code=400,
                detail="El usuario indicado no es un docente activo"
            )

        nueva_clase = Clase(
            curso_id=curso_id,
            docente_id=docente_id,
            modalidad=modalidad,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            cupo_maximo=cupo_maximo,
            precio=precio,
            enlace_virtual=enlace_virtual or None,
            activo=True
        )

        db.add(nueva_clase)
        db.commit()
        db.refresh(nueva_clase)

        return {
            "mensaje": "Clase creada correctamente",
            "id": nueva_clase.id,
            "curso_id": nueva_clase.curso_id,
            "docente_id": nueva_clase.docente_id,
            "modalidad": nueva_clase.modalidad,
            "cupo_maximo": nueva_clase.cupo_maximo,
            "precio": float(nueva_clase.precio)
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()



@app.put("/clases/{id_clase}")
def actualizar_clase(
    id_clase: int,
    curso_id: int,
    docente_id: int,
    modalidad: str,
    fecha_inicio: datetime,
    fecha_fin: datetime,
    cupo_maximo: int,
    precio: Decimal = Decimal("0"),
    enlace_virtual: str = "",
    usuario: dict = Depends(verificar_rol(["administrador"]))
):
    if modalidad not in ["virtual", "presencial", "mixta"]:
        raise HTTPException(status_code=400, detail="Modalidad no válida")

    if fecha_fin <= fecha_inicio:
        raise HTTPException(
            status_code=400,
            detail="La fecha de fin debe ser posterior al inicio"
        )

    if cupo_maximo <= 0:
        raise HTTPException(status_code=400, detail="El cupo debe ser mayor que cero")

    if precio < 0:
        raise HTTPException(status_code=400, detail="El precio no puede ser negativo")

    if modalidad == "virtual" and not enlace_virtual:
        raise HTTPException(
            status_code=400,
            detail="Las clases virtuales necesitan un enlace"
        )

    db = Session(bind=engine)

    try:
        clase = db.query(Clase).filter(Clase.id == id_clase).first()

        if not clase:
            raise HTTPException(status_code=404, detail="Clase no encontrada")

        curso = db.query(Curso).filter(
            Curso.id == curso_id,
            Curso.activo == True
        ).first()

        if not curso:
            raise HTTPException(
                status_code=404,
                detail="Curso no encontrado o inactivo"
            )

        docente = db.query(Usuario).join(Rol).filter(
            Usuario.id == docente_id,
            Usuario.activo == True,
            Rol.nombre == "docente"
        ).first()

        if not docente:
            raise HTTPException(
                status_code=400,
                detail="El usuario indicado no es un docente activo"
            )

        clase.curso_id = curso_id
        clase.docente_id = docente_id
        clase.modalidad = modalidad
        clase.fecha_inicio = fecha_inicio
        clase.fecha_fin = fecha_fin
        clase.cupo_maximo = cupo_maximo
        clase.precio = precio
        clase.enlace_virtual = enlace_virtual or None

        db.commit()
        db.refresh(clase)

        return {
            "mensaje": "Clase actualizada correctamente",
            "id": clase.id,
            "curso_id": clase.curso_id,
            "docente_id": clase.docente_id,
            "modalidad": clase.modalidad,
            "fecha_inicio": clase.fecha_inicio,
            "fecha_fin": clase.fecha_fin,
            "cupo_maximo": clase.cupo_maximo,
            "precio": float(clase.precio),
            "enlace_virtual": clase.enlace_virtual,
            "activo": clase.activo
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.patch("/clases/{id_clase}/estado")
def cambiar_estado_clase(
    id_clase: int,
    activo: bool,
    usuario: dict = Depends(verificar_rol(["administrador"]))
):
    db = Session(bind=engine)

    try:
        clase = db.query(Clase).filter(
            Clase.id == id_clase
        ).first()

        if not clase:
            raise HTTPException(
                status_code=404,
                detail="Clase no encontrada"
            )

        clase.activo = activo
        db.commit()

        return {
            "mensaje": "Estado de la clase actualizado correctamente",
            "id": clase.id,
            "activo": clase.activo
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.post("/matriculas")
def crear_matricula(
    clase_id: int,
    usuario: dict = Depends(verificar_rol(["estudiante"]))
):
    db = Session(bind=engine)

    try:
        # Verificar que la clase exista y esté activa
        clase = db.query(Clase).filter(
            Clase.id == clase_id,
            Clase.activo == True
        ).with_for_update().first()

        if not clase:
            raise HTTPException(
                status_code=404,
                detail="Clase no encontrada o inactiva"
            )

        # Verificar si ya existe una matrícula activa
        matricula_existente = db.query(Matricula).filter(
            Matricula.estudiante_id == usuario["id"],
            Matricula.clase_id == clase_id,
            Matricula.estado == "activa"
        ).first()

        if matricula_existente:
            raise HTTPException(
                status_code=400,
                detail="Ya tienes una matrícula activa en esta clase"
            )

        # Contar las matrículas activas de la clase
        matriculas_activas = db.query(Matricula).filter(
            Matricula.clase_id == clase_id,
            Matricula.estado == "activa"
        ).count()

        if matriculas_activas >= clase.cupo_maximo:
            raise HTTPException(
                status_code=400,
                detail="No hay cupos disponibles en esta clase"
            )

        # Registrar la matrícula
        nueva_matricula = Matricula(
            estudiante_id=usuario["id"],
            clase_id=clase_id,
            estado="activa"
        )

        db.add(nueva_matricula)
        db.commit()
        db.refresh(nueva_matricula)

        return {
            "mensaje": "Matrícula registrada correctamente",
            "id": nueva_matricula.id,
            "estudiante_id": nueva_matricula.estudiante_id,
            "clase_id": nueva_matricula.clase_id,
            "fecha_matricula": nueva_matricula.fecha_matricula,
            "estado": nueva_matricula.estado
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.get("/matriculas/mis-matriculas")
def listar_mis_matriculas(
    usuario: dict = Depends(verificar_rol(["estudiante"]))
):
    db = Session(bind=engine)

    try:
        matriculas = db.query(Matricula, Clase, Curso).join(
            Clase, Matricula.clase_id == Clase.id
        ).join(
            Curso, Clase.curso_id == Curso.id
        ).filter(
            Matricula.estudiante_id == usuario["id"]
        ).order_by(
            Matricula.fecha_matricula.desc()
        ).all()

        return [
            {
                "matricula_id": matricula.id,
                "curso": curso.nombre,
                "modalidad": clase.modalidad,
                "fecha_inicio": clase.fecha_inicio,
                "fecha_fin": clase.fecha_fin,
                "precio": float(clase.precio),
                "fecha_matricula": matricula.fecha_matricula,
                "estado_matricula": matricula.estado
            }
            for matricula, clase, curso in matriculas
        ]

    finally:
        db.close()


@app.patch("/matriculas/{id_matricula}/cancelar")
def cancelar_matricula(
    id_matricula: int,
    usuario: dict = Depends(verificar_rol(["estudiante"]))
):
    db = Session(bind=engine)

    try:
        matricula = db.query(Matricula).filter(
            Matricula.id == id_matricula,
            Matricula.estudiante_id == usuario["id"]
        ).first()

        if not matricula:
            raise HTTPException(
                status_code=404,
                detail="Matrícula no encontrada"
            )

        if matricula.estado != "activa":
            raise HTTPException(
                status_code=400,
                detail="La matrícula no está activa"
            )

        matricula.estado = "cancelada"
        db.commit()

        return {
            "mensaje": "Matrícula cancelada correctamente",
            "matricula_id": matricula.id,
            "estado": matricula.estado
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.patch("/matriculas/{id_matricula}/cancelar")
def cancelar_matricula(
    id_matricula: int,
    usuario: dict = Depends(verificar_rol(["estudiante"]))
):
    db = Session(bind=engine)

    try:
        matricula = db.query(Matricula).filter(
            Matricula.id == id_matricula,
            Matricula.estudiante_id == usuario["id"]
        ).first()

        if not matricula:
            raise HTTPException(
                status_code=404,
                detail="Matrícula no encontrada"
            )

        if matricula.estado != "activa":
            raise HTTPException(
                status_code=400,
                detail="La matrícula no está activa"
            )

        matricula.estado = "cancelada"
        db.commit()

        return {
            "mensaje": "Matrícula cancelada correctamente",
            "matricula_id": matricula.id,
            "estado": matricula.estado
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.get("/docente/mis-clases")
def listar_mis_clases(
    usuario: dict = Depends(verificar_rol(["docente"]))
):
    db = Session(bind=engine)

    try:
        clases = db.query(Clase, Curso).join(
            Curso, Clase.curso_id == Curso.id
        ).filter(
            Clase.docente_id == usuario["id"]
        ).order_by(Clase.fecha_inicio).all()

        resultado = []

        for clase, curso in clases:
            ocupados = db.query(Matricula).filter(
                Matricula.clase_id == clase.id,
                Matricula.estado == "activa"
            ).count()

            resultado.append({
                "clase_id": clase.id,
                "curso": curso.nombre,
                "modalidad": clase.modalidad,
                "fecha_inicio": clase.fecha_inicio,
                "fecha_fin": clase.fecha_fin,
                "cupo_maximo": clase.cupo_maximo,
                "cupos_ocupados": ocupados,
                "cupos_disponibles": max(
                    0, clase.cupo_maximo - ocupados
                ),
                "activo": clase.activo
            })

        return resultado

    finally:
        db.close()



@app.get("/docente/clases/{id_clase}/estudiantes")
def listar_estudiantes_clase(
    id_clase: int,
    usuario: dict = Depends(verificar_rol(["docente"]))
):
    db = Session(bind=engine)

    try:
        clase = db.query(Clase).filter(
            Clase.id == id_clase,
            Clase.docente_id == usuario["id"]
        ).first()

        if not clase:
            raise HTTPException(
                status_code=404,
                detail="Clase no encontrada o no asignada a este docente"
            )

        estudiantes = db.query(Matricula, Usuario).join(
            Usuario, Matricula.estudiante_id == Usuario.id
        ).filter(
            Matricula.clase_id == id_clase,
            Matricula.estado == "activa"
        ).order_by(Usuario.apellidos).all()

        return [
            {
                "matricula_id": matricula.id,
                "estudiante_id": estudiante.id,
                "nombres": estudiante.nombres,
                "apellidos": estudiante.apellidos,
                "correo": estudiante.correo,
                "fecha_matricula": matricula.fecha_matricula,
                "estado": matricula.estado
            }
            for matricula, estudiante in estudiantes
        ]

    finally:
        db.close()


@app.get("/admin/matriculas")
def listar_todas_matriculas(
    usuario: dict = Depends(verificar_rol(["administrador"]))
):
    db = Session(bind=engine)

    try:
        registros = db.query(
            Matricula, Usuario, Clase, Curso
        ).join(
            Usuario, Matricula.estudiante_id == Usuario.id
        ).join(
            Clase, Matricula.clase_id == Clase.id
        ).join(
            Curso, Clase.curso_id == Curso.id
        ).order_by(
            Matricula.fecha_matricula.desc()
        ).all()

        return [
            {
                "matricula_id": matricula.id,
                "estudiante": (
                    estudiante.nombres + " " + estudiante.apellidos
                ),
                "correo": estudiante.correo,
                "curso": curso.nombre,
                "docente_id": clase.docente_id,
                "modalidad": clase.modalidad,
                "fecha_matricula": matricula.fecha_matricula,
                "estado": matricula.estado,
                "precio": float(clase.precio)
            }
            for matricula, estudiante, clase, curso in registros
        ]

    finally:
        db.close()


@app.patch("/admin/matriculas/{id_matricula}/estado")
def cambiar_estado_matricula(
    id_matricula: int,
    estado: str,
    usuario: dict = Depends(verificar_rol(["administrador"]))
):
    if estado not in ["activa", "cancelada", "completada"]:
        raise HTTPException(
            status_code=400,
            detail="Estado no válido"
        )

    db = Session(bind=engine)

    try:
        matricula = db.query(Matricula).filter(
            Matricula.id == id_matricula
        ).first()

        if not matricula:
            raise HTTPException(
                status_code=404,
                detail="Matrícula no encontrada"
            )

        if estado == "activa" and matricula.estado != "activa":
            clase = db.query(Clase).filter(
                Clase.id == matricula.clase_id,
                Clase.activo == True
            ).first()

            if not clase:
                raise HTTPException(
                    status_code=400,
                    detail="No se puede activar: la clase no existe o está inactiva"
                )

            otra_activa = db.query(Matricula).filter(
                Matricula.estudiante_id == matricula.estudiante_id,
                Matricula.clase_id == matricula.clase_id,
                Matricula.estado == "activa",
                Matricula.id != matricula.id
            ).first()

            if otra_activa:
                raise HTTPException(
                    status_code=400,
                    detail="El estudiante ya tiene una matrícula activa en esta clase"
                )

            ocupadas = db.query(Matricula).filter(
                Matricula.clase_id == clase.id,
                Matricula.estado == "activa"
            ).count()

            if ocupadas >= clase.cupo_maximo:
                raise HTTPException(
                    status_code=400,
                    detail="No hay cupos disponibles"
                )

        matricula.estado = estado
        db.commit()

        return {
            "mensaje": "Estado actualizado correctamente",
            "matricula_id": matricula.id,
            "estado": matricula.estado
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


@app.get("/admin/estadisticas")
def obtener_estadisticas(
    usuario: dict = Depends(verificar_rol(["administrador"]))
):
    db = Session(bind=engine)

    try:
        total_usuarios = db.query(Usuario).count()

        usuarios_activos = db.query(Usuario).filter(
            Usuario.activo == True
        ).count()

        total_cursos = db.query(Curso).count()

        cursos_activos = db.query(Curso).filter(
            Curso.activo == True
        ).count()

        total_clases = db.query(Clase).count()

        clases_activas = db.query(Clase).filter(
            Clase.activo == True
        ).count()

        total_matriculas = db.query(Matricula).count()

        matriculas_activas = db.query(Matricula).filter(
            Matricula.estado == "activa"
        ).count()

        matriculas_canceladas = db.query(Matricula).filter(
            Matricula.estado == "cancelada"
        ).count()

        matriculas_completadas = db.query(Matricula).filter(
            Matricula.estado == "completada"
        ).count()

        return {
            "usuarios": {
                "total": total_usuarios,
                "activos": usuarios_activos
            },
            "cursos": {
                "total": total_cursos,
                "activos": cursos_activos
            },
            "clases": {
                "total": total_clases,
                "activas": clases_activas
            },
            "matriculas": {
                "total": total_matriculas,
                "activas": matriculas_activas,
                "canceladas": matriculas_canceladas,
                "completadas": matriculas_completadas
            }
        }

    finally:
        db.close()
