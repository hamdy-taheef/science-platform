import React, { useEffect, useMemo, useState } from 'react';
import {
    Callout,
    Caption,
    ChoiceRow,
    Closing,
    CopyButton,
    FileButton,
    FileCard,
    Group,
    Header,
    Link,
    NavLink,
    Route,
    Routes,
    TextField,
    TextLink,
    useLocalState,
    useNavigate,
} from '@instinct/files';
import { LESSONS, type Lesson, type Q } from './data/lessons';
import { FREE_LESSON_ID, PUBLIC_CODE, checkCode, formatCode, normalizeCode } from './activation';
import { flush, track } from './analytics';
import { VIDEOS } from './data/videos';
import { SOUNDS } from './data/sounds';
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    BookIcon,
    CertificateIcon,
    ChartIcon,
    CheckIcon,
    ClockIcon,
    CloseIcon,
    CopyIcon,
    FlameIcon,
    LightbulbIcon,
    LockIcon,
    MedalIcon,
    PlayIcon,
    PlusIcon,
    PrinterIcon,
    DownloadIcon,
    RefreshIcon,
    SoundOffIcon,
    SendIcon,
    SoundOnIcon,
    SparkleIcon,
    StarIcon,
    TargetIcon,
    TrophyIcon,
    UserIcon,
    UsersIcon,
} from './icons';
import {
    CERTIFICATE_PCT,
    LEVELS,
    WRONG_LINES,
    bestByLesson,
    certificates,
    earnedCertificate,
    levelInfo,
    xpOf,
    type Attempt,
} from './game';
import { downloadCertificate, shareCertificate, type CertData } from './certificateImage';

/* ---------- الأنواع ---------- */

type Student = { name: string; phone: string; grade: string; at: string };
type CustomLesson = { id: string; title: string; unit: string; video: string };
type State = { student: Student | null; attempts: Attempt[]; custom: CustomLesson[]; sound: boolean };
type Access = { activated: boolean; trial: boolean; at: string | null; code: string | null };
const NO_ACCESS: Access = { activated: false, trial: false, at: null, code: null };

const QUIZ_SIZE = 12;
// كل جولة بتسحب ١٢ سؤال عشوائي من بنك الدرس — البنك كبير والاختبار يفضل ١٠–١٥ سؤال
function sampleQuiz(bank: Q[]): Q[] {
    const copy = [...bank];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(QUIZ_SIZE, copy.length));
}

const EMPTY: State = { student: null, attempts: [], custom: [], sound: true };
const GRADES = ['الصف الثالث الإعدادي', 'الصف الثاني الإعدادي', 'الصف الأول الإعدادي'];

const DAY = 86400000;
const NOW = Date.now();
const iso = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString();
const first = (name: string) => name.split(' ')[0];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const arDate = (d: Date | number) => {
    const x = new Date(d);
    return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
};

const DEMO_STUDENTS: { id: string; name: string; grade: string; attempts: Attempt[] }[] = [
    {
        id: 'd1', name: 'أحمد محمود', grade: 'الصف الثالث الإعدادي',
        attempts: [
            { lessonId: 'l1', score: 12, total: 14, at: iso(1), weak: ['الأكسدة والاختزال'] },
            { lessonId: 'l2', score: 9, total: 12, at: iso(2), weak: ['التلوث ومعالجته'] },
            { lessonId: 'l3', score: 7, total: 12, at: iso(4), weak: ['القلب والدم'] },
        ],
    },
    {
        id: 'd2', name: 'مريم سيد', grade: 'الصف الثالث الإعدادي',
        attempts: [
            { lessonId: 'l1', score: 14, total: 14, at: iso(1), weak: [] },
            { lessonId: 'l2', score: 12, total: 12, at: iso(3), weak: [] },
        ],
    },
    {
        id: 'd3', name: 'يوسف عبد الله', grade: 'الصف الثالث الإعدادي',
        attempts: [{ lessonId: 'l1', score: 6, total: 14, at: iso(11), weak: ['الإحلال والترسيب', 'احتراق الفلزات'] }],
    },
    {
        id: 'd4', name: 'سلمى إبراهيم', grade: 'الصف الثالث الإعدادي',
        attempts: [{ lessonId: 'l1', score: 8, total: 14, at: iso(9), weak: ['نشاط الفلزات'] }],
    },
];

const DEMO_VIEWER: State = {
    student: { name: 'محمد أحمد', phone: '01012345678', grade: 'الصف الثالث الإعدادي', at: iso(9) },
    attempts: [
        { lessonId: 'l1', score: 12, total: 14, at: iso(1), weak: ['الأكسدة والاختزال'] },
        { lessonId: 'l2', score: 8, total: 12, at: iso(2), weak: ['التلوث ومعالجته'] },
    ],
    custom: [],
    sound: true,
};

/* ---------- حسابات ---------- */

function stats(attempts: Attempt[]) {
    const best = bestByLesson(attempts);
    const solved = attempts.reduce((sum, a) => sum + a.total, 0);
    const ratios = attempts.map(a => a.score / a.total);
    const avg = ratios.length ? Math.round((ratios.reduce((sum, r) => sum + r, 0) / ratios.length) * 100) : null;
    const entries = [...best.entries()].map(([id, a]) => ({ id, pct: Math.round((a.score / a.total) * 100) }));
    const weakest = entries.length ? entries.reduce((min, e) => (e.pct < min.pct ? e : min)) : null;
    return { done: best.size, solved, avg, weakest, best };
}

const weekAttempts = (attempts: Attempt[]) => attempts.filter(a => new Date(a.at).getTime() >= NOW - 7 * DAY);

function lessonTitle(id: string, custom: CustomLesson[]) {
    return LESSONS.find(x => x.id === id)?.title ?? custom.find(c => c.id === id)?.title ?? 'درس';
}

function nextFriday() {
    const d = new Date(NOW);
    const diff = (5 - d.getDay() + 7) % 7;
    return arDate(NOW + diff * DAY).split(' ').slice(0, 2).join(' ');
}

function reportText(name: string, attempts: Attempt[], custom: CustomLesson[]) {
    const week = weekAttempts(attempts);
    const s = stats(week);
    const lessons = [...bestByLesson(week).keys()].map(id => lessonTitle(id, custom)).join('، ');
    const weak = s.weakest ? lessonTitle(s.weakest.id, custom) : null;
    return [
        `أهلاً، تقرير ${name} في العلوم — الجمعة ${nextFriday()}`,
        lessons ? `الدروس اللي خلصها: ${lessons}` : 'لسه ما بدأش دروس الأسبوع ده',
        `عدد الأسئلة اللي حلها: ${s.solved}`,
        `متوسط الدرجات: ${s.avg ?? 0}%`,
        weak ? `أضعف درس: ${weak}` : 'مفيش درس ضعيف واضح',
        'لو حابب نراجع الحاجات دي مع بعض، قولّي وأنا أظبطله خطة.',
        'أ. حمدي',
    ].join('\n');
}

function useSound(enabled: boolean) {
    return (kind: 'correct' | 'wrong' | 'levelup') => {
        if (!enabled) return;
        try {
            const audio = new Audio(SOUNDS[kind]);
            audio.volume = kind === 'wrong' ? 0.35 : 0.45;
            void audio.play();
        } catch {
            /* الصوت مش متاح على الجهاز */
        }
    };
}

/* ---------- عناصر ---------- */

function IconTile({ tone, children }: { tone: 'mint' | 'gold' | 'sky' | 'lilac' | 'rose'; children: React.ReactNode }) {
    return <span className={`pl-tile is-${tone}`}>{children}</span>;
}

function StatTile({ icon, label, value, note, tone }: { icon: React.ReactNode; label: string; value: string; note?: string; tone: 'mint' | 'gold' | 'sky' | 'lilac' | 'rose' }) {
    return (
        <div className="pl-stat">
            <IconTile tone={tone}>{icon}</IconTile>
            <div className="pl-stat-body">
                <span className="pl-stat-label">{label}</span>
                <span className={`pl-stat-value${value.length > 10 ? ' is-long' : ''}`}>{value}</span>
                {note ? <span className="pl-stat-note">{note}</span> : null}
            </div>
        </div>
    );
}

function Chip({ children, tone = 'quiet' }: { children: React.ReactNode; tone?: 'quiet' | 'ok' | 'warn' | 'bad' }) {
    return <span className={`pl-chip is-${tone}`}>{children}</span>;
}

function XpBar({ xp }: { xp: number }) {
    const l = levelInfo(xp);
    return (
        <div className="pl-xp">
            <div className="pl-xp-top">
                <span className="pl-xp-level"><TrophyIcon size={18} /> المستوى {l.level} · {l.name}</span>
                <span className="pl-xp-count">{l.xp} XP</span>
            </div>
            <div className="pl-xp-track">
                <span className="pl-xp-fill" style={{ width: `${l.pct}%` }} />
            </div>
            <p className="pl-xp-note">
                {l.nextAt === null ? 'وصلت لأعلى مستوى 🏆' : `فاضل ${l.toNext} XP توصل للمستوى ${l.level + 1}`}
            </p>
        </div>
    );
}

function ScoreRing({ pct, size = 132 }: { pct: number; size?: number }) {
    const r = (size - 14) / 2;
    const c = 2 * Math.PI * r;
    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="pl-ring" aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ds-fg5)" strokeWidth={12} />
            <circle
                cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={pct >= 50 ? 'var(--ds-teal)' : 'var(--ds-red)'}
                strokeWidth={12} strokeLinecap="round"
                strokeDasharray={`${(pct / 100) * c} ${c}`}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="pl-ring-text">{pct}%</text>
        </svg>
    );
}

/* ---------- التسجيل ---------- */

function Signup({ onDone, trial }: { onDone: (s: Student) => void; trial?: boolean }) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [grade, setGrade] = useState(GRADES[0]);
    const [error, setError] = useState('');
    const ready = name.trim().length > 1 && phone.replace(/\D/g, '').length >= 11;

    return (
        <div className="pl-screen">
            <Header
                title="أهلاً بيك في منصة العلوم"
                fact="التسجيل في دقيقة"
                intro="اكتب اسمك ورقم تليفونك واختار صفك. رقم التليفون هو حسابك، مفيش باسورد تتعب فيه."
            />
            {trial ? (
                <Callout title="الدرس الأول مفتوح مجانًا" tone="note">
                    سجّل اسمك ورقمك وابدأ درس «أنواع التفاعلات الكيميائية» كامل — فيديو وملخص واختبار — من غير كود. باقي الدروس بتفتح بكود التفعيل.
                </Callout>
            ) : null}
            <Group label="بيانات الطالب" heading>
                <div className="pl-form">
                    <TextField label="اسم الطالب" value={name} onChange={setName} />
                    <TextField label="رقم التليفون (اللي عليه واتساب)" value={phone} onChange={setPhone} />
                    <ChoiceRow label="الصف" options={GRADES.map(g => ({ value: g, label: g }))} value={grade} onChange={setGrade} />
                    {error ? <p className="pl-error" role="status">{error}</p> : null}
                    <FileButton
                        variant="primary"
                        onClick={() => {
                            if (!ready) { setError('اكتب الاسم ورقم تليفون صحيح (11 رقم)'); return; }
                            setError('');
                            onDone({ name: name.trim(), phone: phone.trim(), grade, at: new Date().toISOString() });
                        }}
                    >
                        يلا نبدأ
                    </FileButton>
                    <Caption>البيانات بتتسجل على الجهاز ده بس في النسخة التجريبية، ومفيش رسائل بتتبعت لوحدها.</Caption>
                    <Link className="file-button is-compact" data-variant="ghost" to="/student">
                        شوف صفحة طالب مسجل (بيانات تجريبية)
                    </Link>
                </div>
            </Group>

            <Group label="إيه الحقيقي وإيه اللي لسه تجريبي" heading>
                <div className="pl-real">
                    <div className="pl-real-col">
                        <p className="pl-real-title"><CheckIcon size={16} /> حقيقي في النسخة دي</p>
                        <ul>
                            <li>343 سؤال في 9 دروس، كل سؤال بمصدره (صفحة الكتاب) وبتفسيره وموضوعه.</li>
                            <li>فيديوهات الشرح مركّبة على الدروس التسعة، بتتفرج عليها من صفحة الدرس.</li>
                            <li>التصحيح الفوري، الدرجة، وأضعف موضوع في الدرس.</li>
                            <li>المستويات والنقاط وشريط التقدّم.</li>
                            <li>الشهادة كصورة PNG تتحفظ على الجهاز.</li>
                            <li>تقرير ولي الأمر ورسالة الواتساب الجاهزة.</li>
                        </ul>
                    </div>
                    <div className="pl-real-col is-mock">
                        <p className="pl-real-title"><ClockIcon size={16} /> لسه تجريبي</p>
                        <ul>
                            <li>نقاط الملخص حقيقية من الكتاب، لكن ملف الـPDF لسه مش موجود.</li>
                            <li>أسماء الطلبة في تقرير ولي الأمر ولوحة المدرس تجريبية؛ اللي بيسجل بنفسه هو الحقيقي.</li>
                            <li>الإرسال على واتساب بيفتح واتساب برسالة أو صورة جاهزة، مش بيبعت لوحده.</li>
                            <li>مفيش سيرفر ولا حسابات: البيانات على الجهاز ده بس.</li>
                            <li>التفعيل بكود واحد في المرحلة التجريبية: HMDY-FREE-2026 بيفتح كل الدروس، من غير دفع.</li>
                            <li>إحصائيات مجهولة لأستاذ حمدي: فتح المنصة، فتح درس، تفعيل، اختبار — من غير أي بيانات شخصية إلا لو كتبت اسمك ورقمك بنفسك.</li>
                        </ul>
                    </div>
                </div>
            </Group>
        </div>
    );
}

/* ---------- تفعيل الحساب بكود ---------- */

function ActivationGate({ access, setAccess }: { access: Access; setAccess: (a: Access) => void }) {
    const navigate = useNavigate();
    const [code, setCode] = useState('');
    const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [sent, setSent] = useState(false);
    const norm = normalizeCode(code);

    if (access.activated) {
        return (
            <div className="pl-screen pl-activate">
                <Header
                    title="المنصة اتفعّلت"
                    fact="تمام"
                    intro="كل الدروس التسعة فتحت على الجهاز ده، ومش هيتطلب منك الكود تاني."
                />
                <Group label="اللي فتح معاك" heading>
                    <ul className="pl-points">
                        <li>٩ دروس كاملة — فيديو الشرح وملخص صفحة لكل درس.</li>
                        <li>٣٤٣ سؤال بتصحيح فوري وسبب لكل إجابة، وأضعف موضوع في كل درس.</li>
                        <li>شهادة لكل درس، تطبعها أو تبعتها لولي أمرك على واتساب.</li>
                        <li>تقرير ولي الأمر الأسبوعي ورسالة الواتساب الجاهزة.</li>
                    </ul>
                </Group>
                <Group label="تحب أستاذ حمدي يعرف إنك فعّلت؟" heading>
                    {sent ? (
                        <Callout title="تم" tone="note">
                            شكراً يا {name.trim() || 'بطل'} — البيانات وصلت. تقدر تكمل عادي.
                        </Callout>
                    ) : (
                        <div className="pl-form">
                            <TextField label="اسم الطالب (اختياري)" value={name} onChange={setName} />
                            <TextField label="رقم الموبايل (اختياري)" value={phone} onChange={setPhone} />
                            <div className="pl-row-actions">
                                <FileButton
                                    onClick={() => {
                                        track('student_info', { name: name.trim(), phone: phone.trim() });
                                        setSent(true);
                                    }}
                                >
                                    ابعت
                                </FileButton>
                                <FileButton variant="ghost" compact onClick={() => setSent(true)}>تخطي</FileButton>
                            </div>
                            <Caption>اختياري خالص — لو كتبتهم بيوصلوا لأستاذ حمدي مع إحصائيات المنصة. تقدر تعدي وتكمل من غيرهم.</Caption>
                        </div>
                    )}
                </Group>
                <Group label="يلا نبدأ" heading>
                    <div className="pl-form">
                        <FileButton onClick={() => navigate('/')}>ادخل على دروسك</FileButton>
                        <Caption>
                            {access.code ? `الكود ${access.code} — ` : ''}
                            {access.at ? `اتفعّل يوم ${arDate(access.at)}. ` : ''}
                            متسجل على الجهاز ده. لو غيّرت الموبايل أو مسحت بيانات المتصفح، اكتب الكود تاني.
                        </Caption>
                    </div>
                </Group>
            </div>
        );
    }

    const submit = () => {
        const res = checkCode(norm);
        if (res !== 'ok') track('activate_fail', { meta: res });
        if (res === 'short') {
            setMsg({ tone: 'bad', text: 'الكود مش كامل — اكتبه زي ما هو في وصف الفيديوهات: HMDY-FREE-2026' });
            return;
        }
        if (res === 'wrong') {
            setMsg({ tone: 'bad', text: 'الكود مش صح. كود المرحلة التجريبية هو HMDY-FREE-2026 — اكتبه زي ما هو.' });
            return;
        }
        setAccess({ ...access, activated: true, at: new Date().toISOString(), code: formatCode(norm) });
        track('activate_ok');
        navigate('/activate');
    };

    return (
        <div className="pl-screen pl-activate">
            <Header
                title="منصة العلوم — الصف الثالث الإعدادي"
                fact="المرحلة التجريبية"
                intro="٩ دروس · ٣٤٣ سؤال بتصحيح فوري وسبب لكل إجابة · ملخص صفحة لكل درس · شهادة تطبعها أو تبعتها لولي أمرك."
            />

            <Group label="عندك كود تفعيل؟" heading>
                <div className="pl-form">
                    <TextField
                        label="كود التفعيل"
                        value={code}
                        onChange={(v: string) => { setCode(v); setMsg(null); }}
                        placeholder={PUBLIC_CODE}
                        dir="ltr"
                        autoComplete="off"
                        spellCheck={false}
                        onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') submit(); }}
                    />
                    {msg ? <p className="pl-error" role="status">{msg.text}</p> : null}
                    <FileButton onClick={submit}>فعّل المنصة</FileButton>
                    <div className="pl-code-hint">
                        <bdi dir="ltr">{PUBLIC_CODE}</bdi>
                        <CopyButton text={PUBLIC_CODE} label="انسخ الكود" />
                    </div>
                    <Caption>
                        المرحلة التجريبية مجانية — الكود موجود في وصف الفيديوهات وعلى الصفحة. بيتكتب مرة واحدة، وبعدها مش هيتطلب تاني.
                    </Caption>
                    {access.trial ? (
                        <Link className="file-button is-compact" data-variant="ghost" to="/">ارجع للدروس</Link>
                    ) : null}
                </div>
            </Group>

            <Group label="أو جرّب الأول" heading>
                <div className="pl-form">
                    <FileButton
                        variant="secondary"
                        onClick={() => { setAccess({ ...access, trial: true }); track('trial_start'); navigate('/'); }}
                    >
                        جرّب درس مجاني
                    </FileButton>
                    <Caption>
                        الدرس الأول «أنواع التفاعلات الكيميائية» مفتوح مجانًا: فيديو الشرح والملخص والاختبار كاملين، من غير كود.
                    </Caption>
                </div>
            </Group>
        </div>
    );
}

function LockedNotice({ title }: { title: string }) {
    const free = LESSONS.find(l => l.id === FREE_LESSON_ID);
    return (
        <div className="pl-screen pl-locked">
            <Header
                title="الدرس ده مقفول"
                fact="بكود التفعيل"
                intro={`درس «${title}» بيفتح بعد ما تفعّل المنصة بكود من أستاذ حمدي.`}
            />
            <Group label="عندك كود؟" heading>
                <div className="pl-form">
                    <Link className="file-button" data-variant="primary" to="/activate"><LockIcon size={18} /> اكتب كود التفعيل</Link>
                    <Caption>المرحلة التجريبية مجانية — الكود {PUBLIC_CODE} موجود في وصف الفيديوهات وعلى الصفحة.</Caption>
                </div>
            </Group>
            <Group label="أو جرّب مجانًا" heading>
                <div className="pl-form">
                    <Link className="file-button" data-variant="secondary" to={`/quiz/${FREE_LESSON_ID}`}>
                        ابدأ الدرس الأول مجانًا
                    </Link>
                    {free ? (
                        <Caption>{free.title} · {free.questions.length} سؤال · فيديو الشرح والملخص — من غير كود.</Caption>
                    ) : null}
                    <Link className="file-button is-compact" data-variant="ghost" to="/">ارجع للدروس</Link>
                </div>
            </Group>
        </div>
    );
}

function StudentHome({ state, setState, unlocked, activated }: { state: State; setState: (s: State) => void; unlocked: (id: string) => boolean; activated: boolean }) {
    const [open, setOpen] = useState<string | null>(null);
    const all = useMemo(
        () => [
            ...LESSONS.map(l => ({ id: l.id, title: l.title, unit: l.unit, minutes: l.minutes, count: l.questions.length, points: l.points })),
            ...state.custom.map(c => ({ id: c.id, title: c.title, unit: c.unit, minutes: 0, count: 0, points: [] as string[] })),
        ],
        [state.custom],
    );
    const s = stats(state.attempts);
    const xp = xpOf(state.attempts);
    const lvl = levelInfo(xp);
    const weakLesson = s.weakest ? all.find(l => l.id === s.weakest?.id) : undefined;
    const certs = certificates(state.attempts);
    const play = useSound(state.sound);

    return (
        <div className="pl-screen">
            <header className="pl-top">
                <div className="pl-id">
                    <span className="pl-avatar"><UserIcon size={22} /></span>
                    <div>
                        <p className="pl-hi">إزيك يا {first(state.student?.name ?? 'بطل')}</p>
                        <p className="pl-grade">{state.student?.grade ?? GRADES[0]}</p>
                    </div>
                </div>
                <button
                    type="button"
                    className="pl-icon-btn"
                    aria-pressed={state.sound}
                    aria-label={state.sound ? 'اقفل الصوت' : 'شغّل الصوت'}
                    onClick={() => { setState({ ...state, sound: !state.sound }); if (!state.sound) play('correct'); }}
                >
                    {state.sound ? <SoundOnIcon size={20} /> : <SoundOffIcon size={20} />}
                </button>
            </header>

            <XpBar xp={xp} />

            <div className="pl-stats">
                <StatTile tone="mint" icon={<BookIcon size={20} />} label="دروس خلصتها" value={`${s.done} من ${all.length}`} />
                <StatTile tone="gold" icon={<StarIcon size={20} />} label="متوسط درجاتك" value={s.avg === null ? '—' : `${s.avg}%`} />
                <StatTile tone="sky" icon={<TargetIcon size={20} />} label="أسئلة حليتها" value={String(s.solved)} />
                <StatTile tone="rose" icon={<FlameIcon size={20} />} label="أضعف درس" value={weakLesson ? weakLesson.title : 'لسه بدري'} note={s.weakest ? `${s.weakest.pct}%` : undefined} />
            </div>

            {weakLesson && s.weakest ? (
                <Callout title="نصيحة الأسبوع" tone="note">
                    أضعف درس عندك دلوقتي «{weakLesson.title}» بنسبة {s.weakest.pct}%. راجع ملخصه وحلّه تاني، الدرجة الأعلى هي اللي بتتحسب.
                </Callout>
            ) : null}

            <Group label={`دروس ${state.student?.grade ?? GRADES[0]}`} heading>
                <div className="pl-lessons">
                    {all.map((lesson, i) => {
                        const best = s.best.get(lesson.id);
                        const pct = best ? Math.round((best.score / best.total) * 100) : null;
                        const isOpen = open === lesson.id;
                        const cert = earnedCertificate(state.attempts, lesson.id);
                        if (!unlocked(lesson.id)) {
                            return (
                                <article className="pl-lesson is-locked" key={lesson.id}>
                                    <div className="pl-lesson-head">
                                        <IconTile tone="lilac"><LockIcon size={20} /></IconTile>
                                        <div className="pl-lesson-titlewrap">
                                            <p className="pl-lesson-unit">{lesson.unit}</p>
                                            <h3 className="pl-lesson-title">{lesson.title}</h3>
                                        </div>
                                        <Chip>مقفول</Chip>
                                    </div>
                                    <p className="pl-lesson-meta">
                                        {lesson.count ? `${lesson.count} سؤال · فيديو الشرح · ملخص الدرس` : 'درس جديد'} — بيفتح بكود التفعيل
                                    </p>
                                    <div className="pl-lesson-actions">
                                        <Link className="pl-btn is-primary" to="/activate"><LockIcon size={18} /> فعّل بكود</Link>
                                    </div>
                                </article>
                            );
                        }
                        return (
                            <article className="pl-lesson" key={lesson.id}>
                                <div className="pl-lesson-head">
                                    <IconTile tone={i % 2 === 0 ? 'mint' : 'lilac'}>
                                        {pct === null ? <BookIcon size={20} /> : <CheckIcon size={20} />}
                                    </IconTile>
                                    <div className="pl-lesson-titlewrap">
                                        <p className="pl-lesson-unit">{lesson.unit}</p>
                                        <h3 className="pl-lesson-title">{lesson.title}</h3>
                                    </div>
                                    {pct === null
                                        ? <Chip>لسه ما بدأتش</Chip>
                                        : <Chip tone={pct >= 70 ? 'ok' : pct >= 50 ? 'warn' : 'bad'}>{best!.score} من {best!.total}</Chip>}
                                </div>
                                <p className="pl-lesson-meta">
                                    {lesson.id === FREE_LESSON_ID && !activated ? 'مفتوح مجانًا · ' : ''}
                                    {lesson.count
                                        ? `${lesson.count} سؤال · ${(VIDEOS[lesson.id] ?? []).length ? 'فيديو الشرح' : 'فيديو قريب'} · ${lesson.count * 10 + 20} XP`
                                        : 'درس جديد · الأسئلة هتتضاف'}
                                </p>
                                {pct !== null ? (
                                    <div className="pl-lesson-progress">
                                        <span className="pl-track"><span className={`pl-track-fill ${pct >= 50 ? '' : 'is-red'}`} style={{ width: `${pct}%` }} /></span>
                                        <span className="pl-lesson-pct">{pct}%</span>
                                    </div>
                                ) : null}
                                <div className="pl-lesson-actions">
                                    <button
                                        type="button"
                                        className="pl-btn is-ghost"
                                        onClick={() => {
                                            if (!isOpen) track('lesson_open', { lesson: lesson.id });
                                            setOpen(isOpen ? null : lesson.id);
                                        }}
                                    >
                                        <PlayIcon size={18} /> {isOpen ? 'اقفل' : 'الفيديو والملخص'}
                                    </button>
                                    {lesson.count ? (
                                        <Link className="pl-btn is-primary" to={`/quiz/${lesson.id}`}>
                                            {pct === null ? 'ابدأ الاختبار' : 'جولة تانية'} <ArrowLeftIcon size={18} />
                                        </Link>
                                    ) : (
                                        <span className="pl-btn is-disabled"><LockIcon size={18} /> الاختبار قريب</span>
                                    )}
                                    {cert ? (
                                        <Link className="pl-btn is-gold" to="/certificate">
                                            <MedalIcon size={18} /> شهادتك
                                        </Link>
                                    ) : null}
                                </div>
                                {isOpen ? (
                                    <div className="pl-lesson-open">
                                        <div className="pl-video">
                                            {(VIDEOS[lesson.id] ?? []).length ? (
                                                <>
                                                    {(VIDEOS[lesson.id] ?? []).map((vid, vi) => (
                                                        <a
                                                            className="pl-video-card"
                                                            key={vid.id}
                                                            href={`https://www.youtube.com/watch?v=${vid.id}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            aria-label={`اتفرج على ${vid.note ?? 'فيديو الشرح'} — ${lesson.title}`}
                                                            onClick={() => track('lesson_read', { lesson: lesson.id })}
                                                        >
                                                            <img
                                                                className="pl-video-thumb"
                                                                src={`https://i.ytimg.com/vi/${vid.id}/hqdefault.jpg`}
                                                                alt=""
                                                                loading="lazy"
                                                                referrerPolicy="no-referrer"
                                                                onError={e => { e.currentTarget.style.visibility = 'hidden'; }}
                                                            />
                                                            <span className="pl-video-overlay"><span className="pl-play"><PlayIcon size={26} /></span></span>
                                                            <span className="pl-video-cta">
                                                                {vid.note ? `${vid.note} · دوس يتفرج على يوتيوب` : 'اتفرج على فيديو الشرح على يوتيوب'}
                                                            </span>
                                                        </a>
                                                    ))}
                                                    <p className="pl-video-line">
                                                        فيديو الشرح {(VIDEOS[lesson.id] ?? []).length > 1 ? '— اتفرج عليهم بالترتيب' : 'من شرح الدرس'}
                                                    </p>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="pl-video-frame" aria-hidden="true"><span className="pl-play"><PlayIcon size={26} /></span></div>
                                                    <p className="pl-video-line">فيديو الشرح</p>
                                                    <Caption>فيديو درس «{lesson.title}» لسه مش متحدد. هنحطه هنا أول ما يوصل.</Caption>
                                                </>
                                            )}
                                        </div>
                                        {lesson.points.length ? (
                                            <div className="pl-summary">
                                                <p className="pl-summary-label">ملخص الدرس في صفحة</p>
                                                <ul className="pl-points">
                                                    {lesson.points.map(p => <li key={p}>{p}</li>)}
                                                </ul>
                                                <Caption>ملخص مختصر من محتوى الدرس. ملف الملخص الكامل (PDF) بيتحط هنا.</Caption>
                                            </div>
                                        ) : (
                                            <Caption>ملخص الدرس هيتضاف مع أسئلته.</Caption>
                                        )}
                                    </div>
                                ) : null}
                            </article>
                        );
                    })}
                </div>
            </Group>

            <Group label="شهاداتك" heading>
                {certs.length ? (
                    <div className="pl-shelf">
                        {certs.map(c => (
                            <Link key={c.lessonId} className="pl-cert-card" to="/certificate">
                                <span className="pl-cert-badge"><MedalIcon size={22} /></span>
                                <span className="pl-cert-card-body">
                                    <span className="pl-cert-card-title">{lessonTitle(c.lessonId, state.custom)}</span>
                                    <span className="pl-cert-card-meta">شهادة إنجاز · {c.pct}%</span>
                                </span>
                                <ArrowLeftIcon size={18} />
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="pl-empty-card">
                        <MedalIcon size={26} />
                        <p>خلّص أي درس بـ {CERTIFICATE_PCT}% أو أكتر، وهتستلم شهادتك وتوصل لولي أمرك على طول.</p>
                    </div>
                )}
            </Group>

            <Group label="حسابك">
                <div className="pl-account">
                    <p>{state.student?.name} · {state.student?.phone}</p>
                    <FileButton compact variant="ghost" onClick={() => setState({ ...state, student: null })}>
                        خروج من الحساب
                    </FileButton>
                </div>
            </Group>
        </div>
    );
}

/* ---------- الاختبار ---------- */

function Quiz({ state, setState, lessonId, unlocked }: { state: State; setState: (s: State) => void; lessonId: string; unlocked: boolean }) {
    const lesson: Lesson | undefined = LESSONS.find(l => l.id === lessonId);
    const [idx, setIdx] = useState(0);
    const [picks, setPicks] = useState<(number | null)[]>([]);
    const [done, setDone] = useState(false);
    const [levelUp, setLevelUp] = useState<number | null>(null);
    const [qs, setQs] = useState<Q[]>(() => sampleQuiz(lesson ? lesson.questions : []));
    const play = useSound(state.sound);

    useEffect(() => {
        track('quiz_start', { lesson: lessonId });
    }, [lessonId]);

    useEffect(() => {
        if (!done) return;
        const score = qs.reduce((sum, q, i) => sum + (picks[i] === q.correct ? 1 : 0), 0);
        track('lesson_done', { lesson: lessonId, score, total: qs.length });
    }, [done]);

    if (!lesson) {
        return (
            <div className="pl-screen">
                <Group label="الاختبار">
                    <p>الدرس ده لسه من غير أسئلة.</p>
                    <Link className="file-button is-compact" data-variant="secondary" to="/">ارجع للدروس</Link>
                </Group>
            </div>
        );
    }

    if (!unlocked) return <LockedNotice title={lesson.title} />;

    const total = qs.length;
    const pick = picks[idx] ?? null;
    const reset = () => { setQs(sampleQuiz(lesson.questions)); setIdx(0); setPicks([]); setDone(false); setLevelUp(null); };

    if (done) {
        const score = qs.reduce((sum, q, i) => sum + (picks[i] === q.correct ? 1 : 0), 0);
        const pct = Math.round((score / total) * 100);
        const wrong = qs.filter((q, i) => picks[i] !== q.correct);
        const topics = [...new Set(wrong.map(w => w.topic))];
        const cert = pct >= CERTIFICATE_PCT;
        const xpNow = xpOf(state.attempts);
        const lv = levelInfo(xpNow);
        return (
            <div className="pl-screen">
                {levelUp ? (
                    <div className="pl-levelup" role="status">
                        <SparkleIcon size={22} />
                        <div>
                            <p className="pl-levelup-title">طلعِت مستوى جديد!</p>
                            <p className="pl-levelup-line">بقيت المستوى {levelUp} · {LEVELS.find(l => l.level === levelUp)?.name}</p>
                        </div>
                        <TrophyIcon size={26} />
                    </div>
                ) : null}

                <div className="pl-result">
                    <ScoreRing pct={pct} />
                    <p className="pl-result-score">{score} من {total}</p>
                    <p className="pl-result-line">
                        {pct >= 90 ? 'ممتاز! الدرس ده خلص بدرجة عالية.'
                            : pct >= 70 ? 'حلو جداً، فاضل شوية مراجعة صغيرة.'
                                : pct >= 50 ? 'تمام، بس محتاج تراجع الحاجات اللي تحت.'
                                    : 'متقلقش، راجع الملخص وحل تاني.'}
                    </p>
                    <div className="pl-xp-earned"><StarIcon size={16} /> <bdi dir="ltr">+{score * 10 + (pct >= 70 ? 20 : 0)} XP</bdi> في الجولة دي</div>
                </div>

                <XpBar xp={xpNow} />

                {cert ? (
                    <div className="pl-cert-earned">
                        <span className="pl-cert-badge is-big"><MedalIcon size={30} /></span>
                        <div>
                            <p className="pl-cert-earned-title">مبروك! شهادة إنجاز جاهزة</p>
                            <p className="pl-cert-earned-line">الشهادة بتوصل لولي أمرك على واتساب كصورة، وتفضل محفوظة في حسابك.</p>
                        </div>
                        <Link className="pl-btn is-gold" to="/certificate">استلم شهادتك</Link>
                        <button
                            type="button"
                            className="pl-btn is-primary"
                            onClick={() => {
                                downloadCertificate({
                                    name: state.student?.name ?? 'محمد أحمد',
                                    title: lesson.title,
                                    pct,
                                    score,
                                    total,
                                    date: arDate(new Date().toISOString()),
                                }).catch(() => undefined);
                            }}
                        >
                            <DownloadIcon size={18} /> نزّلها صورة
                        </button>
                    </div>
                ) : (
                    <div className="pl-locked">
                        <LockIcon size={18} />
                        <p>لازم {CERTIFICATE_PCT}% أو أكتر عشان تستلم شهادة الدرس ده. جرّب جولة تانية.</p>
                    </div>
                )}

                {topics.length ? (
                    <Group label="الحاجات اللي محتاجة مراجعة" heading>
                        <div className="pl-tags">
                            {topics.map(t => <span className="pl-tag" key={t}>{t}</span>)}
                        </div>
                        <Caption>راجع النقط دي في ملخص الدرس قبل ما تلعب جولة تانية.</Caption>
                    </Group>
                ) : (
                    <Callout title="مفيش غلط" tone="note">جاوبت كل الأسئلة صح. جرّب الدرس اللي بعده.</Callout>
                )}

                {wrong.length ? (
                    <Group label="راجع إجاباتك" heading>
                        <ol className="pl-review">
                            {wrong.map(w => (
                                <li key={w.id}>
                                    <p className="pl-review-q">{w.q}</p>
                                    <p className="pl-review-a"><CheckIcon size={16} /> {w.options[w.correct]}</p>
                                    <p className="pl-review-why">{w.why}</p>
                                </li>
                            ))}
                        </ol>
                    </Group>
                ) : null}

                <div className="pl-row-actions">
                    <button type="button" className="pl-btn is-primary" onClick={reset}><RefreshIcon size={18} /> جولة تانية</button>
                    <Link className="pl-btn is-ghost" to="/">ارجع للدروس</Link>
                </div>
            </div>
        );
    }

    const q = qs[idx];

    const choose = (i: number) => {
        if (pick !== null) return;
        const next = [...picks];
        next[idx] = i;
        setPicks(next);
        play(i === q.correct ? 'correct' : 'wrong');
    };

    const goNext = () => {
        if (idx + 1 >= total) {
            const score = qs.reduce((sum, question, i) => sum + (picks[i] === question.correct ? 1 : 0), 0);
            const wrongTopics = [...new Set(qs.filter((question, i) => picks[i] !== question.correct).map(w => w.topic))];
            const before = levelInfo(xpOf(state.attempts)).level;
            const after = levelInfo(xpOf([...state.attempts, { lessonId: lesson.id, score, total, at: new Date().toISOString(), weak: wrongTopics }])).level;
            setState({
                ...state,
                attempts: [...state.attempts, { lessonId: lesson.id, score, total, at: new Date().toISOString(), weak: wrongTopics }],
            });
            if (after > before) { setLevelUp(after); play('levelup'); }
            setDone(true);
            return;
        }
        setIdx(idx + 1);
    };

    return (
        <div className="pl-screen">
            <div className="pl-quiz-top">
                <Link className="pl-quiz-back" to="/"><ArrowRightIcon size={18} /> الدروس</Link>
                <p className="pl-quiz-lesson">{lesson.title}</p>
                <p className="pl-quiz-count">سؤال {idx + 1} من {total}</p>
            </div>
            <div className="pl-dots" aria-hidden="true">
                {qs.map((_, i) => (
                    <span key={i} className={`pl-dot ${picks[i] !== null && picks[i] !== undefined ? (picks[i] === qs[i].correct ? 'is-ok' : 'is-bad') : i === idx ? 'is-now' : ''}`} />
                ))}
            </div>

            <div className="pl-q-card">
                <div className="pl-q-head">
                    <span className="pl-q-num">سؤال {idx + 1}</span>
                    <span className="pl-q-xp"><StarIcon size={14} /> <bdi dir="ltr">+10 XP</bdi></span>
                </div>
                <h2 className="pl-q">{q.q}</h2>
                <p className="pl-q-src">من الكتاب: {q.src}</p>
            </div>

            <div className="pl-options">
                {q.options.map((opt, i) => {
                    const isPick = pick === i;
                    const isRight = q.correct === i;
                    const optState = pick === null ? 'idle' : isRight ? 'right' : isPick ? 'wrong' : 'muted';
                    return (
                        <button
                            key={opt}
                            type="button"
                            className={`pl-option is-${optState}`}
                            onClick={() => choose(i)}
                            aria-pressed={isPick}
                        >
                            <span className="pl-option-mark">{['أ', 'ب', 'ج', 'د'][i]}</span>
                            <span className="pl-option-text">{opt}</span>
                            {pick !== null && isRight ? <span className="pl-option-icon"><CheckIcon size={18} /></span> : null}
                            {pick !== null && isPick && !isRight ? <span className="pl-option-icon"><CloseIcon size={18} /></span> : null}
                        </button>
                    );
                })}
            </div>

            {pick !== null ? (
                <div className={`pl-why ${pick === q.correct ? 'is-right' : 'is-wrong'}`}>
                    <p className="pl-why-head">
                        {pick === q.correct
                            ? <><CheckIcon size={18} /> إجابة صح</>
                            : <><LightbulbIcon size={18} /> {WRONG_LINES[idx % WRONG_LINES.length]}</>}
                    </p>
                    <p className="pl-why-answer">الإجابة الصح: {q.options[q.correct]}</p>
                    <p className="pl-why-body">{q.why}</p>
                </div>
            ) : null}

            <div className="pl-row-actions">
                {pick !== null
                    ? <button type="button" className="pl-btn is-primary" onClick={goNext}>{idx + 1 >= total ? 'شوف النتيجة' : 'السؤال اللي بعده'} <ArrowLeftIcon size={18} /></button>
                    : <Caption>اختار إجابة من الأربعة.</Caption>}
            </div>
        </div>
    );
}

/* ---------- الشهادة ---------- */

function CertificatePage({ state }: { state: State }) {
    const certs = certificates(state.attempts);
    const [msg, setMsg] = useState('');
    const cert = certs[0];
    const name = state.student?.name ?? 'محمد أحمد';

    if (!cert) {
        return (
            <div className="pl-screen">
                <Group label="الشهادة">
                    <div className="pl-empty-card">
                        <MedalIcon size={28} />
                        <p>لسه مفيش شهادة. خلّص درس بـ {CERTIFICATE_PCT}% أو أكتر والشهادة تظهر هنا.</p>
                    </div>
                    <div className="pl-row-actions">
                        <Link className="pl-btn is-primary" to="/">ارجع للدروس</Link>
                    </div>
                </Group>
            </div>
        );
    }

    const title = lessonTitle(cert.lessonId, state.custom);
    const waText = `مبروك ${name}! ${first(name)} خلّص درس «${title}» في العلوم بنتيجة ${cert.pct}% واستلم شهادة إنجاز من منصة العلوم.`;
    const certData: CertData = {
        name,
        title,
        pct: cert.pct,
        score: cert.score,
        total: cert.total,
        date: arDate(cert.at),
    };
    const saveImage = async () => {
        try {
            await downloadCertificate(certData);
            setMsg('الشهادة اتحفظت على الجهاز كصورة PNG جاهزة للطباعة أو الإرسال.');
        } catch {
            setMsg('المتصفح منع تحميل الصورة. جرّب من متصفح تاني أو اطبع الشهادة.');
        }
    };
    const sendImage = async () => {
        try {
            const sent = await shareCertificate(certData);
            if (sent) {
                setMsg('الشهادة اتبعتت كصورة من خلال مشاركة الموبايل.');
                return;
            }
            await downloadCertificate(certData);
            setMsg('جهازك مش بيدعم المشاركة المباشرة، فالصورة اتحفظت. ابعتها لولي الأمر من واتساب بالصورة.');
        } catch {
            setMsg('معرفناش نجهّز الصورة. جرّب زر التحميل تاني.');
        }
    };

    return (
        <div className="pl-screen">
            <div className="pl-cert">
                <div className="pl-cert-frame">
                    <p className="pl-cert-kicker">منصة العلوم · أ. حمدي تحيف</p>
                    <span className="pl-cert-seal"><MedalIcon size={38} /></span>
                    <h2 className="pl-cert-title">شهادة إنجاز</h2>
                    <p className="pl-cert-line">تُمنح هذه الشهادة إلى</p>
                    <p className="pl-cert-name">{name}</p>
                    <p className="pl-cert-line">لإتمامه درس</p>
                    <p className="pl-cert-lesson">{title}</p>
                    <p className="pl-cert-score">بنتيجة {cert.pct}%، {cert.score} من {cert.total}</p>
                    <div className="pl-cert-foot">
                        <span>{arDate(cert.at)}</span>
                        <span className="pl-cert-sign">أ. حمدي تحيف</span>
                    </div>
                </div>
            </div>

            <div className="pl-row-actions">
                <button type="button" className="pl-btn is-primary" onClick={saveImage}>
                    <DownloadIcon size={18} /> نزّل الشهادة صورة
                </button>
                <button type="button" className="pl-btn is-gold" onClick={sendImage}>
                    <SendIcon size={18} /> ابعتها لولي الأمر كصورة
                </button>
                <button
                    type="button"
                    className="pl-btn is-ghost"
                    onClick={() => {
                        try {
                            window.print();
                            setMsg('لو الطباعة مطلعتش، افتح الشهادة في المتصفح على طول واطبعها من هناك.');
                        } catch {
                            setMsg('الطباعة مش متاحة هنا. افتح الشهادة في المتصفح واطبعها من هناك.');
                        }
                    }}
                >
                    <PrinterIcon size={18} /> اطبع الشهادة
                </button>
                <TextLink href={`https://wa.me/?text=${encodeURIComponent(waText)}`}>
                    <span className="pl-btn is-ghost"><SendIcon size={18} /> ابعتها لولي الأمر</span>
                </TextLink>
            </div>
            {msg ? <Caption>{msg}</Caption> : null}

            <Group label="رسالة ولي الأمر" heading>
                <pre className="pl-wa">{waText}</pre>
                <CopyButton text={waText} label="انسخ الرسالة" />
                <Caption>في النسخة الحقيقية الشهادة بتتبعت لولي الأمر كصورة على واتساب لحظة ما الطالب يستحقها.</Caption>
            </Group>

            {certs.length > 1 ? (
                <Group label="شهادات تانية" heading>
                    <div className="pl-shelf">
                        {certs.slice(1).map(c => (
                            <div className="pl-cert-card" key={c.lessonId}>
                                <span className="pl-cert-badge"><MedalIcon size={22} /></span>
                                <span className="pl-cert-card-body">
                                    <span className="pl-cert-card-title">{lessonTitle(c.lessonId, state.custom)}</span>
                                    <span className="pl-cert-card-meta">شهادة إنجاز · {c.pct}%</span>
                                </span>
                            </div>
                        ))}
                    </div>
                </Group>
            ) : null}
        </div>
    );
}

/* ---------- ولي الأمر ---------- */

function ParentPage({ state }: { state: State }) {
    const children = useMemo(() => {
        const list = DEMO_STUDENTS.map(d => ({ id: d.id, name: d.name, attempts: d.attempts, demo: true }));
        if (state.student) list.unshift({ id: 'me', name: state.student.name, attempts: state.attempts, demo: false });
        return list;
    }, [state]);
    const [who, setWho] = useState(children[0].id);
    const child = children.find(c => c.id === who) ?? children[0];
    const week = weekAttempts(child.attempts);
    const s = stats(week);
    const weakLesson = s.weakest ? lessonTitle(s.weakest.id, state.custom) : null;
    const text = reportText(child.name, child.attempts, state.custom);
    const certs = certificates(child.attempts);
    const xp = xpOf(child.attempts);
    const lvl = levelInfo(xp);

    const days = [6, 5, 4, 3, 2, 1, 0].map(d => {
        const date = new Date(NOW - d * DAY);
        const count = child.attempts.filter(a => new Date(a.at).toDateString() === date.toDateString()).length;
        return { key: date.toISOString(), label: String(date.getDate()), count };
    });
    const maxCount = Math.max(1, ...days.map(d => d.count));

    return (
        <div className="pl-screen">
            <Header
                title="تقرير ولي الأمر"
                fact="آخر 7 أيام"
                intro="ده اللي ابنك عمله في العلوم الأسبوع ده، ومعاه شهاداته ورسالة جاهزة تبعتها للمدرس."
            />

            <ChoiceRow
                label="تقرير مين؟"
                options={children.map(c => ({ value: c.id, label: c.demo ? `${c.name} (تجريبي)` : c.name }))}
                value={who}
                onChange={setWho}
            />

            <div className="pl-stats">
                <StatTile tone="mint" icon={<BookIcon size={20} />} label="دروس خلصها" value={String(new Set(week.map(a => a.lessonId)).size)} note="الأسبوع ده" />
                <StatTile tone="sky" icon={<TargetIcon size={20} />} label="أسئلة حلها" value={String(s.solved)} />
                <StatTile tone="gold" icon={<StarIcon size={20} />} label="متوسط الدرجات" value={s.avg === null ? '—' : `${s.avg}%`} />
                <StatTile tone="rose" icon={<FlameIcon size={20} />} label="أضعف درس" value={weakLesson ?? 'مفيش'} note={s.weakest ? `${s.weakest.pct}%` : undefined} />
            </div>

            <div className="pl-parent-level">
                <TrophyIcon size={18} />
                <span>المستوى {lvl.level} · {lvl.name}</span>
                <span className="pl-parent-xp">{xp} XP</span>
            </div>

            {week.length === 0 ? (
                <Callout title="لسه مفيش نشاط الأسبوع ده" tone="note">
                    أول ما {first(child.name)} يحل اختبار، درجاته ودرسه الأضعف بيظهروا هنا لوحدهم.
                </Callout>
            ) : null}

            <Group label="نشاط الأسبوع" heading>
                <div className="pl-week" aria-hidden="true">
                    {days.map(d => (
                        <div className="pl-week-day" key={d.key}>
                            <div className="pl-week-bar-wrap">
                                <div className="pl-week-bar" style={{ height: `${Math.max(6, (d.count / maxCount) * 100)}%` }} />
                            </div>
                            <span className="pl-week-label">{d.label}</span>
                        </div>
                    ))}
                </div>
                <Caption>كل عمود = اختبار حلّه {first(child.name)} في اليوم ده.</Caption>
            </Group>

            {weakLesson && s.weakest ? (
                <Callout title="اللي محتاج وقفة" tone="note">
                    «{weakLesson}» أضعف درس عند {first(child.name)} بنسبة {s.weakest.pct}%. خليه يراجع ملخصه ويعيد الاختبار، الدرجة الأعلى هي اللي بتتحسب.
                </Callout>
            ) : null}

            <Group label="شهاداته" heading>
                {certs.length ? (
                    <div className="pl-shelf">
                        {certs.map(c => (
                            <Link key={c.lessonId} className="pl-cert-card" to="/certificate">
                                <span className="pl-cert-badge"><MedalIcon size={22} /></span>
                                <span className="pl-cert-card-body">
                                    <span className="pl-cert-card-title">{lessonTitle(c.lessonId, state.custom)}</span>
                                    <span className="pl-cert-card-meta">شهادة إنجاز · {c.pct}% · وصلت على واتساب</span>
                                </span>
                                <ArrowLeftIcon size={18} />
                            </Link>
                        ))}
                    </div>
                ) : (
                    <Caption>لسه مفيش شهادات. الشهادة بتوصل على واتساب لحظة ما الطالب يخلص درس بـ {CERTIFICATE_PCT}% أو أكتر.</Caption>
                )}
            </Group>

            <Group label="درجاته في كل درس" heading>
                <ul className="pl-list">
                    {[...stats(child.attempts).best.entries()].map(([id, a]) => (
                        <li key={id}>
                            <span>{lessonTitle(id, state.custom)}</span>
                            <span className="pl-list-value">{a.score} من {a.total} · {Math.round((a.score / a.total) * 100)}%</span>
                        </li>
                    ))}
                    {stats(child.attempts).best.size === 0 ? <li className="pl-empty">لسه مفيش دروس متسجلة للطالب ده.</li> : null}
                </ul>
            </Group>

            <Group label="رسالة جاهزة للواتساب" heading>
                <pre className="pl-wa">{text}</pre>
                <div className="pl-row-actions">
                    <CopyButton text={text} label="انسخ الرسالة" />
                    <TextLink href={`https://wa.me/?text=${encodeURIComponent(text)}`}>
                        <span className="pl-btn is-ghost"><SendIcon size={18} /> ابعتها واتساب</span>
                    </TextLink>
                </div>
                <Caption>رسالة الجمعة — بتتظبط لوحدها من بيانات الأسبوع.</Caption>
            </Group>
        </div>
    );
}

/* ---------- المدرس ---------- */

function TeacherPage({ state, setState }: { state: State; setState: (s: State) => void }) {
    const [title, setTitle] = useState('');
    const [unit, setUnit] = useState('الوحدة الأولى');
    const [video, setVideo] = useState('');
    const [added, setAdded] = useState('');

    const rows = useMemo(() => {
        const list = DEMO_STUDENTS.map(d => ({ id: d.id, name: d.name, grade: d.grade, attempts: d.attempts, demo: true }));
        if (state.student) list.unshift({ id: 'me', name: state.student.name, grade: state.student.grade, attempts: state.attempts, demo: false });
        return list.map(r => {
            const s = stats(r.attempts);
            const last = r.attempts.reduce((m, a) => Math.max(m, new Date(a.at).getTime()), 0);
            const daysAgo = last ? Math.floor((NOW - last) / DAY) : null;
            return { ...r, done: s.done, solved: s.solved, avg: s.avg, daysAgo, xp: xpOf(r.attempts), lvl: levelInfo(xpOf(r.attempts)) };
        }).sort((a, b) => (b.daysAgo ?? 99) - (a.daysAgo ?? 99));
    }, [state]);

    const stopped = rows.filter(r => r.daysAgo === null || r.daysAgo >= 7);
    const avgAll = rows.length ? Math.round(rows.reduce((sum, r) => sum + (r.avg ?? 0), 0) / rows.length) : 0;

    return (
        <div className="pl-screen">
            <Header
                title="لوحة المدرس"
                fact={`${rows.length} طالب`}
                intro="مين شغال، مين وقف، ودرجات كل واحد. وتقدر تضيف درس جديد يظهر للطلبة على طول."
            />

            <div className="pl-stats">
                <StatTile tone="sky" icon={<UsersIcon size={20} />} label="طلبة على المنصة" value={String(rows.length)} />
                <StatTile tone="gold" icon={<ChartIcon size={20} />} label="متوسط الفصل" value={`${avgAll}%`} />
                <StatTile tone="rose" icon={<ClockIcon size={20} />} label="وقّفوا عن المتابعة" value={String(stopped.length)} note="أكتر من 7 أيام" />
            </div>

            <Group label="الطلبة" heading>
                <div className="pl-students">
                    {rows.map(r => (
                        <div className="pl-student" key={r.id}>
                            <div className="pl-student-top">
                                <span className="pl-avatar is-sm"><UserIcon size={18} /></span>
                                <span className="pl-student-name">
                                    {r.name}
                                    {r.demo ? <span className="pl-demo">تجريبي</span> : null}
                                </span>
                                <Chip tone={r.daysAgo === null || r.daysAgo >= 7 ? 'bad' : r.daysAgo >= 3 ? 'warn' : 'ok'}>
                                    {r.daysAgo === null ? 'ما بدأش' : r.daysAgo === 0 ? 'دخل النهارده' : `قبل ${r.daysAgo} يوم`}
                                </Chip>
                            </div>
                            <p className="pl-student-meta">{r.done} درس · {r.solved} سؤال · مستوى {r.lvl.level} · {r.xp} XP</p>
                            <div className="pl-lesson-progress">
                                <span className="pl-track"><span className={`pl-track-fill ${(r.avg ?? 0) >= 50 ? '' : 'is-red'}`} style={{ width: `${r.avg ?? 0}%` }} /></span>
                                <span className="pl-lesson-pct">{r.avg ?? 0}%</span>
                            </div>
                        </div>
                    ))}
                </div>
            </Group>

            {stopped.length ? (
                <Group label="محتاجين متابعة" heading>
                    <ul className="pl-list">
                        {stopped.map(r => (
                            <li key={r.id}>
                                <span>{r.name}</span>
                                <span className="pl-list-value">{r.daysAgo === null ? 'لسه ما بدأش' : `غايب ${r.daysAgo} يوم`}</span>
                            </li>
                        ))}
                    </ul>
                    <Caption>دول اللي وقفوا عن المتابعة. في النسخة الحقيقية بيتبعتلهم رسالة من هنا.</Caption>
                </Group>
            ) : null}

            <Group label="ضيف درس جديد" heading>
                <div className="pl-form">
                    <TextField label="عنوان الدرس" value={title} onChange={setTitle} />
                    <ChoiceRow
                        label="الوحدة"
                        options={['الوحدة الأولى', 'الوحدة الثانية', 'الوحدة الثالثة', 'الوحدة الرابعة'].map(u => ({ value: u, label: u }))}
                        value={unit}
                        onChange={setUnit}
                    />
                    <TextField label="لينك الفيديو (يوتيوب أو غيره)" value={video} onChange={setVideo} />
                    <button
                        type="button"
                        className="pl-btn is-primary"
                        onClick={() => {
                            if (title.trim().length < 3) { setAdded('اكتب عنوان الدرس الأول'); return; }
                            const id = `c${Date.now()}`;
                            setState({ ...state, custom: [{ id, title: title.trim(), unit, video: video.trim() }, ...state.custom] });
                            setAdded(`الدرس «${title.trim()}» اتضاف وظهر في صفحة الطلبة.`);
                            setTitle('');
                            setVideo('');
                        }}
                    >
                        <PlusIcon size={18} /> ضيف الدرس
                    </button>
                    {added ? <p className="pl-ok" role="status">{added}</p> : null}
                    <Caption>الدرس الجديد بيظهر للطلبة على طول، وبيفضل من غير أسئلة لحد ما تضيفها.</Caption>
                </div>
            </Group>

            <Group label="دروس المنهج" heading>
                <ul className="pl-list">
                    {LESSONS.map(l => (
                        <li key={l.id}>
                            <span>{l.title}</span>
                            <span className="pl-list-value">{l.questions.length} سؤال</span>
                        </li>
                    ))}
                    {state.custom.map(c => (
                        <li key={c.id}>
                            <span>{c.title}</span>
                            <span className="pl-list-value">من غير أسئلة</span>
                        </li>
                    ))}
                </ul>
            </Group>
        </div>
    );
}

/* ---------- الهيكل ---------- */

export function App() {
    const [state, setState] = useLocalState<State>('pl.state.v2', EMPTY);
    const [access, setAccess] = useLocalState<Access>('pl.access.v1', NO_ACCESS);
    const value = state ?? EMPTY;
    const acc = access ?? NO_ACCESS;
    const set = (next: State) => setState(next);
    // الدرس الأول مفتوح مجانًا، والباقي بيفتح بكود التفعيل
    const unlocked = (id: string) => acc.activated || id === FREE_LESSON_ID;

    // إحصائية فتح المنصة مرة واحدة في كل تحميل
    useEffect(() => {
        void flush();
        track('open');
    }, []);

    return (
        <FileCard lang="ar" dir="rtl">
            <nav className="pl-nav" aria-label="أقسام المنصة">
                <NavLink to="/" end><BookIcon size={20} /> دروسي</NavLink>
                <NavLink to="/parent"><ChartIcon size={20} /> التقرير</NavLink>
                <NavLink to="/teacher"><UsersIcon size={20} /> المدرس</NavLink>
            </nav>
            <Routes>
                <Route
                    path="/"
                    element={
                        !acc.activated && !acc.trial
                            ? <ActivationGate access={acc} setAccess={setAccess} />
                            : value.student
                                ? <StudentHome state={value} setState={set} unlocked={unlocked} activated={acc.activated} />
                                : <Signup onDone={student => set({ ...value, student })} trial={!acc.activated} />
                    }
                />
                <Route path="/activate" element={<ActivationGate access={acc} setAccess={setAccess} />} />
                <Route path="/student" element={<StudentHome state={value.student ? value : DEMO_VIEWER} setState={set} unlocked={unlocked} activated={acc.activated} />} />
                {LESSONS.map(l => (
                    <Route key={l.id} path={`/quiz/${l.id}`} element={<Quiz state={value} setState={set} lessonId={l.id} unlocked={unlocked(l.id)} />} />
                ))}
                <Route path="/certificate" element={<CertificatePage state={value.student ? value : DEMO_VIEWER} />} />
                <Route path="/parent" element={<ParentPage state={value} />} />
                <Route path="/teacher" element={<TeacherPage state={value} setState={set} />} />
            </Routes>
            <Closing>المرحلة التجريبية مجانية — كود التفعيل {PUBLIC_CODE} موجود في وصف الفيديوهات وعلى الصفحة. البيانات على الجهاز ده بس.</Closing>
        </FileCard>
    );
}
