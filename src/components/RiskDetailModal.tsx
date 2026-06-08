import React from 'react';
import type { RiskItem } from '../data/mock';

interface Props {
  risk: RiskItem;
  onClose: () => void;
}

const levelLabel: Record<string, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险',
};

const statusLabel: Record<string, string> = {
  pending: '待处置',
  reviewing: '审核中',
  resolved: '已处置',
  ignored: '已忽略',
};

export const RiskDetailModal: React.FC<Props> = ({ risk, onClose }) => {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal__header">
          <span className="modal__title">
            <span className={`risk-badge risk-badge--${risk.level}`} style={{ marginRight: 8 }}>
              {levelLabel[risk.level]}
            </span>
            {risk.id}
          </span>
          <button className="modal__close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal__body">
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#111827', marginBottom: 4 }}>
              {risk.description}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {risk.user} · {risk.model} · {risk.time}
            </div>
          </div>

          <div className="risk-detail__desc" style={{ marginBottom: 16 }}>
            {risk.detail}
          </div>

          {risk.keyId && (
            <div style={{ marginBottom: 16, fontSize: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>关联 Key：</span>
              <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>
                {risk.keyId}
              </code>
            </div>
          )}

          {risk.logs && risk.logs.length > 0 && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
                处置记录
              </div>
              <div className="timeline">
                {risk.logs.map((log, i) => (
                  <div className="timeline__item" key={i}>
                    <span className="timeline__time">{log.time}</span>
                    <span className="timeline__text" dangerouslySetInnerHTML={{ __html: log.action }} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="modal__footer">
          {risk.status === 'pending' && (
            <>
              <button className="btn btn--primary" onClick={onClose}>标记为处置中</button>
              <button className="btn btn--outline" onClick={onClose}>忽略</button>
            </>
          )}
          {risk.status === 'reviewing' && (
            <>
              <button className="btn btn--primary" onClick={onClose}>确认处置完成</button>
              <button className="btn btn--outline" onClick={onClose}>升级为高风险</button>
            </>
          )}
          <button className="btn btn--muted-outline" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
};
