
from sqlalchemy import Column, Integer, String, Text, Boolean
from app.database import Base


class Curso(Base):
    __tablename__ = "cursos"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(150), nullable=False)
    descripcion = Column(Text, nullable=True)
    modalidad = Column(String(20), nullable=False)
    capacidad = Column(Integer, nullable=False, default=30)
    activo = Column(Boolean, default=True, nullable=False)
