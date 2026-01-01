
/**
 * Core types for the Ludic Balancer Financial Infrastructure.
 */

export type AssetStats = {
    id: string;
    name: string;
    performance: number; // Win Rate metaphor
    allocation: number;  // Pick Rate metaphor
    scrutiny?: number;   // Ban Rate metaphor
    roi?: number;        // KDA metaphor
    role?: 'Growth Stock' | 'Stable Asset' | 'Liquidity Provider' | 'High Frequency';
    features?: { name: string; description: string; impact: number }[];
    dependencies?: { assetId: string; synergyScore: number }[];
};

export type InstrumentStats = {
    id: string;
    name: string;
    cost: number;
    valueModifier: number;
    effectDescription: string;
};

export type FinancialVulnerability = {
    element: string;
    problem: string;
    suggestion: string;
    impactMagnitude?: number;
    confidenceScore?: number;
    status?: 'Pending' | 'Approved' | 'Rejected' | 'Implemented';
    proposedBy?: string;
    timestamp?: string;
    category?: 'Asset' | 'Instrument' | 'Policy' | 'Market' | 'Liquidity';
};

export type SystemSnapshot = {
    id: string;
    timestamp: string;
    rawTelemetry: string;
    processedAssets: AssetStats[];
    vulnerabilityReport: FinancialVulnerability[];
    versionTag: string;
    notes?: string;
};

export type SimulationParams = {
    cycles: number;
    participantBehavior: 'Diverse' | 'Institutional' | 'Retail';
    volatility: number;
    diversityGoal: number;
    impactSensitivity: number;
};

export type SimulationResult = {
    snapshotId: string;
    simulationId: string;
    timestamp: string;
    proposedChanges: FinancialVulnerability[];
    predictedAssets: AssetStats[];
    predictedStabilityScore: number;
    outcomeSummary: string;
    warnings?: string[];
};

export type PromptTemplate = {
    id: string;
    name: string;
    template: string;
    description: string;
    schema: any;
    defaultModel: string;
};

export type UserProfile = {
    id: string;
    name: string;
    role: 'Admin' | 'Designer' | 'Analyst' | 'Compliance' | 'RiskOfficer';
    permissions: string[];
    publicKey?: string;
    privateKey?: string;
};

export type AuditLogEntry = {
    id: string;
    timestamp: string;
    userId: string;
    action: string;
    details: Record<string, any>;
    category: 'System' | 'User' | 'AI' | 'Agent' | 'Identity' | 'Settlement';
    severity: 'Info' | 'Warning' | 'Error' | 'Critical';
    signature?: string;
};

export type AgentDefinition = {
    id: string;
    name: string;
    isActive: boolean;
    role: 'Monitor' | 'Proposer' | 'Remediator' | 'Compliance';
    description: string;
    triggerThresholds: {
        performanceDeviation: number;
        allocationThreshold: number;
        riskScoreThreshold?: number;
    };
    lastRun?: string;
    lastAction?: string;
};

export type DigitalToken = {
    id: string;
    name: string;
    symbol: string;
    supply: number;
    ownerId: string;
    transferrable: boolean;
    mintable: boolean;
};

export type TokenLedgerAccount = {
    accountId: string;
    balances: { [tokenId: string]: number };
};

export type TokenTransaction = {
    id: string;
    timestamp: string;
    senderId: string;
    recipientId: string;
    tokenId: string;
    amount: number;
    status: 'Pending' | 'Confirmed' | 'Failed';
    railUsed: 'fast' | 'secure';
};
