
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

    const supabaseUrl = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return res.status(500).json({ error: 'Configuración incompleta' });
    }

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return res.status(401).json({ error: 'Sesión no válida' });
    }

    const user = authData.user;

   if (user.email?.toLowerCase() !== 'luzrosablanca123@gmail.com') {
  return res.status(403).json({
    error: 'Acceso denegado',
    authenticatedEmail: user.email || 'Correo no identificado'
  });
}

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: role, error: roleError } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError) {
  console.error('Error verificando rol:', roleError.code, roleError.message);

  return res.status(500).json({
    error: 'No se pudo verificar el rol',
    details: roleError.message,
    code: roleError.code
  });
}

    if (!role) {
      return res.status(403).json({ error: 'No tienes permisos de administrador' });
    }

    return res.status(200).json({
      authorized: true,
      email: user.email
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};
