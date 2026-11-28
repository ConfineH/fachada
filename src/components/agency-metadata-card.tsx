import { Fragment } from "react";

import type { Agency, AgencyNameAlias } from "@/lib/domain/types";
import { isConfirmedStreetAddress, publicStreetLine } from "@/lib/domain/agency-presence";

export function AgencyMetadataCard({
  agency,
  aliases = [],
}: {
  agency: Agency;
  aliases?: AgencyNameAlias[];
}) {
  const portalNames = aliases.filter((alias) => alias.kind === "commercial");

  return (
    <div className="card-raised p-5">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
        Ficha
      </h2>
      <dl className="mt-4 text-sm">
        {isConfirmedStreetAddress(agency.address) ? (
          <Fragment>
            <dt className="text-zinc-600">Oficina principal</dt>
            <dd className="mb-3 font-medium text-zinc-900">{publicStreetLine(agency)}</dd>
          </Fragment>
        ) : null}
        {agency.legalName ? (
          <Fragment>
            <dt className="text-zinc-600">Razón social</dt>
            <dd className="mb-3 font-medium text-zinc-900">{agency.legalName}</dd>
          </Fragment>
        ) : null}
        {agency.cif ? (
          <Fragment>
            <dt className="text-zinc-600">Identificador fiscal</dt>
            <dd className="mb-3 font-mono text-sm text-zinc-900">{agency.cif}</dd>
          </Fragment>
        ) : null}
        {agency.website ? (
          <Fragment>
            <dt className="text-zinc-600">Web</dt>
            <dd className="mb-3">
              <a href={agency.website} className="link-brand" target="_blank" rel="noreferrer">
                {agency.website.replace(/^https?:\/\//, "")}
              </a>
            </dd>
          </Fragment>
        ) : null}
        {portalNames.length > 0 ? (
          <Fragment>
            <dt className="text-zinc-600">Nombres en anuncios</dt>
            <dd className="mb-3 mt-2 flex flex-wrap gap-2">
              {portalNames.map((alias) => (
                <span
                  key={alias.id}
                  className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700"
                >
                  {alias.alias}
                </span>
              ))}
            </dd>
          </Fragment>
        ) : null}
      </dl>
    </div>
  );
}
