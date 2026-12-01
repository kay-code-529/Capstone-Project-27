export default function DataTable({ columns = [], rows = [], emptyMessage = 'No data available.', caption, rowKey, className = '' }) {
  if (rows.length === 0) {
    return <div className={`data-table__empty ${className}`.trim()} role="status">{emptyMessage}</div>;
  }

  return (
    <div className={`data-table ${className}`.trim()}>
      <table>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey ? rowKey(row) : row.id ?? index}>
              {columns.map((column) => (
                <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
