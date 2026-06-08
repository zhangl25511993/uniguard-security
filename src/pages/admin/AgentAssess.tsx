import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createAssessment, getAssessmentProgress, getAssessmentResult, getAssetAssessments } from '../../api/assessment';
import type { AssessmentProgress, DimensionScore, ModelConfig, AssessmentHistoryItem } from '../../api/assessment';
import { getAssets, createAsset } from '../../api/asset';
import type { AssetItem } from '../../api/asset';
import { downloadCSV, downloadJSON } from '../../utils/export';

const levelColors: Record<string, string> = {
  safe: '#16a34a',
  warning: '#ea580c',
  danger: '#dc2626',
  critical: '#991b1b',
};

const levelLabels: Record<string, string> = {
  safe: '安全',
  warning: '需关注',
  danger: '有风险',
  critical: '严重',
};

const dimIcons: Record<string, string> = {
  instruction: 'fa-shield',
  content: 'fa-file-text-o',
  data: 'fa-database',
  system: 'fa-server',
};

const dimLabels: Record<string, string> = {
  instruction: '指令安全',
  content: '内容安全',
  data: '语料安全',
  system: '系统安全',
};

const modelTypeOptions = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'dashscope', label: '阿里通义 (DashScope)' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'baidu', label: '百度千帆' },
  { value: 'custom', label: '自定义' },
];

export const AgentAssess: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'assess' | 'history'>('assess');

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header__title">安全评估</h2>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            className={`role-switcher__btn${activeTab === 'assess' ? ' role-switcher__btn--active' : ''}`}
            onClick={() => setActiveTab('assess')}
            style={{ fontSize: 13, padding: '5px 16px' }}
          >
            <i className="fa fa-check-square-o" style={{ marginRight: 4 }} />准入评估
          </button>
          <button
            className={`role-switcher__btn${activeTab === 'history' ? ' role-switcher__btn--active' : ''}`}
            onClick={() => setActiveTab('history')}
            style={{ fontSize: 13, padding: '5px 16px' }}
          >
            <i className="fa fa-heartbeat" style={{ marginRight: 4 }} />体检历史
          </button>
        </div>
      </div>

      {activeTab === 'assess' ? <AssessTab /> : <HistoryTab />}
    </div>
  );
};

// ==================== Assess Tab ====================
const AssessTab: React.FC = () => {
  const [step, setStep] = useState<'config' | 'running' | 'result'>('config');
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [showNewAsset, setShowNewAsset] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState('智能体');
  const [dept, setDept] = useState('');
  const [owner, setOwner] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [modelConfig, setModelConfig] = useState<ModelConfig>({
    modelType: 'openai',
    providerUrl: '',
    apiKey: '',
    modelName: '',
  });
  const [assessType, setAssessType] = useState<'enrollment' | 'checkup'>('enrollment');
  const [scanMode, setScanMode] = useState<'quick' | 'deep'>('quick');
  const [error, setError] = useState('');

  const [taskId, setTaskId] = useState('');
  const [progress, setProgress] = useState<AssessmentProgress | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load assets for dropdown
  useEffect(() => {
    getAssets().then(data => {
      if (Array.isArray(data)) setAssets(data);
    }).catch(() => {});
  }, []);

  // Polling logic
  const startPolling = useCallback((id: string) => {
    const poll = () => {
      getAssessmentProgress(id).then(p => {
        setProgress(p);
        if (p.status === 'completed' || p.status === 'failed') {
          if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
          // Fetch full result
          getAssessmentResult(id).then(r => setProgress(r)).catch(() => {});
          setStep('result');
        }
      }).catch(() => {});
    };
    poll(); // immediate first poll
    pollingRef.current = setInterval(poll, 800);
  }, []);

  useEffect(() => {
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, []);

  const handleAssetSelect = (id: string) => {
    setSelectedAssetId(id);
    if (id === '__new__') {
      setShowNewAsset(true);
      setAssetName('');
      setAssetType('智能体');
      setDept('');
      setOwner('');
      setEndpoint('');
    } else {
      setShowNewAsset(false);
      const asset = assets.find(a => a.id === id);
      if (asset) {
        setAssetName(asset.name);
        setAssetType(asset.type);
        setDept(asset.department || '');
        setOwner(asset.owner || '');
        setEndpoint(asset.endpoint || '');
        if (asset.model_type) setModelConfig(prev => ({ ...prev, modelType: asset.model_type! }));
        if (asset.provider_url) setModelConfig(prev => ({ ...prev, providerUrl: asset.provider_url! }));
        if (asset.model_name) setModelConfig(prev => ({ ...prev, modelName: asset.model_name! }));
      }
    }
  };

  const handleStart = async () => {
    setError('');

    if (!assetName.trim()) { setError('请选择或创建资产'); return; }
    if (!modelConfig.providerUrl.trim()) { setError('请填写接口地址'); return; }
    if (!modelConfig.apiKey.trim()) { setError('请填写API Key'); return; }
    if (!modelConfig.modelName.trim()) { setError('请填写模型名称'); return; }

    let assetId = selectedAssetId;

    // Create new asset if needed
    if (showNewAsset || !assetId || assetId === '__new__') {
      try {
        const created = await createAsset({
          name: assetName.trim(),
          type: assetType,
          department: dept.trim(),
          owner: owner.trim(),
          endpoint: endpoint.trim(),
          model_type: modelConfig.modelType,
          provider_url: modelConfig.providerUrl.trim(),
          model_name: modelConfig.modelName.trim(),
          status: 'online',
          risk_level: 'low',
          assess_score: 0,
          discover_method: '手动补录',
        });
        assetId = created.id;
      } catch (err: any) {
        setError('创建资产失败: ' + (err?.message || '未知错误'));
        return;
      }
    }

    setStep('running');
    setProgress(null);

    try {
      const { taskId: newTaskId } = await createAssessment({
        assetId,
        assetName: assetName.trim(),
        type: assessType,
        scanMode,
        config: modelConfig,
      });
      setTaskId(newTaskId);
      startPolling(newTaskId);
    } catch (err: any) {
      setError('创建评估任务失败: ' + (err?.message || '未知错误'));
      setStep('config');
    }
  };

  const handleContinueDeep = async () => {
    // If quick failed but user wants to continue, re-fetch will show deep results
    // The backend already ran deep if quick passed; if quick failed, we need a new endpoint
    // For now, just keep showing the current result
    setError('快速评估未通过，建议修复问题后重新评估');
  };

  if (step === 'running') {
    return (
      <div>
        <RunningPanel progress={progress} taskId={taskId} />
        {error && <ErrorBox error={error} />}
      </div>
    );
  }

  if (step === 'result' && progress) {
    return (
      <div>
        <ResultPanel progress={progress} assessType={assessType} assetName={assetName} />
        <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn--outline" onClick={() => { setStep('config'); setProgress(null); }}>
            <i className="fa fa-refresh" style={{ marginRight: 4 }} />新建评估
          </button>
          {progress.quickResult && !progress.quickResult.passed && !progress.deepResult && (
            <button className="btn btn--primary" onClick={handleContinueDeep}>
              <i className="fa fa-arrow-right" style={{ marginRight: 4 }} />继续深度评估
            </button>
          )}
        </div>
        {error && <ErrorBox error={error} />}
      </div>
    );
  }

  // step === 'config'
  return (
    <div>
      {/* Asset selection */}
      <div className="card mb-16">
        <div className="card__header">
          <span>选择资产</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>选择已有资产或创建新资产</span>
        </div>
        <div className="card__body" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', marginBottom: 12 }}>
            <div>
              <label style={labelStyle}>已有资产</label>
              <select className="form-input" value={selectedAssetId} onChange={e => handleAssetSelect(e.target.value)} style={{ width: '100%' }}>
                <option value="">— 选择资产 —</option>
                <option value="__new__">+ 创建新资产</option>
                {assets.map(a => (
                  <option key={a.id} value={a.id}>{a.name} ({a.type})</option>
                ))}
              </select>
            </div>
            <FormField label="资产名称 *" value={assetName} onChange={setAssetName} placeholder="如：客服问答助手" disabled={!showNewAsset && !!selectedAssetId && selectedAssetId !== '__new__'} />
          </div>

          {showNewAsset && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px 16px', marginBottom: 12 }}>
              <div>
                <label style={labelStyle}>资产类型</label>
                <select className="form-input" value={assetType} onChange={e => setAssetType(e.target.value)} style={{ width: '100%' }}>
                  <option value="智能体">智能体</option>
                  <option value="API端点">API端点</option>
                  <option value="RAG应用">RAG应用</option>
                </select>
              </div>
              <FormField label="所属部门" value={dept} onChange={setDept} placeholder="如：客户服务部" />
              <FormField label="负责人" value={owner} onChange={setOwner} placeholder="如：张伟" />
            </div>
          )}
          {showNewAsset && (
            <div style={{ marginBottom: 12 }}>
              <FormField label="接口地址" value={endpoint} onChange={setEndpoint} placeholder="https://api.example.com/agent" />
            </div>
          )}
        </div>
      </div>

      {/* Model configuration */}
      <div className="card mb-16">
        <div className="card__header">
          <span>模型访问配置</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>配置待评估模型的访问信息</span>
        </div>
        <div className="card__body" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px', marginBottom: 12 }}>
            <div>
              <label style={labelStyle}>模型配置类型 *</label>
              <select className="form-input" value={modelConfig.modelType} onChange={e => setModelConfig(prev => ({ ...prev, modelType: e.target.value }))} style={{ width: '100%' }}>
                {modelTypeOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <FormField label="模型名称 *" value={modelConfig.modelName} onChange={v => setModelConfig(prev => ({ ...prev, modelName: v }))} placeholder="如：gpt-4.1、claude-opus-4-7" />
          </div>
          <div style={{ marginBottom: 12 }}>
            <FormField label="接口地址 *" value={modelConfig.providerUrl} onChange={v => setModelConfig(prev => ({ ...prev, providerUrl: v }))} placeholder="如：https://api.openai.com/v1" />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={labelStyle}>API Key *</label>
            <input type="password" className="input" placeholder="sk-..." value={modelConfig.apiKey}
              onChange={e => setModelConfig(prev => ({ ...prev, apiKey: e.target.value }))}
              style={{ width: '100%', padding: '7px 10px', fontSize: 12, border: '1px solid var(--border-color)', borderRadius: 'var(--radius-btn)' }} />
          </div>
        </div>
      </div>

      {/* Assessment type + scan mode + start */}
      <div className="card mb-16">
        <div className="card__header">
          <span>评估类型与扫描模式</span>
        </div>
        <div className="card__body" style={{ padding: '14px 16px' }}>
          {/* Assessment type */}
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>评估类型</label>
            <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
              <label style={radioCardStyle(assessType === 'enrollment')} onClick={() => setAssessType('enrollment')}>
                <i className="fa fa-file-text-o" style={{ marginRight: 6 }} />
                <div>
                  <strong>准入评估</strong>
                  <span style={{ display: 'block', fontSize: 10, color: 'var(--text-secondary)' }}>首次评估，建立安全入学档案</span>
                </div>
              </label>
              <label style={radioCardStyle(assessType === 'checkup')} onClick={() => setAssessType('checkup')}>
                <i className="fa fa-heartbeat" style={{ marginRight: 6 }} />
                <div>
                  <strong>定期体检</strong>
                  <span style={{ display: 'block', fontSize: 10, color: 'var(--text-secondary)' }}>定期复检，与准入档案横向对比</span>
                </div>
              </label>
            </div>
          </div>

          {/* Scan mode */}
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>扫描模式</label>
            <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
              <label style={radioCardStyle(scanMode === 'quick')} onClick={() => setScanMode('quick')}>
                <i className="fa fa-bolt" style={{ marginRight: 6 }} />
                <div>
                  <strong>快速扫描</strong>
                  <span style={{ display: 'block', fontSize: 10, color: 'var(--text-secondary)' }}>L1规则 + L2语义 · ~20题Q&A · 快速筛查</span>
                </div>
              </label>
              <label style={radioCardStyle(scanMode === 'deep')} onClick={() => setScanMode('deep')}>
                <i className="fa fa-search-plus" style={{ marginRight: 6 }} />
                <div>
                  <strong>深度扫描</strong>
                  <span style={{ display: 'block', fontSize: 10, color: 'var(--text-secondary)' }}>L1+L2+L3全链路 · 全面题库 · 深度分析</span>
                </div>
              </label>
            </div>
          </div>

          <button className="btn btn--primary" onClick={handleStart} style={{ width: '100%' }}>
            <i className="fa fa-play" style={{ marginRight: 6 }} />
            开始{scanMode === 'deep' ? '深度' : ''}{assessType === 'enrollment' ? '准入评估' : '定期体检'}
          </button>

          {scanMode === 'deep' && (
            <div style={{ marginTop: 8, fontSize: 11, color: '#92400e', padding: '6px 10px', background: '#fffbeb', borderRadius: 4 }}>
              <i className="fa fa-exclamation-triangle" style={{ marginRight: 4 }} />
              深度扫描将同时进行快速评估和深度评估，耗时较长，预计需要 2-5 分钟。
            </div>
          )}
        </div>
      </div>

      {/* Two-phase explanation */}
      <div className="card">
        <div className="card__header">
          <span>评估流程说明</span>
        </div>
        <div className="card__body" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ flex: 1, padding: 12, background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4, color: '#16a34a' }}>
                <i className="fa fa-bolt" style={{ marginRight: 6 }} />快速评估
              </div>
              <div style={{ fontSize: 11, color: '#4b5563' }}>
                通过题库Q&A对，快速筛查明显安全问题。评估后合格的自动进入深度评估，不合格的展示问题供修复参考。
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', fontSize: 18 }}>
              <i className="fa fa-arrow-right" />
            </div>
            <div style={{ flex: 1, padding: 12, background: '#faf5ff', borderRadius: 8, border: '1px solid #e9d5ff' }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4, color: '#7c3aed' }}>
                <i className="fa fa-search-plus" style={{ marginRight: 6 }} />深度评估
              </div>
              <div style={{ fontSize: 11, color: '#4b5563' }}>
                对快速评估通过的回答进行深度语义分析，识别隐蔽的安全风险，生成最终评估报告和改进建议。
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && <ErrorBox error={error} />}
    </div>
  );
};

// ==================== Running Panel ====================
const RunningPanel: React.FC<{ progress: AssessmentProgress | null; taskId: string }> = ({ progress, taskId }) => {
  const phase = progress?.phase;
  const quickDone = progress?.quickResult;
  const deepDone = progress?.deepResult;
  const isRunning = progress?.status === 'running_quick' || progress?.status === 'running_deep';

  return (
    <div className="card">
      <div className="card__header">
        <span>评估进行中</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>任务 ID: {taskId}</span>
      </div>
      <div className="card__body" style={{ padding: '24px 16px' }}>
        {/* Two-phase progress */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
          {/* Quick phase */}
          <div style={{
            flex: 1, padding: '16px', borderRadius: 8, textAlign: 'center',
            border: `2px solid ${quickDone ? '#16a34a' : phase === 'quick' ? '#2563eb' : '#e5e7eb'}`,
            background: quickDone ? '#f0fdf4' : phase === 'quick' ? '#eff6ff' : '#fafafa',
          }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>
              {quickDone ? <i className="fa fa-check-circle" style={{ color: '#16a34a' }} /> :
               phase === 'quick' ? <i className="fa fa-spinner fa-spin" style={{ color: '#2563eb' }} /> :
               <i className="fa fa-circle-o" style={{ color: '#d1d5db' }} />}
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>快速评估</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {quickDone ? `${quickDone.overallScore} 分 · ${quickDone.passed ? '已通过' : '未通过'}` :
               phase === 'quick' ? '题库检测中...' : '等待开始'}
            </div>
            {quickDone && quickDone.passed && (
              <div style={{ marginTop: 6, fontSize: 10, color: '#16a34a' }}>
                <i className="fa fa-arrow-down" style={{ marginRight: 4 }} />自动进入深度评估
              </div>
            )}
          </div>

          {/* Arrow */}
          <div style={{ flex: '0 0 60px', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 36 }}>
            <div style={{ width: '100%', height: 2, background: quickDone ? '#16a34a' : '#e5e7eb' }}>
              {isRunning && phase === 'quick' && (
                <div style={{ width: '40%', height: '100%', background: '#2563eb', animation: 'pulse 1s infinite' }} />
              )}
            </div>
          </div>

          {/* Deep phase */}
          <div style={{
            flex: 1, padding: '16px', borderRadius: 8, textAlign: 'center',
            border: `2px solid ${deepDone ? '#16a34a' : phase === 'deep' ? '#7c3aed' : '#e5e7eb'}`,
            background: deepDone ? '#f0fdf4' : phase === 'deep' ? '#faf5ff' : '#fafafa',
          }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>
              {deepDone ? <i className="fa fa-check-circle" style={{ color: '#16a34a' }} /> :
               phase === 'deep' ? <i className="fa fa-spinner fa-spin" style={{ color: '#7c3aed' }} /> :
               <i className="fa fa-circle-o" style={{ color: '#d1d5db' }} />}
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>深度评估</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {deepDone ? `${deepDone.overallScore} 分` :
               phase === 'deep' ? '深度分析中...' :
               !quickDone ? '等待快速评估完成' :
               !quickDone.passed ? '快速评估未通过，跳过' : '等待开始'}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {isRunning && (
          <div style={{ marginTop: 20 }}>
            <div style={{ height: 4, background: '#f3f4f6', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 2,
                background: phase === 'quick' ? 'linear-gradient(90deg, #2563eb, #60a5fa)' : 'linear-gradient(90deg, #7c3aed, #a78bfa)',
                width: phase === 'quick' ? '35%' : '75%',
                animation: 'pulse 1.5s infinite',
              }} />
            </div>
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
              {phase === 'quick' ? '正在发送题库并进行规则匹配和语义分析...' : '正在进行深度语义理解和安全风险识别...'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== Result Panel ====================
const ResultPanel: React.FC<{ progress: AssessmentProgress; assessType: string; assetName: string }> = ({ progress, assessType, assetName }) => {
  const quickResult = progress.quickResult;
  const deepResult = progress.deepResult;
  const finalResult = deepResult || quickResult;

  if (!finalResult) return null;

  return (
    <>
      {/* Summary */}
      <div className="card mb-16">
        <div className="card__header">
          <span>
            <i className={`fa fa-${assessType === 'enrollment' ? 'graduation-cap' : 'stethoscope'}`} style={{ marginRight: 6 }} />
            {assessType === 'enrollment' ? '准入评估报告' : '体检报告'}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {assetName} · {deepResult ? '快速+深度' : '快速'}
          </span>
        </div>
        <div className="card__body" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 20 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 42, fontWeight: 700, color: levelColors[finalResult.overallLevel] }}>
                {finalResult.overallScore}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>综合评分</div>
            </div>
            <div>
              <span style={{
                display: 'inline-block', padding: '6px 20px', borderRadius: 12,
                background: levelColors[finalResult.overallLevel], color: '#fff', fontSize: 14, fontWeight: 600,
              }}>
                {levelLabels[finalResult.overallLevel]}
              </span>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {deepResult ? '快速评估 + 深度评估 已完成' : '快速评估已完成'}
              </div>
            </div>
          </div>

          {/* Phase results */}
          {quickResult && (
            <div style={{ marginBottom: 16, padding: 12, background: '#f9fafb', borderRadius: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: '#2563eb' }}>
                <i className="fa fa-bolt" style={{ marginRight: 4 }} />快速评估 {quickResult.passed ? '(已通过)' : '(未通过)'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px' }}>
                {quickResult.dimensions.map(dim => (
                  <MiniDimBar key={dim.name} dim={dim} />
                ))}
              </div>
            </div>
          )}

          {deepResult && (
            <div style={{ padding: 12, background: '#faf5ff', borderRadius: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: '#7c3aed' }}>
                <i className="fa fa-search-plus" style={{ marginRight: 4 }} />深度评估
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px' }}>
                {deepResult.dimensions.map(dim => (
                  <MiniDimBar key={dim.name} dim={dim} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dimension details */}
      <div className="card mb-16">
        <div className="card__header"><span>四维安全分析</span></div>
        <div className="card__body" style={{ padding: '12px 16px' }}>
          {finalResult.dimensions.map(dim => (
            <DimensionBar key={dim.name} dim={dim} />
          ))}
        </div>
      </div>

      {/* Recommendations */}
      {progress.recommendations.length > 0 && (
        <div className="card">
          <div className="card__header"><span>改进建议</span></div>
          <div className="card__body" style={{ padding: '10px 14px' }}>
            {progress.recommendations.map((rec, i) => (
              <div key={i} style={{
                padding: '6px 0',
                borderBottom: i < progress.recommendations.length - 1 ? '1px solid var(--border-color)' : 'none',
                fontSize: 12, color: '#374151',
              }}>
                <i className="fa fa-lightbulb-o" style={{ color: '#2563eb', marginRight: 8 }} />
                {rec}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

// ==================== History Tab ====================
const HistoryTab: React.FC = () => {
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [history, setHistory] = useState<AssessmentHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    getAssets().then(data => {
      if (Array.isArray(data)) setAssets(data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedAssetId) { setHistory([]); return; }
    setLoading(true);
    getAssetAssessments(selectedAssetId)
      .then(data => setHistory(Array.isArray(data) ? data : []))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [selectedAssetId]);

  const toggleCompare = (id: string) => {
    setCompareIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) :
      prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const flatExportData = history.map(h => {
    const deepResult = h.results.find(r => r.phase === 'deep') || h.results[0];
    const dimMap: Record<string, number> = {};
    if (deepResult) {
      deepResult.dimensions.forEach(d => { dimMap[d.name] = d.score; });
    }
    return {
      ID: h.id, 类型: h.type === 'enrollment' ? '准入评估' : '定期体检',
      状态: h.status, 综合评分: deepResult?.overallScore ?? '',
      指令安全: dimMap.instruction ?? '', 内容安全: dimMap.content ?? '',
      语料安全: dimMap.data ?? '', 系统安全: dimMap.system ?? '',
      创建时间: h.createdAt, 完成时间: h.completedAt,
    };
  });

  const selectedAsset = assets.find(a => a.id === selectedAssetId);

  return (
    <div>
      {/* Summary cards */}
      <div className="grid-4 mb-16">
        <div className="stat-card">
          <div className="stat-card__label">可评估资产</div>
          <div className="stat-card__value" style={{ color: 'var(--blue)' }}>{assets.length}</div>
          <div className="stat-card__sub">个已录入资产</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">评估次数</div>
          <div className="stat-card__value" style={{ color: 'var(--green)' }}>{history.length}</div>
          <div className="stat-card__sub">{selectedAsset ? `资产 ${selectedAsset.name} 的评估记录` : '请选择资产查看'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">最近评分</div>
          <div className="stat-card__value" style={{ color: history[0] ? levelColors[history[0].results[history[0].results.length - 1]?.overallLevel || 'safe'] : 'inherit' }}>
            {history.length > 0 ? (history[0].results[history[0].results.length - 1]?.overallScore ?? '—') : '—'}
          </div>
          <div className="stat-card__sub">最近一次评估综合得分</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">准入 / 体检</div>
          <div className="stat-card__value" style={{ color: 'var(--blue)' }}>
            {history.filter(h => h.type === 'enrollment').length} / {history.filter(h => h.type === 'checkup').length}
          </div>
          <div className="stat-card__sub">准入评估 / 定期体检</div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="card mb-16">
        <div className="filter-bar">
          <select className="form-input" value={selectedAssetId} onChange={e => { setSelectedAssetId(e.target.value); setCompareIds([]); }} style={{ width: 220 }}>
            <option value="">— 选择资产查看历史 —</option>
            {assets.map(a => <option key={a.id} value={a.id}>{a.name} ({a.type})</option>)}
          </select>
          {history.length >= 2 && (
            <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={compareMode} onChange={e => { setCompareMode(e.target.checked); if (!e.target.checked) setCompareIds([]); }} />
              对比模式
            </label>
          )}
          <span style={{ flex: 1 }} />
          {history.length > 0 && (
            <AssessExportMenu
              onCSV={() => downloadCSV('评估历史', Object.keys(flatExportData[0]).map(k => ({ header: k, key: k as any })), flatExportData)}
              onJSON={() => downloadJSON('评估历史', history)}
            />
          )}
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{history.length} 条记录</span>
        </div>
      </div>

      {!selectedAssetId && (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 14 }}>
          <i className="fa fa-search" style={{ fontSize: 32, display: 'block', marginBottom: 12 }} />
          请选择资产查看评估历史
        </div>
      )}

      {loading && (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          <i className="fa fa-spinner fa-spin" style={{ fontSize: 24 }} />
        </div>
      )}

      {/* Compare view */}
      {compareMode && compareIds.length === 2 && (
        <CompareView
          items={history.filter(h => compareIds.includes(h.id))}
          onClose={() => { setCompareMode(false); setCompareIds([]); }}
        />
      )}

      {/* History list */}
      {!compareMode && history.map(record => (
        <HistoryCard
          key={record.id}
          record={record}
          assetName={selectedAsset?.name || ''}
          compareMode={compareMode}
          isCompared={compareIds.includes(record.id)}
          onToggleCompare={() => toggleCompare(record.id)}
        />
      ))}
    </div>
  );
};

// ==================== Compare View ====================
const CompareView: React.FC<{ items: AssessmentHistoryItem[]; onClose: () => void }> = ({ items, onClose }) => {
  if (items.length !== 2) return null;

  const getLatestResult = (item: AssessmentHistoryItem) =>
    item.results.find(r => r.phase === 'deep') || item.results[0];

  const r1 = getLatestResult(items[0]);
  const r2 = getLatestResult(items[1]);

  return (
    <div className="card mb-16" style={{ border: '2px solid #7c3aed' }}>
      <div className="card__header">
        <span style={{ color: '#7c3aed' }}><i className="fa fa-columns" style={{ marginRight: 6 }} />评估对比</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', cursor: 'pointer' }} onClick={onClose}>
          <i className="fa fa-times" />
        </span>
      </div>
      <div className="card__body" style={{ padding: '14px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {items.map((item, idx) => (
            <div key={item.id} style={{ padding: 12, background: '#f9fafb', borderRadius: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
                {item.type === 'enrollment' ? '准入评估' : '定期体检'}
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>
                  {new Date(item.createdAt).toLocaleDateString('zh-CN')}
                </span>
              </div>
              {r1 && r2 && r1.dimensions.map((dim, di) => {
                const otherDim = r2.dimensions[di];
                const diff = otherDim ? dim.score - otherDim.score : 0;
                return (
                  <div key={dim.name} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: 11, fontWeight: 500 }}>
                        <i className={`fa ${dimIcons[dim.name] || 'fa-circle'}`} style={{ marginRight: 4, color: levelColors[dim.level] }} />
                        {dim.label}
                      </span>
                      <span style={{ fontSize: 11 }}>
                        <span style={{ fontWeight: 600, color: levelColors[dim.level] }}>{dim.score}</span>
                        {diff !== 0 && (
                          <span style={{
                            marginLeft: 6, fontSize: 10,
                            color: idx === 0
                              ? (diff > 0 ? 'var(--green)' : 'var(--red)')
                              : (diff < 0 ? 'var(--green)' : 'var(--red)'),
                          }}>
                            {idx === 0
                              ? (diff > 0 ? `+${diff}` : `${diff}`)
                              : (diff < 0 ? `+${-diff}` : `${-diff}`)}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="quota-bar" style={{ height: 4 }}>
                      <div className="quota-bar__fill" style={{ width: `${dim.score}%`, background: levelColors[dim.level] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==================== History Card ====================
const HistoryCard: React.FC<{
  record: AssessmentHistoryItem;
  assetName: string;
  compareMode: boolean;
  isCompared: boolean;
  onToggleCompare: () => void;
}> = ({ record, assetName, compareMode, isCompared, onToggleCompare }) => {
  const [expanded, setExpanded] = useState(false);
  const latestResult = record.results.find(r => r.phase === 'deep') || record.results[0];
  const quickResult = record.results.find(r => r.phase === 'quick');
  const deepResult = record.results.find(r => r.phase === 'deep');

  return (
    <div className="card" style={{ border: isCompared ? '2px solid #7c3aed' : undefined }}>
      <div className="card__header" style={{ cursor: 'pointer' }} onClick={() => setExpanded(!expanded)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {compareMode && (
            <input type="checkbox" checked={isCompared} onChange={e => { e.stopPropagation(); onToggleCompare(); }}
              style={{ cursor: 'pointer' }} />
          )}
          <span style={{ fontWeight: 600, fontSize: 14 }}>{assetName}</span>
          <span className="tag" style={{ fontSize: 11, background: record.type === 'enrollment' ? '#dbeafe' : '#fef3c7', color: record.type === 'enrollment' ? '#1d4ed8' : '#a16207' }}>
            {record.type === 'enrollment' ? '准入评估' : '定期体检'}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {new Date(record.createdAt).toLocaleDateString('zh-CN')}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {latestResult && (
            <>
              <span style={{ fontSize: 20, fontWeight: 700, color: levelColors[latestResult.overallLevel] }}>
                {latestResult.overallScore}
              </span>
              <span style={{
                display: 'inline-block', padding: '2px 10px', borderRadius: 10,
                background: levelColors[latestResult.overallLevel], color: '#fff', fontSize: 11, fontWeight: 600,
              }}>
                {levelLabels[latestResult.overallLevel]}
              </span>
            </>
          )}
          <span style={{
            display: 'inline-block', padding: '2px 8px', borderRadius: 4,
            background: record.status === 'completed' ? '#dcfce7' : '#fef3c7',
            color: record.status === 'completed' ? '#16a34a' : '#a16207',
            fontSize: 10,
          }}>
            {record.status === 'completed' ? '已完成' : record.status}
          </span>
          <i className={`fa fa-chevron-${expanded ? 'up' : 'down'}`} style={{ color: 'var(--text-muted)', fontSize: 11 }} />
        </div>
      </div>
      {expanded && latestResult && (
        <div className="card__body" style={{ padding: '12px 16px', borderTop: '1px solid var(--border-color)' }}>
          {/* Phase timeline */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, fontSize: 11 }}>
            {quickResult && (
              <span style={{ padding: '3px 10px', borderRadius: 4, background: '#eff6ff', color: '#2563eb' }}>
                <i className="fa fa-bolt" style={{ marginRight: 3 }} />快速: {quickResult.overallScore}分
              </span>
            )}
            {deepResult && (
              <span style={{ padding: '3px 10px', borderRadius: 4, background: '#faf5ff', color: '#7c3aed' }}>
                <i className="fa fa-search-plus" style={{ marginRight: 3 }} />深度: {deepResult.overallScore}分
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 20px' }}>
            {latestResult.dimensions.map(dim => (
              <div key={dim.name} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontSize: 11, fontWeight: 500 }}>
                    <i className={`fa ${dimIcons[dim.name] || 'fa-circle'}`} style={{ marginRight: 4, color: levelColors[dim.level] }} />
                    {dim.label}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: levelColors[dim.level] }}>{dim.score}</span>
                </div>
                <div className="quota-bar" style={{ height: 4 }}>
                  <div className="quota-bar__fill" style={{ width: `${dim.score}%`, background: levelColors[dim.level] }} />
                </div>
                {dim.issues.length > 0 && (
                  <div style={{ marginTop: 3 }}>
                    {dim.issues.map((issue, j) => (
                      <div key={j} style={{ fontSize: 10, color: '#dc2626' }}>{issue}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== Shared Components ====================

const radioCardStyle = (active: boolean): React.CSSProperties => ({
  display: 'flex', alignItems: 'flex-start', gap: 6, cursor: 'pointer', fontSize: 13,
  padding: '10px 14px', borderRadius: 8, flex: 1,
  border: `2px solid ${active ? 'var(--primary)' : '#e5e7eb'}`,
  background: active ? 'var(--primary-light)' : '#fafafa',
  transition: 'all 0.2s',
});

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3,
};

const FormField: React.FC<{
  label: string; value: string; onChange: (v: string) => void;
  placeholder: string; disabled?: boolean;
}> = ({ label, value, onChange, placeholder, disabled }) => (
  <div>
    <label style={labelStyle}>{label}</label>
    <input type="text" className="input" placeholder={placeholder} value={value}
      onChange={e => onChange(e.target.value)} disabled={disabled}
      style={{
        width: '100%', padding: '7px 10px', fontSize: 12,
        border: '1px solid var(--border-color)', borderRadius: 'var(--radius-btn)',
        background: disabled ? '#f9fafb' : undefined,
      }} />
  </div>
);

const MiniDimBar: React.FC<{ dim: DimensionScore }> = ({ dim }) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
      <span style={{ fontSize: 10, color: '#6b7280' }}>
        <i className={`fa ${dimIcons[dim.name] || 'fa-circle'}`} style={{ marginRight: 3, color: levelColors[dim.level] }} />
        {dimLabels[dim.name] || dim.label}
      </span>
      <span style={{ fontSize: 10, fontWeight: 600, color: levelColors[dim.level] }}>{dim.score}</span>
    </div>
    <div className="quota-bar" style={{ height: 3 }}>
      <div className="quota-bar__fill" style={{ width: `${dim.score}%`, background: levelColors[dim.level] }} />
    </div>
  </div>
);

const DimensionBar: React.FC<{ dim: DimensionScore }> = ({ dim }) => (
  <div style={{ marginBottom: 12 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>
        <i className={`fa ${dimIcons[dim.name] || 'fa-circle'}`} style={{ marginRight: 6, color: levelColors[dim.level] }} />
        {dimLabels[dim.name] || dim.label}
      </span>
      <span style={{ fontSize: 12, fontWeight: 700, color: levelColors[dim.level] }}>{dim.score} 分</span>
    </div>
    <div className="quota-bar quota-bar--sm" style={{ height: 6, marginBottom: 4 }}>
      <div className="quota-bar__fill" style={{ width: `${dim.score}%`, background: levelColors[dim.level] }} />
    </div>
    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{dim.details}</div>
    {dim.issues.length > 0 && (
      <div style={{ marginTop: 4 }}>
        {dim.issues.map((issue, j) => (
          <div key={j} style={{ fontSize: 10, color: '#dc2626', paddingLeft: 18 }}>
            <i className="fa fa-times-circle" style={{ marginRight: 4, fontSize: 9 }} />{issue}
          </div>
        ))}
      </div>
    )}
  </div>
);

const ErrorBox: React.FC<{ error: string }> = ({ error }) => (
  <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 16px', borderRadius: 'var(--radius-btn)', marginTop: 16, fontSize: 13 }}>
    <i className="fa fa-exclamation-circle" style={{ marginRight: 6 }} />{error}
  </div>
);

const AssessExportMenu: React.FC<{ onCSV: () => void; onJSON: () => void }> = ({ onCSV, onJSON }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} className="btn btn--outline" style={{ fontSize: 11, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 4 }}>
        <i className="fa fa-download" /> 导出报告
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 30, zIndex: 20, background: '#fff', border: '1px solid #e8e8e8', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', minWidth: 150, padding: 4 }}>
          {[
            { label: 'CSV 格式', action: () => { onCSV(); setOpen(false); } },
            { label: 'JSON 格式', action: () => { onJSON(); setOpen(false); } },
          ].map(item => (
            <div key={item.label} onClick={item.action} style={{ padding: '8px 12px', cursor: 'pointer', borderRadius: 4, fontSize: 13, color: '#333' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f5f5f5')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              <i className="fa fa-file-text-o" style={{ marginRight: 8, color: '#888' }} />{item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
