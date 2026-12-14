import type { TruthTable } from '../content/types';
import { InlineMD } from './md';

/** 预期真值表：做题前先明确「什么输入该得到什么输出」 */
export default function TruthTableView({ table, selected, onSelect }: {
  table: TruthTable;
  selected?: number;
  onSelect?: (row: string[]) => void;
}) {
  return (
    <div className="tt-card">
      <div className="tt-title">
        预期真值表{onSelect ? ' · 点选输入' : table.caption ? ` · ${table.caption}` : ''}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {table.head.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i} className={selected === i ? 'is-current' : ''}
                  onClick={onSelect && (() => onSelect(r))}>
                {r.map((c, j) => (
                  <td key={j}>
                    {onSelect && j === 0 ? (
                      <button type="button" aria-pressed={selected === i}
                        aria-label={table.head.map((h, k) => `${h} = ${r[k]}`).join('，')}>
                        {c}
                      </button>
                    ) : <InlineMD t={c} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
