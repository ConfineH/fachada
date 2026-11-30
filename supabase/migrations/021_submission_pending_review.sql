-- Aplicar ANTES de desplegar el código que aprueba fichas con reseña en cola.
-- La aplicación anterior ignora estas columnas. Sigue insertando y aprobando
-- sugerencias. No debe aprobar filas que ya tengan pending_review: marcaría
-- la solicitud como aprobada y no crearía la reseña. El JSON permanecería.
--
-- Orden:
-- 1. Aplicar este archivo.
-- 2. Desplegar la aplicación.
-- Si el despliegue falla, la aplicación anterior sigue operando. No borres
-- las columnas mientras haya filas con pending_review sin reseña creada.
-- Si se revierte la aplicación, suspende las aprobaciones de solicitudes
-- con pending_review hasta recuperar una versión compatible. La aplicación
-- anterior las aprobaría por el nombre y no crearía la reseña.
-- Si hay que volver atrás después de aprobar con el código nuevo, no hace
-- falta quitar las columnas: la aplicación anterior no las lee.
--
-- Recuperación: si una aprobación se interrumpe, la fila sigue en pendiente.
-- approval_claimed_at caduca a los dos minutos y se puede reintentar. Si la
-- reseña ya se creó, el reintento no crea otra. Si la ficha nueva se creó y
-- la reseña no, el código borra esa ficha y suelta la reserva.

alter table agency_submissions
  add column if not exists pending_review jsonb,
  add column if not exists approval_claimed_at timestamptz;

comment on column agency_submissions.pending_review is
  'Reseña mínima en espera. Solo el rol de servicio. Sin datos de la ficha duplicados.';

revoke all on table agency_submissions from public, anon, authenticated;
