PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS inspectores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    usuario TEXT UNIQUE NOT NULL,
    clave TEXT NOT NULL,
    fecha_registro TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analisis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    analisis_id TEXT UNIQUE NOT NULL,
    inspector_id INTEGER NOT NULL,
    archivo_imagen TEXT NOT NULL,
    fecha TEXT NOT NULL,
    defectos TEXT NOT NULL DEFAULT '[]',
    alerta INTEGER NOT NULL DEFAULT 0,
    veredicto TEXT,
    observaciones TEXT DEFAULT '',
    fecha_veredicto TEXT,
    FOREIGN KEY (inspector_id) REFERENCES inspectores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_analisis_fecha ON analisis(fecha);
CREATE INDEX IF NOT EXISTS idx_analisis_inspector ON analisis(inspector_id);
CREATE INDEX IF NOT EXISTS idx_analisis_veredicto ON analisis(veredicto);
CREATE INDEX IF NOT EXISTS idx_analisis_alerta ON analisis(alerta);
CREATE INDEX IF NOT EXISTS idx_analisis_analisis_id ON analisis(analisis_id);

INSERT OR IGNORE INTO inspectores (nombre, usuario, clave) VALUES
    ('Cristian Uriel Juarez Lopez', 'inspector1', 'cer1234'),
    ('Jorge Alberto Carranco Ramirez', 'inspector2', 'cer1234'),
    ('Halan Fernando Guerrero Rodriguez', 'inspector3', 'cer1234');
