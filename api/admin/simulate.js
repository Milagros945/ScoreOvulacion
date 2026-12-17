
const { createClient } = require('@supabase/supabase-js');
const { randomUUID } = require('crypto');

const ADMIN_EMAIL = 'luzrosablanca123@gmail.com';

const ALLOWED_EVENTS = [
  'PURCHASE_APPROVED',
  'PURCHASE_REFUNDED',
  'PURCHASE_CANCELED',
  'PURCHASE_CHARGEBACK'
];

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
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

    const user = authData.user;

    if (user.email?.toLowerCase() !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    const adminClient = createClient(url, serviceKey);

    const { data: role, error: roleError } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError) {
      return res.status(500).json({ error: 'Error al verificar permisos' });
    }

    if (!role) {
      return res.status(403).json({ error: 'Permisos insuficientes' });
    }

    const body = req.body || {};
    const email = typeof body.email === 'string'
      ? body.email.trim().toLowerCase()
      : '';
    const eventType = body.event_type;

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !ALLOWED_EVENTS.includes(eventType)
    ) {
      return res.status(400).json({
        error: 'Correo o tipo de evento no válido'
      });
    }

    const transactionId = `TEST-${randomUUID()}`;

    const { data, error } = await adminClient
      .from('admin_test_events')
      .insert({
        simulated_by: user.id,
        test_email: email,
        event_type: eventType,
        test_transaction_id: transactionId,
        details: {
          mode: 'SIMULATION',
          real_purchase: false,
          modifies_real_license: false
        }
      })
      .select('id, test_email, event_type, test_transaction_id, created_at')
      .single();

    if (error) {
      return res.status(500).json({
        error: 'No se pudo registrar la simulación'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Simulación registrada. No se modificaron licencias reales.',
      simulation: data
    });

  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};
