import React from 'react';
import { StatCard } from '../../components/StatCard';
import { LineChart } from '../../components/LineChart';
import { HorizontalBar } from '../../components/HorizontalBar';
import { ProgressBar } from '../../components/ProgressBar';
import { managerOverviewStats, trendData, userRanks, modelEfficiencies } from '../../data/mock';

export const Overview: React.FC = () => (
  <div>
    <div className="page-header">
      <h2 className="page-header__title">使用总览</h2>
    </div>

    <div className="grid-4 mb-16">
      {managerOverviewStats.map((s, i) => (
        <StatCard key={i} {...s} />
      ))}
    </div>

    <div className="flex-row mb-12">
      <div className="flex-14 card">
        <div className="card__header">Token 消耗趋势（近7天）</div>
        <div className="card__body">
          <LineChart data={trendData} avgLabel="日均 353K" growthLabel="周环比 ↑12%" />
        </div>
      </div>
      <div className="flex-1 card">
        <div className="card__header">模型效益</div>
        <div className="card__body flex-col" style={{ gap: 10 }}>
          {modelEfficiencies.map((m, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                <span style={{ color: '#475569' }}>{m.name}</span>
                <span style={{ color: m.rate > 60 ? 'var(--green)' : 'var(--orange-dark)' }}>{m.rate}%</span>
              </div>
              <ProgressBar pct={m.rate} color={m.color} showLabel={false} />
            </div>
          ))}
        </div>
      </div>
    </div>

    <div className="flex-row">
      <div className="flex-1 card">
        <div className="card__header">人员用量排名</div>
        <div className="card__body">
          <HorizontalBar data={userRanks} />
        </div>
      </div>
    </div>
  </div>
);
