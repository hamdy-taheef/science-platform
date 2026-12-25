/* شهادة الإنجاز كصورة PNG — ترسم كـ SVG ثم تتحول لصورة على الجهاز نفسه.
   مفيش سيرفر ولا مكتبة خارجية: المتصفح هو اللي بيرسم العربي صح. */

export type CertData = {
    name: string;
    title: string;
    pct: number;
    score: number;
    total: number;
    date: string;
};

const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FONT = "'Noto Kufi Arabic','Noto Sans Arabic','Segoe UI',Tahoma,sans-serif";

export function certificateSvg(d: CertData): string {
    const W = 1200;
    const H = 850;
    const corner = (x: number, y: number) =>
        `<g stroke="#c9ab6a" stroke-width="2" fill="none">
            <path d="M${x} ${y + 34} V${y} H${x + 34}" />
            <circle cx="${x + 52}" cy="${y + 52}" r="4" fill="#c9ab6a" stroke="none" />
         </g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="rtl">
  <rect width="${W}" height="${H}" fill="#fdf9f0"/>
  <rect x="26" y="26" width="${W - 52}" height="${H - 52}" rx="20" fill="none" stroke="#7a5a1e" stroke-width="3"/>
  <rect x="42" y="42" width="${W - 84}" height="${H - 84}" rx="14" fill="none" stroke="#dcc79a" stroke-width="1.5"/>
  ${corner(60, 60)}${corner(W - 60, 60)}${corner(60, H - 60)}${corner(W - 60, H - 60)}

  <text x="${W / 2}" y="126" text-anchor="middle" font-family="${FONT}" font-size="24" fill="#8a6a2a">منصة العلوم · أ. حمدي تحيف</text>

  <g transform="translate(${W / 2} 196)">
    <path d="M-14 30 L-19 64 L-6 56 L0 66 L6 56 L19 64 L14 30 Z" fill="#c9a24a"/>
    <circle r="46" fill="#f7e9c8" stroke="#7a5a1e" stroke-width="3"/>
    <circle r="36" fill="none" stroke="#c9ab6a" stroke-width="1.5"/>
    <path d="M0 -22 L6.5 -7 L22 -7 L9.5 3 L14 19 L0 9.5 L-14 19 L-9.5 3 L-22 -7 L-6.5 -7 Z" fill="#7a5a1e"/>
  </g>

  <text x="${W / 2}" y="292" text-anchor="middle" font-family="${FONT}" font-size="62" font-weight="700" fill="#2b2118">شهادة إنجاز</text>
  <text x="${W / 2}" y="348" text-anchor="middle" font-family="${FONT}" font-size="24" fill="#6b5a45">تُمنح هذه الشهادة إلى</text>

  <text x="${W / 2}" y="426" text-anchor="middle" font-family="${FONT}" font-size="56" font-weight="700" fill="#7a5a1e">${esc(d.name)}</text>
  <line x1="${W / 2 - 250}" y1="452" x2="${W / 2 + 250}" y2="452" stroke="#dcc79a" stroke-width="2"/>

  <text x="${W / 2}" y="506" text-anchor="middle" font-family="${FONT}" font-size="24" fill="#6b5a45">لإتمامه درس</text>
  <text x="${W / 2}" y="560" text-anchor="middle" font-family="${FONT}" font-size="38" font-weight="700" fill="#2b2118">${esc(d.title)}</text>
  <text x="${W / 2}" y="612" text-anchor="middle" font-family="${FONT}" font-size="28" fill="#6b5a45">بنتيجة ${d.pct}% — ${d.score} من ${d.total}</text>

  <line x1="150" y1="712" x2="410" y2="712" stroke="#c9ab6a" stroke-width="1.5"/>
  <text x="280" y="744" text-anchor="middle" font-family="${FONT}" font-size="22" fill="#6b5a45">${esc(d.date)}</text>

  <line x1="${W - 410}" y1="712" x2="${W - 150}" y2="712" stroke="#c9ab6a" stroke-width="1.5"/>
  <text x="${W - 280}" y="744" text-anchor="middle" font-family="${FONT}" font-size="22" fill="#6b5a45">أ. حمدي تحيف</text>
</svg>`;
}

function svgToBlob(svg: string, scale = 2): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1200 * scale;
            canvas.height = 850 * scale;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                reject(new Error('canvas'));
                return;
            }
            ctx.fillStyle = '#fdf9f0';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(scale, scale);
            ctx.drawImage(img, 0, 0);
            canvas.toBlob(b => (b ? resolve(b) : reject(new Error('blob'))), 'image/png');
        };
        img.onerror = () => reject(new Error('svg'));
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
}

const fileName = (d: CertData) => `شهادة-${d.name}-${d.title}.png`.replace(/[\\/:*?"<>|]+/g, '-');

export async function downloadCertificate(d: CertData): Promise<void> {
    const blob = await svgToBlob(certificateSvg(d));
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(d);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** بيرجع true لو الصورة اتبعتت من خلال مشاركة الموبايل، و false لو المتصفح مش بيدعمها. */
export async function shareCertificate(d: CertData): Promise<boolean> {
    const nav = navigator as Navigator & { canShare?: (data: unknown) => boolean };
    if (!nav.share || !nav.canShare) return false;
    const blob = await svgToBlob(certificateSvg(d));
    const file = new File([blob], fileName(d), { type: 'image/png' });
    if (!nav.canShare({ files: [file] })) return false;
    try {
        await nav.share({
            files: [file],
            text: `مبروك ${d.name}! شهادة إنجاز في درس «${d.title}» بنتيجة ${d.pct}%.`,
        });
        return true;
    } catch {
        return false;
    }
}
