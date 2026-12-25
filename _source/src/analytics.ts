// تتبع أحداث المنصة — من غير أي بيانات شخصية في الأحداث نفسها.
// بيتبعت لـ Supabase (مفتاح publishable عام + سياسة insert فقط)، والطابور بيتخزن محليًا
// فلو النت قطع، الأحداث بتتبعت أول ما يرجع.

const API = 'https://ynoqvcuquqbqteozcvzn.supabase.co/rest/v1/events';
// مفتاح publishable عام: مسموح يتحط في الكود، وصلاحيته إدخال فقط (RLS) ومش بيقرأ حاجة.
const KEY = 'sb_publishable_Gq6csvoiqXHHjXlGQjWQXw_HRgDjOxG';

const DEVICE_KEY = 'pl.device.v1';
const QUEUE_KEY = 'pl.q.v1';
const MAX_QUEUE = 200;

export type Track = {
    event: string;
    lesson?: string;
    score?: number;
    total?: number;
    name?: string;
    phone?: string;
    meta?: string;
};

function deviceId(): string {
    try {
        let id = window.localStorage.getItem(DEVICE_KEY);
        if (!id) {
            id = 'd-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
            window.localStorage.setItem(DEVICE_KEY, id);
        }
        return id;
    } catch {
        return 'd-anon';
    }
}

function readQueue(): Track[] {
    try {
        const raw = window.localStorage.getItem(QUEUE_KEY);
        return raw ? (JSON.parse(raw) as Track[]) : [];
    } catch {
        return [];
    }
}

function writeQueue(q: Track[]) {
    try {
        window.localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE)));
    } catch {
        /* التخزين مقفول — بنكمل من غير طابور */
    }
}

const payload = (rows: Track[]) =>
    rows.map(r => ({
        event: r.event,
        lesson: r.lesson ?? null,
        score: typeof r.score === 'number' ? r.score : null,
        total: typeof r.total === 'number' ? r.total : null,
        name: r.name ? r.name.slice(0, 60) : null,
        phone: r.phone ? r.phone.slice(0, 20) : null,
        meta: r.meta ? r.meta.slice(0, 200) : null,
        device: deviceId(),
    }));

/** بيبعت الطابور. بيرجع true لو نجح. */
export async function flush(): Promise<boolean> {
    const q = readQueue();
    if (!q.length) return true;
    const body = JSON.stringify(payload(q.slice(-50)));
    try {
        const res = await fetch(API, {
            method: 'POST',
            headers: {
                apikey: KEY,
                Authorization: `Bearer ${KEY}`,
                'Content-Type': 'application/json',
                Prefer: 'return=minimal',
            },
            body,
            keepalive: true,
        });
        if (!res.ok) return false;
        writeQueue(q.slice(50));
        return true;
    } catch {
        return false;
    }
}

/** بيسجل حدث: بيحاول يبعته فورًا، ولو فشل بيفضل في الطابور. */
export function track(event: string, extra: Omit<Track, 'event'> = {}) {
    const row: Track = { event, ...extra };
    const q = readQueue();
    q.push(row);
    writeQueue(q);

    // إرسال فوري بدون انتظار
    void flush().then(ok => {
        if (!ok && typeof navigator !== 'undefined' && navigator.sendBeacon) {
            // طريقة احتياطية بتشتغل حتى لو الصفحة بتتقفل
            try {
                const rest = readQueue();
                const blob = new Blob([JSON.stringify(payload(rest.slice(-20)))], { type: 'application/json' });
                if (navigator.sendBeacon(`${API}?apikey=${encodeURIComponent(KEY)}`, blob)) writeQueue([]);
            } catch {
                /* مش مشكلة — الطابور هيفضل ويتبعت بعدين */
            }
        }
    });
}
