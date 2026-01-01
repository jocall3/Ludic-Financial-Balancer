import React, { useState, useCallback, useContext, useMemo } from 'react';
import { StateContext } from '../App';
import Card from './Card';
import { parseTelemetry, calculateStabilityScore, generateUUID, signMessageSimulated } from '../utils';
import { generateFinancialReport, refineFinancialSuggestion } from '../services/geminiService';
import { AssetStats, FinancialVulnerability, SimulationParams, SystemSnapshot, TokenTransaction } from '../types';

const MOCK_DATA = `Asset Class Equity: Performance 68%, Allocation 75%, Scrutiny 35%, ROI 4.2, Role Growth Stock, Features [Market Access, Liquidity], Dependencies [FX_Hedge, Bond_Portfolio]
Asset Class Fixed Income: Performance 45%, Allocation 10%, Scrutiny 2%, ROI 1.9, Role Stable Asset, Features [Yield, Preservation], Dependencies [Rate_Swap]
Asset Class Derivatives: Performance 52%, Allocation 12%, Scrutiny 8%, ROI 3.1, Role Liquidity Provider, Features [Hedge, Leverage], Dependencies [Equity]
Instrument FX_Hedge: Cost 1200, ValueModifier +18% Protection, Effect 'Currency risk mitigation'
Instrument Rate_Swap: Cost 950, ValueModifier +22% Optimization, Effect 'Fixed to floating conversion'`;

const LudicBalancerView: React.FC = () => {
    const context = useContext(StateContext);
    if (!context) return null;
    const { state, dispatch } = context;

    const [telemetry, setTelemetry] = useState(MOCK_DATA);
    const [activeTab, setActiveTab] = useState<'dashboard' | 'assets' | 'agents' | 'settlement' | 'logs'>('dashboard');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [selectedTemplateId, setSelectedTemplateId] = useState('systemic_imbalance');

    const stabilityScore = useMemo(() => calculateStabilityScore(state.assets), [state.assets]);

    const logAction = (action: string, details: any, severity: any = 'Info', category: any = 'User') => {
        const logEntry = {
            id: generateUUID(),
            timestamp: new Date().toISOString(),
            userId: state.currentUser?.id || 'system',
            action,
            details,
            category,
            severity,
            signature: state.currentUser?.privateKey ? signMessageSimulated(action, state.currentUser.privateKey) : undefined
        };
        dispatch({ type: 'ADD_LOG', payload: logEntry });
    };

    const handleProcessData = useCallback(() => {
        const { assets, instruments } = parseTelemetry(telemetry);
        dispatch({ type: 'SET_ASSETS', payload: assets });
        dispatch({ type: 'SET_INSTRUMENTS', payload: instruments });
        logAction('TELEMETRY_PROCESSED', { assetCount: assets.length });
        
        const snapshot: SystemSnapshot = {
            id: generateUUID(),
            timestamp: new Date().toISOString(),
            rawTelemetry: telemetry,
            processedAssets: assets,
            vulnerabilityReport: state.currentSnapshot?.vulnerabilityReport || [],
            versionTag: `Manual Update ${new Date().toLocaleTimeString()}`
        };
        dispatch({ type: 'ADD_SNAPSHOT', payload: snapshot });
    }, [telemetry, state.currentSnapshot, dispatch]);

    const handleRunAnalysis = async () => {
        setIsAnalyzing(true);
        const template = state.promptTemplates.find(t => t.id === selectedTemplateId);
        if (!template) return;

        try {
            const result = await generateFinancialReport(template, telemetry);
            const report: FinancialVulnerability[] = (result.analysis || result.riskReport || []).map((v: any) => ({
                ...v,
                status: 'Pending',
                timestamp: new Date().toISOString()
            }));

            if (state.currentSnapshot) {
                dispatch({ 
                    type: 'ADD_SNAPSHOT', 
                    payload: { ...state.currentSnapshot, vulnerabilityReport: report } 
                });
            }
            dispatch({ type: 'INCREMENT_METRIC', payload: 'reports_generated' });
            logAction('AI_REPORT_GENERATED', { template: template.name });
        } catch (err: any) {
            logAction('AI_REPORT_FAILED', { error: err.message }, 'Error', 'AI');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleApprove = (v: FinancialVulnerability) => {
        dispatch({ type: 'UPDATE_VULNERABILITY_STATUS', payload: { id: v.element, status: 'Approved' } });
        logAction('VULNERABILITY_APPROVED', { element: v.element });
    };

    const handleTransfer = async (target: string, amount: number) => {
        if (!state.currentUser) return;
        const tx: TokenTransaction = {
            id: generateUUID(),
            timestamp: new Date().toISOString(),
            senderId: state.currentUser.id,
            recipientId: target,
            tokenId: 'SUSD',
            amount,
            status: 'Confirmed',
            railUsed: amount > 10000 ? 'secure' : 'fast'
        };
        dispatch({ type: 'ADD_TRANSACTION', payload: tx });
        dispatch({ type: 'UPDATE_LEDGER', payload: { accountId: state.currentUser.id, tokenId: 'SUSD', amount: -amount } });
        dispatch({ type: 'UPDATE_LEDGER', payload: { accountId: target, tokenId: 'SUSD', amount } });
        dispatch({ type: 'INCREMENT_METRIC', payload: 'transfers_completed' });
        logAction('TOKEN_TRANSFER', { amount, target });
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 p-6 rounded-2xl border border-slate-800">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        <span className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center text-slate-900">LB</span>
                        Ludic Balancer <span className="text-xs font-normal text-slate-500 bg-slate-800 px-2 py-1 rounded">v4.0 Alpha</span>
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">Autonomous Financial Infrastructure Management</p>
                </div>
                <div className="flex items-center gap-6">
                    <div className="text-right">
                        <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Stability Score</p>
                        <p className={`text-2xl font-mono font-bold ${stabilityScore > 75 ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {stabilityScore}%
                        </p>
                    </div>
                    <div className="h-10 w-px bg-slate-800"></div>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                            <span className="text-sm font-bold text-slate-300">PA</span>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-200">{state.currentUser?.name}</p>
                            <p className="text-xs text-slate-500 uppercase">{state.currentUser?.role}</p>
                        </div>
                    </div>
                </div>
            </header>

            <nav className="flex gap-2 p-1 bg-slate-900 rounded-lg border border-slate-800 w-fit">
                {['dashboard', 'assets', 'agents', 'settlement', 'logs'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                            activeTab === tab 
                            ? 'bg-slate-800 text-white shadow-lg border border-slate-700' 
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                    >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                ))}
            </nav>

            <main className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {activeTab === 'dashboard' && (
                    <>
                        <div className="lg:col-span-4 space-y-6">
                            <Card title="Raw Market Feed">
                                <textarea
                                    value={telemetry}
                                    onChange={(e) => setTelemetry(e.target.value)}
                                    className="w-full h-64 bg-slate-950 border border-slate-800 rounded-lg p-4 text-xs font-mono text-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
                                    placeholder="Paste telemetry here..."
                                />
                                <button 
                                    onClick={handleProcessData}
                                    className="w-full mt-4 py-2.5 bg-slate-100 text-slate-950 font-bold rounded-lg hover:bg-white transition-colors"
                                >
                                    INGEST TELEMETRY
                                </button>
                            </Card>

                            <Card title="System Metrics">
                                <div className="grid grid-cols-2 gap-4">
                                    {Object.entries(state.metrics).map(([key, val]) => (
                                        <div key={key} className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                                            <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">{key.replace('_', ' ')}</p>
                                            <p className="text-2xl font-mono text-white mt-1">{val}</p>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        </div>

                        <div className="lg:col-span-8 space-y-6">
                            <Card 
                                title="AI Synthesis & Remediation"
                                actions={
                                    <select 
                                        className="bg-slate-800 text-xs border border-slate-700 rounded-md px-2 py-1 outline-none"
                                        value={selectedTemplateId}
                                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                                    >
                                        {state.promptTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                }
                            >
                                <div className="space-y-4 min-h-[400px]">
                                    {state.currentSnapshot?.vulnerabilityReport.length ? (
                                        state.currentSnapshot.vulnerabilityReport.map((v, i) => (
                                            <div key={i} className="bg-slate-950/50 p-5 rounded-xl border-l-4 border-l-cyan-500 border border-slate-800 group">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h4 className="font-bold text-lg text-white">{v.element}</h4>
                                                        <p className="text-xs text-slate-500 mt-1">Category: {v.category}</p>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${v.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                                                            {v.status}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Detected Issue</p>
                                                        <p className="text-sm text-slate-300 mt-1">{v.problem}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-tighter">AI Remediation</p>
                                                        <p className="text-sm text-cyan-400 font-medium mt-1 italic">{v.suggestion}</p>
                                                    </div>
                                                </div>
                                                <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-800/50">
                                                    <button className="text-xs font-bold text-slate-500 hover:text-white uppercase transition-colors">Refine</button>
                                                    <button 
                                                        onClick={() => handleApprove(v)}
                                                        disabled={v.status === 'Approved'}
                                                        className="bg-cyan-600/10 text-cyan-400 hover:bg-cyan-600/20 px-4 py-1.5 rounded-md text-xs font-black uppercase tracking-widest border border-cyan-500/20 transition-all disabled:opacity-30"
                                                    >
                                                        APPROVE CHANGE
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center opacity-40 py-20">
                                            <p className="text-slate-500 text-sm">Waiting for telemetry processing or AI analysis...</p>
                                        </div>
                                    )}
                                </div>
                                <button 
                                    onClick={handleRunAnalysis}
                                    disabled={isAnalyzing || !state.assets.length}
                                    className="w-full mt-6 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-[0.2em] rounded-xl shadow-lg shadow-cyan-900/20 disabled:opacity-50 transition-all"
                                >
                                    {isAnalyzing ? 'SYNTHESIZING DATA...' : 'GENERATE AI REMEDIATION REPORT'}
                                </button>
                            </Card>
                        </div>
                    </>
                )}

                {activeTab === 'assets' && (
                    <div className="lg:col-span-12">
                        <Card title="Asset Portfolio & Instruments">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-xs text-slate-500 uppercase font-black border-b border-slate-800">
                                        <tr>
                                            <th className="py-4 px-2">Asset Class</th>
                                            <th className="py-4 px-2">Performance</th>
                                            <th className="py-4 px-2">Allocation</th>
                                            <th className="py-4 px-2">Scrutiny</th>
                                            <th className="py-4 px-2">ROI</th>
                                            <th className="py-4 px-2">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/50">
                                        {state.assets.map(a => (
                                            <tr key={a.id} className="hover:bg-slate-800/20 transition-colors">
                                                <td className="py-4 px-2 font-bold text-white">{a.name}</td>
                                                <td className="py-4 px-2">
                                                    <div className="flex items-center gap-2">
                                                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full max-w-[100px] overflow-hidden">
                                                            <div className="h-full bg-emerald-500" style={{ width: `${a.performance}%` }}></div>
                                                        </div>
                                                        <span className="font-mono text-emerald-400">{a.performance}%</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-2 font-mono text-slate-300">{a.allocation}%</td>
                                                <td className="py-4 px-2 font-mono text-slate-300">{a.scrutiny}%</td>
                                                <td className="py-4 px-2 font-mono text-cyan-400">{a.roi}x</td>
                                                <td className="py-4 px-2">
                                                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-2 animate-pulse"></span>
                                                    <span className="text-xs font-bold text-slate-400 uppercase">Operational</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>
                )}

                {activeTab === 'settlement' && (
                    <>
                        <div className="lg:col-span-4">
                            <Card title="Initiate Settlement">
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Target Account</label>
                                        <input type="text" className="w-full mt-1 bg-slate-950 border border-slate-800 rounded p-2 text-sm" placeholder="e.g. TREASURY_02" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Amount (sUSD)</label>
                                        <input type="number" className="w-full mt-1 bg-slate-950 border border-slate-800 rounded p-2 text-sm" placeholder="1000" />
                                    </div>
                                    <button 
                                        onClick={() => handleTransfer('MOCK_RECIPIENT', 5000)}
                                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded text-sm font-bold transition-all"
                                    >
                                        EXECUTE TRANSFER
                                    </button>
                                </div>
                            </Card>
                        </div>
                        <div className="lg:col-span-8">
                            <Card title="Transaction Ledger">
                                <div className="space-y-2">
                                    {state.transactions.map(t => (
                                        <div key={t.id} className="flex justify-between items-center p-3 bg-slate-950 rounded border border-slate-800 text-xs font-mono">
                                            <div>
                                                <span className="text-slate-500">{new Date(t.timestamp).toLocaleTimeString()}</span>
                                                <span className="ml-4 text-white font-bold">{t.amount} {t.tokenId}</span>
                                                <span className="ml-2 text-slate-500">→</span>
                                                <span className="ml-2 text-indigo-400">{t.recipientId}</span>
                                            </div>
                                            <div className="flex gap-3 items-center">
                                                <span className={`px-2 py-0.5 rounded ${t.railUsed === 'secure' ? 'bg-amber-500/10 text-amber-400' : 'bg-blue-500/10 text-blue-400'}`}>
                                                    {t.railUsed}
                                                </span>
                                                <span className="text-emerald-400 font-bold">{t.status}</span>
                                            </div>
                                        </div>
                                    ))}
                                    {!state.transactions.length && <p className="text-slate-600 text-center py-10">No recent transactions</p>}
                                </div>
                            </Card>
                        </div>
                    </>
                )}

                {activeTab === 'logs' && (
                    <div className="lg:col-span-12">
                        <Card title="System Audit Logs">
                            <div className="space-y-2 font-mono text-[11px]">
                                {state.auditLogs.map(log => (
                                    <div key={log.id} className="grid grid-cols-12 gap-4 py-2 border-b border-slate-800/50 hover:bg-slate-800/10 px-2 transition-colors">
                                        <div className="col-span-2 text-slate-500">{new Date(log.timestamp).toISOString()}</div>
                                        <div className="col-span-2 text-indigo-400 uppercase font-bold">{log.category}</div>
                                        <div className="col-span-6 text-slate-300">
                                            <span className="text-white font-bold">{log.action}:</span> {JSON.stringify(log.details)}
                                        </div>
                                        <div className="col-span-2 text-right text-slate-600 truncate">{log.signature}</div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>
                )}
            </main>
        </div>
    );
};

export default LudicBalancerView;