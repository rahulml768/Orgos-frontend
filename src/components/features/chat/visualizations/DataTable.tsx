'use client'

export function DataTable({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-[10px] border border-[#F1F1F3]">
      <table className="w-full min-w-max text-left">
        <thead>
          <tr className="border-b border-[#F1F1F3] bg-[#FAFAFA]">
            {columns.map((col, i) => (
              <th
                key={i}
                className="whitespace-nowrap px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.4px] text-[#72727E]"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F6F6F8]">
          {rows.map((row, ri) => (
            <tr key={ri} className="hover:bg-[#FCFCFD]">
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className={`max-w-72 px-3 py-2 text-[12.5px] ${
                    ci === 0 ? 'font-semibold text-[#0D0D0D]' : 'text-[#3F3F46]'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
