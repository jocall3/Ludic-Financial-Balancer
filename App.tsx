
import React, { useState, useReducer, useEffect, useMemo, createContext, useContext } from 'react';
import LudicBalancerView from './components/LudicBalancerView';
import { 
    AssetStats, InstrumentStats, SystemSnapshot, PromptTemplate, 
    SimulationResult, UserProfile, AuditLogEntry, AgentDefinition, 
    DigitalToken, TokenLedgerAccount, TokenTransaction, FinancialVulnerability 
} from './types';
import { Type } from "@google/genai";
import { generateKeyPairSimulated, generateUUID } from './utils';

// Global State
interface GlobalState {
    assets: AssetStats[];
    instruments: InstrumentStats[];
    currentSnapshot: SystemSnapshot | null;
    history: SystemSnapshot[];
    promptTemplates: PromptTemplate[];
    simulations: SimulationResult[];
    users: UserProfile[];
    currentUser: UserProfile | null;
    auditLogs: AuditLogEntry[];
    metrics: Record<string, number>;
    agents: AgentDefinition[];
    tokens: DigitalToken[];
    ledger: TokenLedgerAccount[];
    transactions: TokenTransaction[];
}

type Action = 
    | { type: 'SET_ASSETS'; payload: AssetStats[] }
    | { type: 'SET_INSTRUMENTS'; payload: InstrumentStats[] }
    | { type: 'ADD_SNAPSHOT'; payload: SystemSnapshot }
    | { type: 'ADD_SIMULATION'; payload: SimulationResult }
    | { type: 'ADD_LOG'; payload: AuditLogEntry }
    | { type: 'INCREMENT_METRIC'; payload: string }
    | { type: 'UPDATE_AGENT'; payload: AgentDefinition }
    | { type: 'SET_USER'; payload: UserProfile }
    | { type: 'ADD_TRANSACTION'; payload: TokenTransaction }
    | { type: 'UPDATE_LEDGER'; payload: { accountId: string, tokenId: string, amount: number } }
    | { type: 'UPDATE_VULNERABILITY_STATUS'; payload: { id: string, status: FinancialVulnerability['status'] } };

const initialState: GlobalState = {
    assets: [],
    instruments: [],
    currentSnapshot: null,
    history: [],
    promptTemplates: [
        {
            id: 'systemic_imbalance',
            name: 'Systemic Imbalance Report',
            description: 'Analyzes financial instruments for general systemic risks.',
            template: `You are a Principal Financial Architect. Analyze the following telemetry and identify top systemic imbalances. Return element, problem, numerical suggestion, impact magnitude, and confidence. Data:\n{{gameData}}`,
            schema: {
                type: Type.OBJECT,
                properties: {
                    analysis: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                element: { type: Type.STRING },
                                problem: { type: Type.STRING },
                                suggestion: { type: Type.STRING },
                                impactMagnitude: { type: Type.NUMBER },
                                confidenceScore: { type: Type.NUMBER },
                                category: { type: Type.STRING }
                            },
                            required: ['element', 'problem', 'suggestion', 'impactMagnitude', 'confidenceScore', 'category']
                        }
                    }
                }
            },
            defaultModel: 'gemini-3-flash-preview'
        },
        {
            id: 'risk_assessment',
            name: 'Risk Report',
            description: 'Performs deep-dive risk assessment across categories.',
            template: `You are a Chief Risk Officer. Identify risks (Credit, Market, Liquidity, Ops, Compliance). Return entity, category, score (0-100), description, mitigation, confidence. Data:\n{{gameData}}`,
            schema: {
                type: Type.OBJECT,
                properties: {
                    riskReport: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                entity: { type: Type.STRING },
                                riskCategory: { type: Type.STRING },
                                score: { type: Type.NUMBER },
                                description: { type: Type.STRING },
                                mitigationSuggestion: { type: Type.STRING },
                                confidence: { type: Type.NUMBER }
                            },
                            required: ['entity', 'riskCategory', 'score', 'description', 'mitigationSuggestion', 'confidence']
                        }
                    }
                }
            },
            defaultModel: 'gemini-3-flash-preview'
        }
    ],
    simulations: [],
    users: [],
    currentUser: null,
    auditLogs: [],
    metrics: {
        reports_generated: 0,
        simulations_run: 0,
        issues_remediated: 0,
        transfers_completed: 0
    },
    agents: [
        {
            id: 'agent_mon_1',
            name: 'Risk Sentinel',
            isActive: true,
            role: 'Monitor',
            description: 'Monitors asset deviations from targets.',
            triggerThresholds: { performanceDeviation: 10, allocationThreshold: 15 }
        }
    ],
    tokens: [
        { id: 'SUSD', name: 'Simulated USD', symbol: 'sUSD', supply: 1000000000, ownerId: 'TREASURY', transferrable: true, mintable: true }
    ],
    ledger: [
        { accountId: 'TREASURY', balances: { 'SUSD': 1000000000 } },
        { accountId: 'ADMIN_01', balances: { 'SUSD': 500000 } }
    ],
    transactions: []
};

function reducer(state: GlobalState, action: Action): GlobalState {
    switch (action.type) {
        case 'SET_ASSETS': return { ...state, assets: action.payload };
        case 'SET_INSTRUMENTS': return { ...state, instruments: action.payload };
        case 'ADD_SNAPSHOT': return { ...state, history: [...state.history, action.payload].slice(-20), currentSnapshot: action.payload };
        case 'ADD_SIMULATION': return { ...state, simulations: [action.payload, ...state.simulations].slice(-10) };
        case 'ADD_LOG': return { ...state, auditLogs: [action.payload, ...state.auditLogs].slice(-100) };
        case 'INCREMENT_METRIC': return { ...state, metrics: { ...state.metrics, [action.payload]: (state.metrics[action.payload] || 0) + 1 } };
        case 'UPDATE_AGENT': return { ...state, agents: state.agents.map(a => a.id === action.payload.id ? action.payload : a) };
        case 'SET_USER': return { ...state, currentUser: action.payload };
        case 'ADD_TRANSACTION': return { ...state, transactions: [action.payload, ...state.transactions].slice(-50) };
        case 'UPDATE_LEDGER': {
            const { accountId, tokenId, amount } = action.payload;
            const updatedLedger = [...state.ledger];
            const accIdx = updatedLedger.findIndex(a => a.accountId === accountId);
            if (accIdx > -1) {
                updatedLedger[accIdx] = {
                    ...updatedLedger[accIdx],
                    balances: {
                        ...updatedLedger[accIdx].balances,
                        [tokenId]: (updatedLedger[accIdx].balances[tokenId] || 0) + amount
                    }
                };
            } else {
                updatedLedger.push({ accountId, balances: { [tokenId]: amount } });
            }
            return { ...state, ledger: updatedLedger };
        }
        case 'UPDATE_VULNERABILITY_STATUS': {
            if (!state.currentSnapshot) return state;
            const updatedReport = state.currentSnapshot.vulnerabilityReport.map(v => 
                v.element === action.payload.id ? { ...v, status: action.payload.status } : v
            );
            return {
                ...state,
                currentSnapshot: { ...state.currentSnapshot, vulnerabilityReport: updatedReport }
            };
        }
        default: return state;
    }
}

export const StateContext = createContext<{ state: GlobalState, dispatch: React.Dispatch<Action> } | null>(null);

const App: React.FC = () => {
    const [state, dispatch] = useReducer(reducer, initialState);

    // Initial setup
    useEffect(() => {
        const { publicKey, privateKey } = generateKeyPairSimulated();
        const admin: UserProfile = {
            id: 'ADMIN_01',
            name: 'Principal Architect',
            role: 'Admin',
            permissions: ['all'],
            publicKey,
            privateKey
        };
        dispatch({ type: 'SET_USER', payload: admin });
    }, []);

    return (
        <StateContext.Provider value={{ state, dispatch }}>
            <div className="min-h-screen p-4 md:p-8">
                <LudicBalancerView />
            </div>
        </StateContext.Provider>
    );
};

export default App;
