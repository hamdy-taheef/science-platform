// التحقق من كود التفعيل — محليًا بالكامل، من غير سيرفر ومن غير إنترنت.
// المرحلة التجريبية: كود واحد للكل، بيتكتب مرة واحدة على الجهاز وبيفتح كل الدروس.

export const FREE_LESSON_ID = 'l1';

/** الكود اللي بيتكتب في وصف الفيديوهات وعلى الصفحة */
export const PUBLIC_CODE = 'HMDY-FREE-2026';

/** المقبول بعد التنظيف: بالشكل الكامل أو من غير السنة */
const ACCEPTED = ['HMDYFREE2026', 'HMDYFREE'];

/** يشيل المسافات والشرطات ويكبّر الحروف — عشان الكود يتحط بأي شكل. */
export function normalizeCode(raw: string): string {
    return (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatCode(norm: string): string {
    if (norm === 'HMDYFREE2026') return PUBLIC_CODE;
    if (norm === 'HMDYFREE') return 'HMDY-FREE';
    return norm;
}

export type CodeCheck = 'ok' | 'short' | 'wrong';

export function checkCode(raw: string): CodeCheck {
    const norm = normalizeCode(raw);
    if (ACCEPTED.indexOf(norm) !== -1) return 'ok';
    if (norm.length < 8) return 'short';
    return 'wrong';
}
