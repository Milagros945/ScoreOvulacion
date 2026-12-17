
const { createClient } = require('@supabase/supabase-js');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }

    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !anonKey || !serviceKey) {
      return res.status(500).json({ error: 'Configuración incompleta' });
    }

    const authClient = createClient(url, anonKey);
    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }

    if (
      authData.user.email?.toLowerCase() !==
      'luzrosablanca123@gmail.com'
    ) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    const adminClient = createClient(url, serviceKey);

    const { data: role, error: roleError } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', authData.user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError) {
      return res.status(500).json({ error: 'Error al verificar permisos' });
    }

    if (!role) {
      return res.status(403).json({ error: 'Permisos insuficientes' });
    }

    const { data: users, error } = await adminClient
      .from('profiles')
      .select('id, nombre, email, licencia_activa, fecha_compra, creado_en')
      .order('creado_en', { ascending: false })
      .limit(100);

    if (error) {
      return res.status(500).json({ error: 'No se pudieron consultar los usuarios' });
    }

    return res.status(200).json({
      success: true,
      total: users.length,
      users
    });

  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};
