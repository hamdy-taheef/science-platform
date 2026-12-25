// بديل مبسّط لمكتبة المنصة الأصلية — نفس الأسماء والواجهات، بدون أي اعتماد على سيرفر.
// الراوتر شغال بالـhash (#/student) عشان يشتغل من أي دومين على جيت هاب من غير أي إعداد سيرفر.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

type RouterValue = { path: string; navigate: (to: string) => void };
const RouterCtx = createContext<RouterValue>({ path: '/', navigate: () => {} });

const readPath = () => {
    const h = window.location.hash.replace(/^#/, '');
    return h || '/';
};

export function FileRouter({ children }: { children: React.ReactNode }) {
    const [path, setPath] = useState(readPath);
    useEffect(() => {
        const on = () => setPath(readPath());
        window.addEventListener('hashchange', on);
        return () => window.removeEventListener('hashchange', on);
    }, []);
    const navigate = useCallback((to: string) => {
        if (readPath() === to) return;
        window.location.hash = to;
        window.scrollTo(0, 0);
    }, []);
    return <RouterCtx.Provider value={{ path, navigate }}>{children}</RouterCtx.Provider>;
}

export function useNavigate() {
    const { navigate } = useContext(RouterCtx);
    return navigate;
}

export function Link({ to, className, children, ...rest }: any) {
    const { navigate } = useContext(RouterCtx);
    return (
        <a
            href={`#${to}`}
            className={className}
            onClick={e => {
                e.preventDefault();
                navigate(to);
            }}
            {...rest}
        >
            {children}
        </a>
    );
}

export function NavLink({ to, end, children }: any) {
    const { path, navigate } = useContext(RouterCtx);
    const active = end ? path === to : path === to || path.startsWith(`${to}/`);
    return (
        <a
            href={`#${to}`}
            className={active ? 'is-active' : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={e => {
                e.preventDefault();
                navigate(to);
            }}
        >
            {children}
        </a>
    );
}

export function Route(_props: any) {
    return null;
}

export function Routes({ children }: any) {
    const { path } = useContext(RouterCtx);
    const list = React.Children.toArray(children) as any[];
    const hit = list.find(c => c && c.props && c.props.path === path);
    return hit ? hit.props.element : null;
}

export function useLocalState<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(() => {
        try {
            const raw = window.localStorage.getItem(key);
            return raw ? (JSON.parse(raw) as T) : initial;
        } catch {
            return initial;
        }
    });
    const set = useCallback(
        (next: T) => {
            setValue(next);
            try {
                window.localStorage.setItem(key, JSON.stringify(next));
            } catch {
                /* التخزين مقفول في المتصفح — بنكمل في الذاكرة */
            }
        },
        [key],
    );
    return [value, set] as const;
}

export function Header({ title, fact, intro }: any) {
    return (
        <header className="ui-header">
            {fact ? <p className="ui-fact">{fact}</p> : null}
            <h1 className="ui-title">{title}</h1>
            {intro ? <p className="ui-intro">{intro}</p> : null}
        </header>
    );
}

export function Group({ label, heading, children }: any) {
    return (
        <section className="ui-group">
            {label ? <p className={heading ? 'ui-group-label is-heading' : 'ui-group-label'}>{label}</p> : null}
            {children}
        </section>
    );
}

export function Caption({ children }: any) {
    return <p className="ui-caption">{children}</p>;
}

export function Callout({ title, tone = 'note', children }: any) {
    return (
        <div className={`ui-callout is-${tone}`}>
            {title ? <p className="ui-callout-title">{title}</p> : null}
            <div className="ui-callout-body">{children}</div>
        </div>
    );
}

export function TextField({ label, value, onChange, ...rest }: any) {
    return (
        <label className="ui-field">
            <span className="ui-field-label">{label}</span>
            <input className="ui-input" value={value} onChange={e => onChange(e.target.value)} {...rest} />
        </label>
    );
}

export function ChoiceRow({ label, options, value, onChange }: any) {
    return (
        <div className="ui-choice">
            {label ? <p className="ui-group-label">{label}</p> : null}
            <div className="ui-choice-row" role="group" aria-label={label}>
                {options.map((o: any) => (
                    <button
                        key={o.value}
                        type="button"
                        className={o.value === value ? 'ui-chip is-on' : 'ui-chip'}
                        aria-pressed={o.value === value}
                        onClick={() => onChange(o.value)}
                    >
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

export function FileButton({ children, variant = 'primary', compact, onClick, ...rest }: any) {
    return (
        <button
            type="button"
            className={compact ? 'file-button is-compact' : 'file-button'}
            data-variant={variant}
            onClick={onClick}
            {...rest}
        >
            {children}
        </button>
    );
}

export function FileCard({ children, ...rest }: any) {
    return (
        <main className="file-card" {...rest}>
            {children}
        </main>
    );
}

export function Closing({ children }: any) {
    return <footer className="ui-closing">{children}</footer>;
}

export function CopyButton({ text, label = 'انسخ' }: any) {
    const [done, setDone] = useState(false);
    return (
        <button
            type="button"
            className="file-button is-compact"
            data-variant="ghost"
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(text);
                    setDone(true);
                    window.setTimeout(() => setDone(false), 1600);
                } catch {
                    /* النسخ مش متاح — المستخدم يقدر يحدد النص وينسخه بنفسه */
                }
            }}
        >
            {done ? 'اتنسخت' : label}
        </button>
    );
}

export function TextLink({ href, children, ...rest }: any) {
    return (
        <a className="ui-textlink" href={href} target="_blank" rel="noopener noreferrer" {...rest}>
            {children}
        </a>
    );
}
