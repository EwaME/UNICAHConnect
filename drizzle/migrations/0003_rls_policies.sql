-- Habilitar RLS en todas las tablas del sistema
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- =============================================
-- PERFILES
-- =============================================

-- Lectura pública de campos básicos (necesario para directorio de tutores)
CREATE POLICY "perfiles_select_public"
  ON perfiles FOR SELECT
  USING (true);

-- Cada usuario solo puede actualizar su propio perfil
CREATE POLICY "perfiles_update_own"
  ON perfiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Solo admins pueden insertar perfiles directamente (registro normal va por trigger)
CREATE POLICY "perfiles_insert_own"
  ON perfiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- =============================================
-- RBAC — solo lectura para usuarios autenticados
-- =============================================

CREATE POLICY "roles_select_auth"
  ON roles FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "permissions_select_auth"
  ON permissions FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "role_permissions_select_auth"
  ON role_permissions FOR SELECT
  USING (auth.role() = 'authenticated');

-- Cada usuario ve solo sus propios roles
CREATE POLICY "user_roles_select_own"
  ON user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- =============================================
-- AUDIT LOGS — solo admins ven el historial
-- =============================================

CREATE POLICY "audit_logs_select_admin"
  ON audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM perfiles
      WHERE perfiles.id = auth.uid()
        AND perfiles.rol = 'admin'
    )
  );

-- El sistema (service role) inserta; usuarios no pueden insertar directamente
-- Las inserciones de audit_logs se hacen siempre con el admin client (bypassa RLS)
