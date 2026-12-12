PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS servicios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,
  nombre        TEXT NOT NULL,
  duracion_min  INTEGER NOT NULL CHECK (duracion_min > 0),
  precio        INTEGER NOT NULL CHECK (precio >= 0),
  activo        INTEGER NOT NULL DEFAULT 1,
  orden         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS citas (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo            TEXT NOT NULL UNIQUE,
  servicio_id       INTEGER NOT NULL REFERENCES servicios(id),
  fecha             TEXT NOT NULL,
  hora              TEXT NOT NULL,
  duracion_min      INTEGER NOT NULL CHECK (duracion_min > 0),
  cliente_nombre    TEXT NOT NULL,
  cliente_telefono  TEXT NOT NULL,
  notas             TEXT,
  estado            TEXT NOT NULL DEFAULT 'pendiente'
                    CHECK (estado IN ('pendiente','confirmada','atendida','cancelada','no_asistio')),
  creada_en         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_citas_fecha ON citas (fecha);
CREATE INDEX IF NOT EXISTS idx_citas_fecha_hora ON citas (fecha, hora);

CREATE TABLE IF NOT EXISTS bloqueos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha       TEXT NOT NULL,
  hora_inicio TEXT NOT NULL,
  hora_fin    TEXT NOT NULL,
  motivo      TEXT
);

CREATE INDEX IF NOT EXISTS idx_bloqueos_fecha ON bloqueos (fecha);

CREATE TABLE IF NOT EXISTS ajustes (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
