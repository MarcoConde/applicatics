from app.database import SessionLocal
from app.models.usuario import Usuario
from app.models.proyecto import Proyecto
from app.models.tarea import Tarea
from app.models.incidencia import Incidencia
from app.models.prediccion import PrediccionRL
from app.models.audit_log import AuditLog

db = SessionLocal()
usuarios = db.query(Usuario).filter(Usuario.activo == True).all()
print("=== USUARIOS REGISTRADOS ===")
for u in usuarios:
    print("  ID=" + str(u.id) + " | " + u.nombre_completo + " | " + u.rol)
db.close()