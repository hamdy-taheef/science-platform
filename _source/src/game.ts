export type Attempt = { lessonId: string; score: number; total: number; at: string; weak: string[] };

export const LEVELS = [
    { level: 1, name: 'مبتدئ', floor: 0 },
    { level: 2, name: 'نشيط', floor: 100 },
    { level: 3, name: 'متقدّم', floor: 250 },
    { level: 4, name: 'متميّز', floor: 450 },
    { level: 5, name: 'بطل', floor: 700 },
    { level: 6, name: 'أسطورة', floor: 1000 },
];

export function bestByLesson(attempts: Attempt[]) {
    const map = new Map<string, Attempt>();
    for (const a of attempts) {
        const prev = map.get(a.lessonId);
        if (!prev || a.score / a.total > prev.score / prev.total) map.set(a.lessonId, a);
    }
    return map;
}

export function xpOf(attempts: Attempt[]) {
    let xp = 0;
    bestByLesson(attempts).forEach(a => {
        const pct = a.score / a.total;
        xp += a.score * 10;
        if (pct >= 0.7) xp += 20;
    });
    return xp;
}

export function levelInfo(xp: number) {
    let current = LEVELS[0];
    for (const l of LEVELS) if (xp >= l.floor) current = l;
    const next = LEVELS.find(l => l.floor > current.floor) ?? null;
    const span = next ? next.floor - current.floor : 1;
    const into = xp - current.floor;
    return {
        level: current.level,
        name: current.name,
        xp,
        nextAt: next ? next.floor : null,
        toNext: next ? next.floor - xp : 0,
        pct: next ? Math.min(100, Math.round((into / span) * 100)) : 100,
    };
}

export const CERTIFICATE_PCT = 80;

export function earnedCertificate(attempts: Attempt[], lessonId: string) {
    const best = bestByLesson(attempts).get(lessonId);
    if (!best) return null;
    const pct = Math.round((best.score / best.total) * 100);
    return pct >= CERTIFICATE_PCT ? { ...best, pct } : null;
}

export function certificates(attempts: Attempt[]) {
    const out: { lessonId: string; score: number; total: number; pct: number; at: string }[] = [];
    bestByLesson(attempts).forEach((a, id) => {
        const pct = Math.round((a.score / a.total) * 100);
        if (pct >= CERTIFICATE_PCT) out.push({ lessonId: id, score: a.score, total: a.total, pct, at: a.at });
    });
    return out;
}

export const WRONG_LINES = [
    'قريب أوي… اقرأ السؤال تاني وركّز في الكلمة اللي بتغيّر المعنى.',
    'غلطة صغيرة، متزعلش. بص على الشرح وحاول في اللي بعده.',
    'خد نفسك، الإجابة الصح مكتوبة تحت. كمّل وانت أقوى.',
    'ده سؤال بيخدع كتير من الطلبة. اقرأه بالراحة وجاوب اللي بعده.',
];
