/**
 * Lightweight rule-based bug severity classifier.
 * Infers an initial severity from the user's title, description, and report type
 * so reporters don't have to guess technical severity levels.
 */

const CRITICAL_PATTERNS = [
    /\bcrash(es|ed|ing)?\b/i,
    /\bdata\s*loss\b/i,
    /\blost\s+(all\s+)?(data|trips|expenses)\b/i,
    /\bdeleted?\s+(everything|all|my\s+trip|my\s+account)\b/i,
    /\bblank\s+(screen|page)\b/i,
    /\bwhite\s+screen\b/i,
    /\bcan'?t\s+(log\s*in|sign\s*in|access|open)\b/i,
    /\bunable\s+to\s+(log\s*in|sign\s*in|open|access)\b/i,
    /\block(ed)?\s*out\b/i,
    /\bsecurity\b/i,
    /\bpayment\b/i,
    /\b500\b/,
    /\bfatal\b/i,
    /\bapp\s+(won'?t|doesn'?t|not)\s+(load|open|start)\b/i,
];

const HIGH_PATTERNS = [
    /\bbroken\b/i,
    /\bfail(s|ed|ing)?\b/i,
    /\berror\b/i,
    /\bnot\s+saving\b/i,
    /\bwon'?t\s+save\b/i,
    /\bwrong\s+(total|amount|balance|split|math|calculation|currency)\b/i,
    /\bincorrect\s+(total|amount|balance|split|calculation)\b/i,
    /\bnot\s+working\b/i,
    /\bdoesn'?t\s+work\b/i,
    /\bstuck\b/i,
    /\bfreez(e|es|ing)\b/i,
    /\bduplicate\b/i,
    /\bpermission\s+denied\b/i,
    /\bcannot\s+(add|save|edit|delete|create|invite)\b/i,
    /\bcan'?t\s+(add|save|edit|delete|create|invite)\b/i,
    /\bmissing\s+(trip|expense|data|button)\b/i,
];

const LOW_PATTERNS = [
    /\btypo\b/i,
    /\bspelling\b/i,
    /\balign(ment)?\b/i,
    /\bspacing\b/i,
    /\bcolor\b/i,
    /\bfont\b/i,
    /\bicon\b/i,
    /\bcosmetic\b/i,
    /\bminor\b/i,
    /\bsuggestion\b/i,
    /\bfeature\s+request\b/i,
    /\bwould\s+be\s+nice\b/i,
    /\bdark\s+mode\b/i,
    /\bpadding\b/i,
];

export const suggestBugSeverity = (title = '', description = '', category = 'bug') => {
    const text = `${title} ${description}`.trim();

    if (category === 'feature') {
        return { severity: 'low', reason: 'Feature request' };
    }
    if (!text) {
        return { severity: 'medium', reason: 'Default (insufficient details)' };
    }

    const criticalHit = CRITICAL_PATTERNS.find((re) => re.test(text));
    if (criticalHit) {
        return { severity: 'critical', reason: 'Detected outage / access / data-loss keywords' };
    }

    const highHit = HIGH_PATTERNS.find((re) => re.test(text));
    if (highHit) {
        return { severity: 'high', reason: 'Detected broken functionality or calculation error' };
    }

    const lowHit = LOW_PATTERNS.find((re) => re.test(text));
    if (lowHit || category === 'ux') {
        return { severity: 'low', reason: category === 'ux' ? 'UX / visual polish report' : 'Detected minor / cosmetic keywords' };
    }

    return { severity: 'medium', reason: 'Standard bug report (no critical keywords detected)' };
};
