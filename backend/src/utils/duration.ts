const UNIT_TO_MS: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
};

export function parseDurationToMs(duration: string): number {
    const match = /^(\d+)(s|m|h|d)$/.exec(duration.trim());
    if(!match){
        throw new Error(
            `Invalid duration string "${duration}". Expected format like "30m", "12h", "30d".`
            );
        }
    const [, amountStr, unit] = match;
    return Number(amountStr) * UNIT_TO_MS[unit];
    }