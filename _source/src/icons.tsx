import React from 'react';

type IconProps = { size?: number; className?: string };

function S({ size = 24, className, children }: IconProps & { children: React.ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
            focusable="false"
        >
            {children}
        </svg>
    );
}

export const BookIcon = (p: IconProps) => (
    <S {...p}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v13a1.6 1.6 0 0 0-1.6-1.6H4Z" /><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v13a1.6 1.6 0 0 1 1.6-1.6H20Z" /></S>
);

export const ChartIcon = (p: IconProps) => (
    <S {...p}><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></S>
);

export const UsersIcon = (p: IconProps) => (
    <S {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0" /><path d="M16 5.6a3 3 0 0 1 0 5.8" /><path d="M17.5 14.5a5 5 0 0 1 3 4.5" /></S>
);

export const PlayIcon = (p: IconProps) => (
    <S {...p}><path d="M8 5.5v13l11-6.5Z" /></S>
);

export const CheckIcon = (p: IconProps) => (
    <S {...p}><path d="M4.5 12.5 9.5 17.5 19.5 6.5" /></S>
);

export const CloseIcon = (p: IconProps) => (
    <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>
);

export const StarIcon = (p: IconProps) => (
    <S {...p}><path d="m12 3.6 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8Z" /></S>
);

export const TrophyIcon = (p: IconProps) => (
    <S {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0Z" /><path d="M8 5H5.5a2.5 2.5 0 0 0 2.5 5" /><path d="M16 5h2.5a2.5 2.5 0 0 1-2.5 5" /><path d="M12 13v4" /><path d="M8.5 20h7" /><path d="M10 17h4l.5 3h-5Z" /></S>
);

export const FlameIcon = (p: IconProps) => (
    <S {...p}><path d="M12 3c3.5 4 5.5 6.3 5.5 9.3A5.5 5.5 0 0 1 12 18a5.5 5.5 0 0 1-5.5-5.7C6.5 9.3 8.5 7 12 3Z" /><path d="M12 18a2.4 2.4 0 0 0 2.4-2.5c0-1.3-1-2.4-2.4-4-1.4 1.6-2.4 2.7-2.4 4A2.4 2.4 0 0 0 12 18Z" /></S>
);

export const SoundOnIcon = (p: IconProps) => (
    <S {...p}><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z" /><path d="M16 9a4.5 4.5 0 0 1 0 6" /><path d="M18.5 6.5a8 8 0 0 1 0 11" /></S>
);

export const SoundOffIcon = (p: IconProps) => (
    <S {...p}><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z" /><path d="m16.5 9.5 5 5" /><path d="m21.5 9.5-5 5" /></S>
);

export const ArrowRightIcon = (p: IconProps) => (
    <S {...p}><path d="M20 12H4" /><path d="m10 6-6 6 6 6" /></S>
);

export const ArrowLeftIcon = (p: IconProps) => (
    <S {...p}><path d="M4 12h16" /><path d="m14 6 6 6-6 6" /></S>
);

export const CopyIcon = (p: IconProps) => (
    <S {...p}><rect x="8.5" y="8.5" width="12" height="12" rx="2.5" /><path d="M15.5 5.5A2 2 0 0 0 13.5 3.5h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" /></S>
);

export const WhatsappIcon = (p: IconProps) => (
    <S {...p}><path d="M20 11.6a8 8 0 0 1-11.9 7L4 20l1.5-4A8 8 0 1 1 20 11.6Z" /><path d="M9 9.2c0 3 2.3 5.3 5.2 5.3.6 0 1.2-.5 1.2-1.1l-1.7-.9-.9.9a4.6 4.6 0 0 1-2-2l.9-.9-.9-1.7c-.6 0-1.1.6-1.1 1.2Z" /></S>
);

export const PrinterIcon = (p: IconProps) => (
    <S {...p}><path d="M7 9V4h10v5" /><rect x="4" y="9" width="16" height="7" rx="2" /><path d="M7 16h10v4H7z" /></S>
);

export const MedalIcon = (p: IconProps) => (
    <S {...p}><circle cx="12" cy="9" r="5" /><path d="M9.2 13.4 8 21l4-2.4 4 2.4-1.2-7.6" /></S>
);

export const SparkleIcon = (p: IconProps) => (
    <S {...p}><path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z" /><path d="m18.5 15 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" /></S>
);

export const LockIcon = (p: IconProps) => (
    <S {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></S>
);

export const PlusIcon = (p: IconProps) => (
    <S {...p}><path d="M12 5v14M5 12h14" /></S>
);

export const ClockIcon = (p: IconProps) => (
    <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></S>
);

export const TargetIcon = (p: IconProps) => (
    <S {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /></S>
);

export const RefreshIcon = (p: IconProps) => (
    <S {...p}><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v4.5h-4.5" /></S>
);

export const CertificateIcon = (p: IconProps) => (
    <S {...p}><path d="M6 3.5h9L19 7.5v13H6Z" /><path d="M14.5 3.5V8H19" /><path d="M9 16.5h6" /><path d="M9 12.5h3" /><circle cx="15.5" cy="14" r="1.6" /></S>
);

export const LightbulbIcon = (p: IconProps) => (
    <S {...p}><path d="M9.5 17.5a6 6 0 1 1 5 0" /><path d="M9.5 20.5h5" /><path d="M10.5 17.5v3h3v-3" /></S>
);

export const UserIcon = (p: IconProps) => (
    <S {...p}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></S>
);

export const SendIcon = (p: IconProps) => (
    <S {...p}><path d="M20.5 3.5 3.8 10.2l6.6 2.9 2.9 6.6Z" /><path d="m10.4 13.1 4.4-4.4" /></S>
);

export const DownloadIcon = (p: IconProps) => (
    <S {...p}>
        <path d="M12 4v10" />
        <path d="M8 11l4 4 4-4" />
        <path d="M5 19h14" />
    </S>
);
