
import { AssetStats, InstrumentStats } from './types';

export const generateUUID = (): string => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
};

export const generateKeyPairSimulated = () => {
    const uuid = generateUUID();
    return {
        publicKey: `PUB_${uuid.substring(0, 8)}`.toUpperCase(),
        privateKey: `PRIV_${uuid.substring(8, 16)}`.toUpperCase()
    };
};

export const signMessageSimulated = (message: string, privateKey: string): string => {
    return `SIG_${btoa(message + privateKey).substring(0, 32)}`;
};

export const verifySignatureSimulated = (message: string, signature: string, publicKey: string): boolean => {
    return signature.startsWith('SIG_') && publicKey.startsWith('PUB_');
};

export const parseTelemetry = (rawData: string): { assets: AssetStats[], instruments: InstrumentStats[] } => {
    const assets: AssetStats[] = [];
    const instruments: InstrumentStats[] = [];
    const lines = rawData.split('\n').filter(line => line.trim() !== '');

    lines.forEach(line => {
        if (line.startsWith('Asset Class ')) {
            const match = line.match(/Asset Class (.+?): Performance (\d+\.?\d*)%, Allocation (\d+\.?\d*)%, Scrutiny (\d+\.?\d*)%, ROI (\d+\.?\d*), Role (.+?), Features \[(.+?)\], Dependencies \[(.+?)\]/);
            if (match) {
                const [, name, performance, allocation, scrutiny, roi, role, featuresStr, depsStr] = match;
                assets.push({
                    id: name.toLowerCase().replace(/\s/g, '_'),
                    name,
                    performance: parseFloat(performance),
                    allocation: parseFloat(allocation),
                    scrutiny: parseFloat(scrutiny),
                    roi: parseFloat(roi),
                    role: role as any,
                    features: featuresStr.split(', ').map(f => ({ name: f.trim(), description: '', impact: 0.5 })),
                    dependencies: depsStr.split(', ').map(d => ({ assetId: d.trim().toLowerCase().replace(/\s/g, '_'), synergyScore: 0.7 }))
                });
            }
        } else if (line.startsWith('Instrument ')) {
            const match = line.match(/Instrument (.+?): Cost (\d+), ValueModifier ([^,]+), Effect '(.+)'/);
            if (match) {
                const [, name, cost, valueMod, effect] = match;
                instruments.push({
                    id: name.toLowerCase().replace(/\s/g, '_'),
                    name,
                    cost: parseInt(cost),
                    valueModifier: parseFloat(valueMod.replace(/[^\d.-]/g, '')) || 0,
                    effectDescription: effect
                });
            }
        }
    });

    return { assets, instruments };
};

export const calculateStabilityScore = (assets: AssetStats[]): number => {
    if (assets.length === 0) return 0;
    const avgPerfDev = assets.reduce((sum, a) => sum + Math.abs(a.performance - 50), 0) / assets.length;
    const allocationEntropy = -assets.reduce((sum, a) => {
        const p = a.allocation / 100;
        return sum + (p > 0 ? p * Math.log2(p) : 0);
    }, 0);
    const maxEntropy = Math.log2(assets.length || 1);
    const normalizedEntropy = maxEntropy > 0 ? allocationEntropy / maxEntropy : 0;
    return Math.round((1 - Math.min(1, avgPerfDev / 25)) * 60 + normalizedEntropy * 40);
};
