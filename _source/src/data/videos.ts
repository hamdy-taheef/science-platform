// لينكات فيديوهات الشرح لكل درس (يوتيوب) — الدرس اللي مالوش لينك بيفضل مكان الفيديو الفاضي
export type VideoRef = { id: string; note?: string };

export const VIDEOS: Record<string, VideoRef[]> = {
    l1: [{ id: '5laDUOXBu30' }],
    l2: [{ id: 'VupgvZaDVVQ' }],
    l3: [{ id: '-U6iBM0qwRM' }],
    l4: [{ id: 'vbPxe5qejMY' }],
    l5: [{ id: 'GOcNHVqqdoY' }],
    l6: [{ id: 'qBONYFw0hZk' }],
    // الدرس السابع بيغطي الوراثة + الانتخاب، فالفيديوهين ورا بعض
    l7: [
        { id: 'RwQJP9Dc6Dc', note: 'الجزء الأول: الوراثة وتنوع الصفات' },
        { id: 'J2HsR-uD-K0', note: 'الجزء التاني: الانتخاب الطبيعي والانتخاب الصناعي' },
    ],
    l8: [{ id: 'hYiVKol26XE' }],
    l9: [{ id: 'DHICcgmDO6o' }],
};
