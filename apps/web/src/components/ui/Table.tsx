import React from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  width?: string;
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  className?: string;
}

export function Table<T>({ columns, data, rowKey, onRowClick, className = '' }: TableProps<T>) {
  return (
    <div
      className={`w-full overflow-x-auto rounded border border-zinc-200 dark:border-zinc-800 ${className}`}
    >
      <table className="w-full text-left text-xs text-zinc-700 dark:text-zinc-300 border-collapse">
        <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 uppercase tracking-wider font-bold border-b border-zinc-200 dark:border-zinc-800">
          <tr>
            {columns.map(col => (
              <th
                key={col.key}
                className={`py-3 px-4 font-bold ${
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                }`}
                style={{ width: col.width }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-950">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-8 text-zinc-400 italic">
                No records found.
              </td>
            </tr>
          ) : (
            data.map(row => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={`transition-colors ${
                  onRowClick
                    ? 'cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/60'
                    : 'hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30'
                }`}
              >
                {columns.map(col => (
                  <td
                    key={col.key}
                    className={`py-3 px-4 ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                    }`}
                  >
                    {col.render
                      ? col.render(row)
                      : ((row as Record<string, unknown>)[col.key] as React.ReactNode)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
