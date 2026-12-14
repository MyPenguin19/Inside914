import type { ReactNode } from "react";

// Accessible table for admin views. Phones get one card per row instead of sideways scrolling.
export function DataTable({ caption, columns, rows, widths, mobileStatus }: {
  caption: string;
  columns: string[];
  rows: ReactNode[][];
  widths?: string[];
  // On small screens put the most relevant status next to the name.
  mobileStatus?: number;
}) {
  const details = columns.map((_, i) => i).filter(i => i > 0 && i !== mobileStatus);
  const wide = details.length % 2 === 1 ? (mobileStatus === 1 ? details.at(-1) : details[0]) : undefined;
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface md:block">
        <table className={`w-full text-left text-sm ${widths ? "table-fixed" : "min-w-[640px]"}`}>
          <caption className="sr-only">{caption}</caption>
          {widths && <colgroup>{widths.map((width, i) => <col key={i} style={{ width }} />)}</colgroup>}
          <thead className="bg-background-soft">
            <tr className="border-b border-line text-xs text-muted">
              {columns.map((c) => (
                <th key={c} scope="col" className="px-3 py-3 font-semibold xl:px-4">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-line last:border-0 hover:bg-background focus-within:bg-background">
                {row.map((cell, j) => (
                  <td key={j} className="px-3 py-3 align-middle xl:px-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul aria-label={caption} className="grid gap-3 md:hidden">
        {rows.map((row, i) => (
          <li key={i} className="min-w-0 rounded-2xl border border-line bg-surface p-4 [overflow-wrap:anywhere]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">{row[0]}</div>
              {mobileStatus !== undefined && <div className="max-w-[46%] text-sm">
                <span className="sr-only">{columns[mobileStatus]} </span>{row[mobileStatus]}
              </div>}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 text-sm">
              {details.map(j => (
                <div key={j} className={j === wide ? "col-span-2" : "min-w-0"}>
                  <dt className="text-xs text-muted">{columns[j]}</dt>
                  <dd className="mt-1">{row[j]}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
