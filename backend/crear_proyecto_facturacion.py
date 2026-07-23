from sqlalchemy import text
from app.database import SessionLocal
from app.models.usuario import Usuario
from app.models.proyecto import Proyecto
from app.models.tarea import Tarea
from app.models.incidencia import Incidencia
from app.models.prediccion import PrediccionRL
from app.models.audit_log import AuditLog
from datetime import date

db = SessionLocal()

# Buscar usuarios por nombre
def buscar_usuario(nombre_parcial):
    u = db.query(Usuario).filter(
        Usuario.nombre_completo.ilike("%" + nombre_parcial + "%"),
        Usuario.activo == True
    ).first()
    if not u:
        print("ADVERTENCIA: No se encontro usuario con nombre: " + nombre_parcial)
        return None
    print("  Encontrado: ID=" + str(u.id) + " | " + u.nombre_completo + " | " + u.rol)
    return u

print("=== Buscando usuarios ===")
rolando  = buscar_usuario("Rolando")
joaquin  = buscar_usuario("Joaquin")
liam     = buscar_usuario("Liam")
genesis  = buscar_usuario("Genesis")

if not all([rolando, joaquin, liam, genesis]):
    print("ERROR: Faltan usuarios. Verifica que esten registrados.")
    db.close()
    exit(1)

# Crear el proyecto
print("")
print("=== Creando proyecto Facturacion en Linea ===")
proyecto = Proyecto(
    titulo="Facturacion en Linea",
    descripcion="Desarrollo del sistema de facturacion electronica en linea "
                "integrado con el SIN para cumplimiento normativo. "
                "Incluye emision de facturas, anulaciones y reportes fiscales.",
    fecha_inicio=date(2026, 7, 1),
    fecha_fin_plan=date(2026, 7, 31),
    estado="en_progreso",
    presupuesto=25000.0,
    jefe_id=rolando.id,
)
db.add(proyecto)
db.commit()
db.refresh(proyecto)
print("  Proyecto creado: ID=" + str(proyecto.id) + " | " + proyecto.titulo)

# Asignar desarrolladores al proyecto
for dev in [joaquin, liam, genesis]:
    db.execute(text(
        "INSERT INTO proyecto_desarrollador (proyecto_id, usuario_id) "
        "VALUES (:pid, :uid)"
    ), {"pid": proyecto.id, "uid": dev.id})
db.commit()
print("  Desarrolladores asignados: Joaquin, Liam, Genesis")

# Definir las 10 tareas
tareas_data = [
    # Tareas completadas sin retraso
    dict(
        titulo="Base de Datos",
        descripcion="Diseno e implementacion del modelo de base de datos "
                    "para el sistema de facturacion",
        asignado_a_id=joaquin.id,
        avance_pct=100,
        estado="completado",
        prioridad="alta",
        fecha_inicio=date(2026, 7, 2),
        fecha_limite=date(2026, 7, 4),
    ),
    dict(
        titulo="Diseno UI/UX",
        descripcion="Diseno de interfaces de usuario y experiencia de usuario "
                    "para el portal de facturacion",
        asignado_a_id=genesis.id,
        avance_pct=100,
        estado="completado",
        prioridad="alta",
        fecha_inicio=date(2026, 7, 3),
        fecha_limite=date(2026, 7, 6),
    ),
    # Tarea completada CON retraso (limite 09/07, entregada tarde)
    dict(
        titulo="Autenticacion y Roles",
        descripcion="Implementacion del sistema de autenticacion JWT y "
                    "control de acceso basado en roles para el portal",
        asignado_a_id=joaquin.id,
        avance_pct=100,
        estado="completado",
        prioridad="critica",
        fecha_inicio=date(2026, 7, 5),
        fecha_limite=date(2026, 7, 9),
    ),
    # 7 tareas en progreso
    dict(
        titulo="Modulo de Emision de Facturas",
        descripcion="Desarrollo del modulo principal para emitir facturas "
                    "electronicas con integracion al SIN",
        asignado_a_id=liam.id,
        avance_pct=65,
        estado="en_progreso",
        prioridad="critica",
        fecha_inicio=date(2026, 7, 7),
        fecha_limite=date(2026, 7, 15),
    ),
    dict(
        titulo="Integracion con API del SIN",
        descripcion="Conexion e integracion con los servicios web del "
                    "Servicio de Impuestos Nacionales de Bolivia",
        asignado_a_id=joaquin.id,
        avance_pct=50,
        estado="en_progreso",
        prioridad="critica",
        fecha_inicio=date(2026, 7, 8),
        fecha_limite=date(2026, 7, 18),
    ),
    dict(
        titulo="Generacion de XML Fiscal",
        descripcion="Implementacion del generador de archivos XML "
                    "segun formato requerido por el SIN",
        asignado_a_id=liam.id,
        avance_pct=40,
        estado="en_progreso",
        prioridad="alta",
        fecha_inicio=date(2026, 7, 10),
        fecha_limite=date(2026, 7, 20),
    ),
    dict(
        titulo="Modulo de Anulacion de Facturas",
        descripcion="Desarrollo del proceso de anulacion de facturas "
                    "con trazabilidad y auditoria completa",
        asignado_a_id=genesis.id,
        avance_pct=30,
        estado="en_progreso",
        prioridad="alta",
        fecha_inicio=date(2026, 7, 12),
        fecha_limite=date(2026, 7, 22),
    ),
    dict(
        titulo="Reportes Fiscales",
        descripcion="Generacion de reportes mensuales y anuales "
                    "para declaraciones tributarias",
        asignado_a_id=genesis.id,
        avance_pct=20,
        estado="en_progreso",
        prioridad="media",
        fecha_inicio=date(2026, 7, 14),
        fecha_limite=date(2026, 7, 24),
    ),
    dict(
        titulo="Pruebas de Homologacion SIN",
        descripcion="Pruebas de homologacion con el entorno de certificacion "
                    "del SIN para validar el sistema",
        asignado_a_id=joaquin.id,
        avance_pct=15,
        estado="en_progreso",
        prioridad="alta",
        fecha_inicio=date(2026, 7, 18),
        fecha_limite=date(2026, 7, 27),
    ),
    dict(
        titulo="Documentacion y Capacitacion",
        descripcion="Elaboracion de manual de usuario y capacitacion "
                    "al equipo de contabilidad de la empresa",
        asignado_a_id=liam.id,
        avance_pct=10,
        estado="en_progreso",
        prioridad="media",
        fecha_inicio=date(2026, 7, 22),
        fecha_limite=date(2026, 7, 31),
    ),
]

print("")
print("=== Creando 10 tareas ===")
for td in tareas_data:
    tarea = Tarea(proyecto_id=proyecto.id, **td)
    db.add(tarea)
    db.commit()
    estado_txt = (
        "COMPLETA sin retraso" if td["estado"] == "completado" and td["titulo"] != "Autenticacion y Roles"
        else "COMPLETA CON RETRASO" if td["titulo"] == "Autenticacion y Roles"
        else "EN PROGRESO " + str(td["avance_pct"]) + "%"
    )
    print("  [" + estado_txt + "] " + td["titulo"] + " → " + td["fecha_limite"].strftime("%d/%m"))

db.close()

print("")
print("=" * 55)
print("PROYECTO CREADO EXITOSAMENTE")
print("=" * 55)
print("Nombre    : Facturacion en Linea")
print("Periodo   : 01/07/2026 - 31/07/2026")
print("Jefe      : Rolando Torrez")
print("Devs      : Joaquin Perez, Liam Alvarez, Genesis Ali")
print("Tareas    : 10 total")
print("           2 completadas sin retraso")
print("           1 completada con retraso")
print("           7 en progreso")
print("=" * 55)