"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type {
  ClaimWithAgency,
  LocationWithAgency,
  ReviewWithAgency,
  SubmissionWithMeta,
  TipWithAgency,
} from "@/lib/services/admin-service";
import { AGENCY_TIP_KIND_LABELS } from "@/lib/domain/agency-tips";
import { noticeReasonLabel } from "@/lib/domain/content-notice-reasons";
import { reviewPublicCopy } from "@/lib/domain/review-copy";
import { moderationSla } from "@/lib/domain/review-visibility";
import type { ContentNotice, PublicationMode } from "@/lib/domain/types";

export function AdminDashboard({
  initialClaims,
  initialReviews,
  initialSubmissions,
  initialLocations,
  initialTips,
  initialContentNotices,
  initialPolicy,
  initialPolicyChanges,
  initialPromoVisits,
  initialProvisionalAgencies,
}: {
  initialClaims: ClaimWithAgency[];
  initialReviews: ReviewWithAgency[];
  initialSubmissions: SubmissionWithMeta[];
  initialLocations: LocationWithAgency[];
  initialTips: Array<TipWithAgency & { evidenceUrl?: string }>;
  initialContentNotices: ContentNotice[];
  initialPolicy: {
    mode: PublicationMode;
    updatedAt: string;
    updatedBy: string;
  };
  initialPolicyChanges: Array<{
    id: string;
    mode: PublicationMode;
    previousMode: PublicationMode;
    changedBy: string;
    changedAt: string;
  }>;
  initialPromoVisits: Array<{
    source: string;
    campaign: string;
    visits: number;
  }>;
  initialProvisionalAgencies: Array<{
    id: string;
    slug: string;
    name: string;
    city: string;
    address: string;
    reviewCount: number;
  }>;
}) {
  const router = useRouter();
  const [claims, setClaims] = useState(initialClaims);
  const [reviews, setReviews] = useState(initialReviews);
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [locations, setLocations] = useState(initialLocations);
  const [tips, setTips] = useState(initialTips);
  const [contentNotices, setContentNotices] = useState(initialContentNotices);
  const [noticeRules, setNoticeRules] = useState<Record<string, string>>({});
  const [noticeReasons, setNoticeReasons] = useState<Record<string, string>>({});
  const [reviewReasons, setReviewReasons] = useState<Record<string, string>>({});
  const [reviewActionError, setReviewActionError] = useState<
    Record<string, string>
  >({});
  const [reviewAccredited, setReviewAccredited] = useState<
    Record<string, boolean>
  >({});
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [publicationMode, setPublicationMode] = useState(initialPolicy.mode);
  const [provisionalAgencies, setProvisionalAgencies] = useState(
    initialProvisionalAgencies,
  );
  const [mergeTargets, setMergeTargets] = useState<Record<string, string>>({});

  async function savePublicationMode() {
    setMessage("");
    setMessageIsError(false);
    let res: Response;
    try {
      res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set-publication-mode",
          mode: publicationMode,
        }),
      });
    } catch {
      setMessage("No se pudo conectar con el servidor.");
      setMessageIsError(true);
      return;
    }
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setMessage(data.error ?? "No se pudo cambiar el modo");
      setMessageIsError(true);
      return;
    }
    setMessage("Modo de publicación actualizado.");
    router.refresh();
  }

  async function runAction(
    action: string,
    id: string,
    extra: Record<string, unknown> = {},
  ) {
    setMessage("");
    setMessageIsError(false);
    let res: Response;
    try {
      res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, ...extra }),
      });
    } catch {
      const error = "No se pudo conectar con el servidor.";
      setMessage(error);
      setMessageIsError(true);
      return error;
    }

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      const error = data.error ?? "No se pudo completar la acción";
      setMessage(error);
      setMessageIsError(true);
      return error;
    }

    setClaims((current) => current.filter((c) => c.id !== id));
    if (action.startsWith("approve-agency") || action.startsWith("reject-agency")) {
      setSubmissions((current) => current.filter((s) => s.id !== id));
    }
    if (action.endsWith("-location")) {
      setLocations((current) => current.filter((item) => item.id !== id));
    }
    if (action.endsWith("-tip")) {
      setTips((current) => current.filter((item) => item.id !== id));
    }
    if (action.startsWith("moderate") || action.startsWith("flag")) {
      setReviews((current) => current.filter((r) => r.id !== id));
    }
    if (action === "decide-content-notice") {
      setContentNotices((current) => current.filter((notice) => notice.id !== id));
    }
    setMessage("Acción completada");
    setMessageIsError(false);
    router.refresh();
    return null;
  }

  function decideReview(
    reviewId: string,
    action: "moderate-review" | "flag-review",
  ) {
    const reason = (reviewReasons[reviewId] ?? "").trim();
    if (reason.length < 10) {
      setReviewActionError((current) => ({
        ...current,
        [reviewId]:
          "Escribe el motivo, al menos 10 caracteres. Sin eso no se aprueba ni se marca.",
      }));
      return;
    }
    setReviewActionError((current) => ({ ...current, [reviewId]: "" }));
    void runAction(action, reviewId, {
      reason,
      accreditExperience:
        action === "moderate-review"
          ? Boolean(reviewAccredited[reviewId])
          : undefined,
    }).then((error) => {
      if (error) {
        setReviewActionError((current) => ({ ...current, [reviewId]: error }));
      }
    });
  }

  return (
    <div className="space-y-10">
      {message && (
        <p
          className={
            messageIsError
              ? "rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800"
              : "rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          }
        >
          {message}
        </p>
      )}
      <button
        type="button"
        onClick={() => runAction("cleanup-review-evidence", "")}
        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
      >
        Ejecutar borrado de evidencias vencidas
      </button>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-medium">Visitas de /inquilinos</h2>
        <p className="mt-2 text-sm text-stone-600">
          Cada carga de la landing con <code>utm_source</code> y{" "}
          <code>utm_campaign</code> suma uno. No es un analytics.
        </p>
        {initialPromoVisits.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Aún no hay visitas contadas.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {initialPromoVisits.map((visit) => (
              <li
                key={`${visit.source}|${visit.campaign}`}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span>
                  {visit.source || "(sin source)"} · {visit.campaign || "(sin campaign)"}
                </span>
                <strong>{visit.visits}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-medium">Fichas provisionales</h2>
        <p className="mt-2 text-sm text-stone-600">
          Salieron de una reseña. Verificar quita la marca de provisional; no es
          un reclamo de la inmobiliaria. Fusionar mueve las reseñas a otra ficha
          y deja una redirección.
        </p>
        {provisionalAgencies.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">No hay fichas provisionales.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {provisionalAgencies.map((agency) => (
              <li key={agency.id} className="rounded-lg border border-stone-200 p-3">
                <p className="font-medium">
                  {agency.name} · {agency.city}
                </p>
                <p className="text-sm text-stone-600">
                  /agencias/{agency.slug} · {agency.reviewCount}{" "}
                  {agency.reviewCount === 1 ? "reseña" : "reseñas"}
                  {agency.address ? ` · ${agency.address}` : ""}
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    className="btn-secondary min-h-11 px-3 text-sm"
                    onClick={() =>
                      void runAction("verify-provisional-agency", agency.id).then(
                        (error) => {
                          if (!error) {
                            setProvisionalAgencies((current) =>
                              current.filter((item) => item.id !== agency.id),
                            );
                          }
                        },
                      )
                    }
                  >
                    Verificar ficha
                  </button>
                  <input
                    value={mergeTargets[agency.id] ?? ""}
                    onChange={(event) =>
                      setMergeTargets((current) => ({
                        ...current,
                        [agency.id]: event.target.value,
                      }))
                    }
                    placeholder="slug de la ficha que se queda"
                    className="input-field min-h-11"
                  />
                  <button
                    type="button"
                    className="btn-primary min-h-11 px-3 text-sm"
                    onClick={() =>
                      void runAction("merge-provisional-agency", agency.id, {
                        targetSlug: mergeTargets[agency.id] ?? "",
                      }).then((error) => {
                        if (!error) {
                          setProvisionalAgencies((current) =>
                            current.filter((item) => item.id !== agency.id),
                          );
                        }
                      })
                    }
                  >
                    Fusionar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-medium">Publicación de reseñas</h2>
        <p className="mt-2 text-sm text-stone-600">
          Modo actual:{" "}
          <strong>
            {initialPolicy.mode === "immediate"
              ? "publicación inmediata con prefiltro"
              : "pre-moderación"}
          </strong>
          {initialPolicy.updatedAt !== new Date(0).toISOString()
            ? `. Último cambio: ${initialPolicy.updatedBy} · ${new Date(initialPolicy.updatedAt).toLocaleString("es-ES")}`
            : ". Nadie ha cambiado el modo todavía"}
          .
        </p>
        <p className="mt-2 text-xs text-stone-500">
          El cambio queda a nombre de quien inició la sesión.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
          <select
            value={publicationMode}
            onChange={(event) =>
              setPublicationMode(event.target.value as PublicationMode)
            }
            className="input-field"
          >
            <option value="immediate">Publicación inmediata con prefiltro</option>
            <option value="premoderation">Pre-moderación</option>
          </select>
          <button
            type="button"
            onClick={() => void savePublicationMode()}
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white"
          >
            Guardar modo
          </button>
        </div>
        {initialPolicyChanges.length > 0 ? (
          <ul className="mt-3 space-y-1 text-xs text-stone-500">
            {initialPolicyChanges.slice(0, 8).map((change) => (
              <li key={change.id}>
                {new Date(change.changedAt).toLocaleString("es-ES")} ·{" "}
                {change.changedBy} · {change.previousMode} → {change.mode}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-stone-500">
            Todavía no hay cambios registrados.
          </p>
        )}
      </section>

      <section>
        <h2 className="text-lg font-medium">
          Denuncias de contenido ({contentNotices.length})
        </h2>
        <ul className="mt-4 space-y-4">
          {contentNotices.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 bg-white p-5 text-stone-600">
              No hay denuncias pendientes.
            </li>
          )}
          {contentNotices.map((notice) => (
            <li
              key={notice.id}
              className="rounded-xl border border-amber-200 bg-white p-5"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-amber-800">
                {noticeReasonLabel(notice.category)} · expediente {notice.id}
              </p>
              <SlaNote createdAt={notice.createdAt} />
              <h3 className="mt-2 font-semibold">
                Fragmento: «{notice.exactExcerpt}»
              </h3>
              <p className="mt-2 text-sm text-zinc-700">{notice.legalReason}</p>
              <p className="mt-2 text-xs text-stone-500">
                {notice.reporterName} · {notice.reporterEmail}
                {notice.relationship ? ` · ${notice.relationship}` : ""}
              </p>
              {notice.evidenceUrl ? (
                <a
                  href={notice.evidenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 block text-sm text-amber-800 underline"
                >
                  Ver evidencia aportada
                </a>
              ) : null}
              {notice.appealReason ? (
                <p className="mt-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
                  Revisión solicitada por el autor: {notice.appealReason}
                </p>
              ) : null}
              <div className="mt-4 grid gap-3">
                <input
                  value={noticeRules[notice.id] ?? ""}
                  onChange={(event) =>
                    setNoticeRules((current) => ({
                      ...current,
                      [notice.id]: event.target.value,
                    }))
                  }
                  placeholder="Regla aplicada (p. ej. Normas: datos personales)"
                  className="input-field"
                />
                <textarea
                  value={noticeReasons[notice.id] ?? ""}
                  onChange={(event) =>
                    setNoticeReasons((current) => ({
                      ...current,
                      [notice.id]: event.target.value,
                    }))
                  }
                  placeholder="Motivación individual (mínimo 20 caracteres)"
                  rows={3}
                  className="input-field"
                />
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["retirado", "Retirar", "bg-red-700"],
                      ["mantenido", "Mantener", "bg-emerald-700"],
                      [
                        "informacion_requerida",
                        "Pedir información",
                        "bg-amber-700",
                      ],
                    ] as const
                  ).map(([status, label, color]) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() =>
                        runAction("decide-content-notice", notice.id, {
                          status,
                          decisionRule: noticeRules[notice.id],
                          decisionReason: noticeReasons[notice.id],
                        })
                      }
                      className={`rounded-lg px-3 py-2 text-sm text-white ${color}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">
          Reclamaciones pendientes ({claims.length})
        </h2>
        <ul className="mt-4 space-y-4">
          {claims.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 bg-white p-5 text-stone-600">
              No hay reclamaciones pendientes.
            </li>
          )}
          {claims.map((claim) => (
            <li
              key={claim.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold">{claim.agencyName}</h3>
                  <p className="text-sm text-stone-600">
                    {claim.contactName} · {claim.contactEmail} ·{" "}
                    {claim.contactPhone}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Cargo: {claim.representativeRole}
                    {claim.companyCif ? ` · CIF ${claim.companyCif}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {claim.businessPhoneVerified && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-900">
                        Línea de negocio verificada
                      </span>
                    )}
                    {claim.verificationPath === "document_only" && (
                      <span className="rounded-full bg-stone-200 px-2 py-0.5 text-stone-800">
                        Reclamo documental (sin teléfono)
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        claim.workEmailDomainMatch
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      Correo corporativo{" "}
                      {claim.workEmailDomainMatch ? "coincide" : "revisar"}
                    </span>
                  </div>
                  <ul className="mt-2 text-sm text-amber-800">
                    {claim.evidence.map((item) => (
                      <li key={`${item.type}-${item.url}`}>
                        <span className="text-stone-600">
                          {item.type}:{" "}
                        </span>
                        <a href={item.url} target="_blank" rel="noreferrer">
                          {item.url}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => runAction("approve-claim", claim.id)}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
                  >
                    Aprobar
                  </button>
                  <button
                    onClick={() => runAction("reject-claim", claim.id)}
                    className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">
          Nuevas inmobiliarias sugeridas ({submissions.length})
        </h2>
        <ul className="mt-4 space-y-4">
          {submissions.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 bg-white p-5 text-stone-600">
              No hay solicitudes pendientes.
            </li>
          )}
          {submissions.map((submission) => (
            <li
              key={submission.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold">
                    {submission.name} · {submission.city}
                  </h3>
                  <p className="text-sm text-stone-600">
                    {submission.address} · CP {submission.postalCode}
                  </p>
                  <p className="text-sm text-stone-600">
                    Tel.{" "}
                    {submission.noPhoneOnline
                      ? "No publicado en internet"
                      : submission.phone}
                    {submission.email ? ` · ${submission.email}` : ""}
                  </p>
                  {submission.website ? (
                    <p className="text-sm text-stone-600">
                      Web: {submission.website}
                    </p>
                  ) : null}
                  {submission.idealistaUrl ? (
                    <p className="text-sm text-stone-600">
                      Idealista: {submission.idealistaUrl}
                    </p>
                  ) : null}
                  {submission.note ? (
                    <p className="mt-2 text-sm text-stone-700">
                      Nota: {submission.note}
                    </p>
                  ) : null}
                  {typeof submission.pendingReview?.input.narrative === "string" ? (
                    <p className="mt-2 text-sm text-stone-700">
                      Reseña en espera: {submission.pendingReview.input.narrative}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-col items-stretch gap-2">
                  {submission.homonyms.length > 0 ? (
                    <>
                      {submission.homonyms.map((homonym) => (
                        <button
                          key={homonym.id}
                          onClick={() =>
                            runAction("approve-agency-submission", submission.id, {
                              decision: "reuse",
                              agencyId: homonym.id,
                            })
                          }
                          className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
                        >
                          Reutilizar {homonym.name} · {homonym.city}
                          {homonym.cif ? ` · ${homonym.cif}` : ""}
                        </button>
                      ))}
                      <button
                        onClick={() =>
                          runAction("approve-agency-submission", submission.id, {
                            decision: "create",
                          })
                        }
                        className="rounded-lg border border-emerald-700 px-3 py-2 text-sm text-emerald-800"
                      >
                        Crear empresa independiente
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() =>
                        runAction("approve-agency-submission", submission.id)
                      }
                      className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
                    >
                      Publicar
                    </button>
                  )}
                  <button
                    onClick={() =>
                      runAction("reject-agency-submission", submission.id)
                    }
                    className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">
          Ubicaciones sugeridas ({locations.length})
        </h2>
        <ul className="mt-4 space-y-4">
          {locations.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 bg-white p-5 text-stone-600">
              No hay ubicaciones pendientes.
            </li>
          )}
          {locations.map((location) => (
            <li
              key={location.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold">
                    {location.agencyName} · {location.kind}
                  </h3>
                  <p className="text-sm text-stone-600">
                    {location.address}, {location.postalCode} {location.city}
                  </p>
                  {location.note ? (
                    <p className="mt-1 text-sm text-stone-700">{location.note}</p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => runAction("publish-location", location.id)}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
                  >
                    Publicar
                  </button>
                  <button
                    onClick={() => runAction("reject-location", location.id)}
                    className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white"
                  >
                    Descartar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">
          Aportes a fichas ({tips.length})
        </h2>
        <ul className="mt-4 space-y-4">
          {tips.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 bg-white p-5 text-stone-600">
              Nadie ha aportado oficinas, historial ni logotipos.
            </li>
          )}
          {tips.map((tip) => (
            <li
              key={tip.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold">
                    {tip.agencyName} · {AGENCY_TIP_KIND_LABELS[tip.kind]}
                  </h3>
                  {tip.address ? (
                    <p className="text-sm text-stone-600">
                      {tip.address}
                      {tip.postalCode ? `, ${tip.postalCode}` : ""}{" "}
                      {tip.city}
                    </p>
                  ) : null}
                  {tip.alias ? (
                    <p className="text-sm text-stone-600">
                      {tip.alias}
                      {tip.year ? ` · hasta ${tip.year}` : ""}
                    </p>
                  ) : null}
                  {tip.note ? (
                    <p className="mt-1 text-sm text-stone-700">{tip.note}</p>
                  ) : null}
                  {tip.sourceUrl ? (
                    <p className="mt-1 text-sm">
                      <a
                        href={tip.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-800 underline"
                      >
                        {tip.sourceUrl}
                      </a>
                    </p>
                  ) : null}
                  {tip.evidenceUrl ? (
                    tip.kind === "logo" ? (
                      <img
                        src={tip.evidenceUrl}
                        alt={`Logotipo propuesto de ${tip.agencyName}`}
                        className="mt-3 h-16 w-16 rounded-lg border border-stone-200 bg-white object-contain p-1"
                      />
                    ) : (
                    <p className="mt-2">
                      <a
                        href={tip.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-amber-800 underline"
                      >
                        Ver captura
                      </a>
                    </p>
                    )
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => runAction("approve-tip", tip.id)}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
                  >
                    Publicar
                  </button>
                  <button
                    onClick={() => runAction("reject-tip", tip.id)}
                    className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white"
                  >
                    Descartar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">
          Reseñas por moderar ({reviews.length})
        </h2>
        <ul className="mt-4 space-y-4">
          {reviews.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 bg-white p-5 text-stone-600">
              No hay reseñas pendientes de moderación.
            </li>
          )}
          {reviews.map((review) => {
            const copy = reviewPublicCopy(review);
            return (
            <li
              key={review.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-stone-500">{review.agencyName}</p>
                  {copy.title ? (
                    <h3 className="font-semibold">{copy.title}</h3>
                  ) : null}
                  <p className="mt-2 whitespace-pre-wrap text-stone-700">
                    {copy.narrative ?? copy.prose}
                  </p>
                  {copy.pros || copy.cons ? (
                    <p className="mt-2 text-sm text-stone-600">
                      {[copy.pros, copy.cons].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm text-stone-500">
                    {review.role} · {review.rating}/5 ·{" "}
                    {review.flagged ? "Oculta o reportada" : "En revisión"}
                  </p>
                  <SlaNote createdAt={review.createdAt} />
                  {review.prefilterReasons && review.prefilterReasons.length > 0 ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950">
                      {review.prefilterReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  ) : null}
                  {review.moderationReason ? (
                    <p className="mt-2 text-sm text-zinc-700">{review.moderationReason}</p>
                  ) : null}
                  {review.evidenceUrl ? (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <a
                        href={review.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-amber-800 underline"
                      >
                        Revisar evidencia privada
                      </a>
                      <label className="flex items-center gap-2 text-xs text-zinc-700">
                        <input
                          type="checkbox"
                          checked={Boolean(reviewAccredited[review.id])}
                          onChange={(event) =>
                            setReviewAccredited((current) => ({
                              ...current,
                              [review.id]: event.target.checked,
                            }))
                          }
                        />
                        Evidencia suficiente para acreditar la experiencia
                      </label>
                    </div>
                  ) : null}
                  <p className="mt-3 text-xs text-zinc-600">
                    El motivo es obligatorio, al menos 10 caracteres.
                  </p>
                  <input
                    value={reviewReasons[review.id] ?? ""}
                    onChange={(event) =>
                      setReviewReasons((current) => ({
                        ...current,
                        [review.id]: event.target.value,
                      }))
                    }
                    placeholder="Por qué la publicas o la retienes"
                    className="input-field mt-1"
                  />
                  {reviewActionError[review.id] ? (
                    <p className="mt-2 text-sm text-rose-700">
                      {reviewActionError[review.id]}
                    </p>
                  ) : null}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => decideReview(review.id, "moderate-review")}
                      className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
                    >
                      Aprobar
                    </button>
                    <button
                      type="button"
                      onClick={() => decideReview(review.id, "flag-review")}
                      className="rounded-lg bg-amber-700 px-3 py-2 text-sm text-white"
                    >
                      Marcar
                    </button>
                  </div>
                </div>
              </div>
            </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function SlaNote({ createdAt }: { createdAt: Date | string }) {
  const sla = moderationSla(createdAt);
  return (
    <p className={sla.overdue ? "mt-2 text-xs font-medium text-rose-700" : "mt-2 text-xs text-stone-500"}>
      {sla.label}
    </p>
  );
}
