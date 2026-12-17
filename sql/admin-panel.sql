
-- Tabla exclusiva para registrar compras simuladas de ScoreOvulación.
-- No activa ni desactiva licencias reales.

CREATE TABLE IF NOT EXISTS public.admin_test_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    test_email TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (
        event_type IN (
            'PURCHASE_APPROVED',
            'PURCHASE_REFUNDED',
            'PURCHASE_CANCELED',
            'PURCHASE_CHARGEBACK'
        )
    ),
    test_transaction_id TEXT NOT NULL UNIQUE,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para facilitar las consultas del panel.
CREATE INDEX IF NOT EXISTS idx_admin_test_events_created_at
ON public.admin_test_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_test_events_test_email
ON public.admin_test_events(test_email);

-- Protección: solo el servidor con service_role podrá acceder.
ALTER TABLE public.admin_test_events ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.admin_test_events IS
'Registro aislado de simulaciones administrativas. No representa compras reales ni modifica licencias.';
