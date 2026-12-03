import type { ReactNode } from 'react';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  headerClassName?: string;
  cellClassName?: string;
  render: (item: T) => ReactNode;
}

interface ResponsiveTableProps<T> {
  items: T[];
  columns: TableColumn<T>[];
  getKey: (item: T) => string;
  renderMobileCard: (item: T) => ReactNode;
  tableWrapperClassName?: string;
}

export function ResponsiveTable<T>({
  items,
  columns,
  getKey,
  renderMobileCard,
  tableWrapperClassName = 'bg-surface border border-outline rounded-lg overflow-x-auto',
}: ResponsiveTableProps<T>) {
  return (
    <>
      <div className={`hidden xl:block ${tableWrapperClassName}`}>
        <table className="w-full min-w-[640px] text-left border-collapse">
          <thead className="bg-surface-subtle border-b border-outline">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={[
                    'px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted',
                    col.align === 'right' ? 'text-right' : 'text-left',
                    col.headerClassName ?? '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {items.map((item) => (
              <tr
                key={getKey(item)}
                className="hover:bg-surface-subtle transition-colors duration-state-change"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={[
                      'px-gutter-md py-gutter-sm',
                      col.align === 'right' ? 'text-right' : 'text-left',
                      col.cellClassName ?? '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {col.render(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="xl:hidden flex flex-col gap-gutter-md">
        {items.map((item) => (
          <div key={getKey(item)}>{renderMobileCard(item)}</div>
        ))}
      </div>
    </>
  );
}
