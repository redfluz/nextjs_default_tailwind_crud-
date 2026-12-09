"use client";
import { useEffect, useRef, useState } from 'react';
import { Link, router } from '../lib/inertia-compat';
import {
    Activity,
    BookOpen,
    KeyRound,
    LayoutList,
    LayoutDashboard,
    Link2,
    LogOut,
    LucideIcon,
    MessageCircle,
    ShieldCheck,
    SlidersHorizontal,
    X,
} from 'lucide-react';


import { useAuthUser, useMessageNotifications, useNav, useRoles } from './auth';


const ICON_MAP: Record<string, LucideIcon> = {
    'layout-dashboard': LayoutDashboard,
    'layout-list': LayoutList,
    'shield-check': ShieldCheck,
    'key-round': KeyRound,
    'book-open': BookOpen,
    'sliders-horizontal': SlidersHorizontal,
    'link-2': Link2,
    activity: Activity,
};

function NavIcon({ name }: { name: string }) {
    const Icon = ICON_MAP[name] ?? LayoutList;
    return <Icon size={16} aria-hidden="true" />;
}

export function Nav() {
    const user = useAuthUser();
    const roles = useRoles();
    const nav = useNav();
    const { unreadCount, messages } = useMessageNotifications();
    const [showUnreadMessages, setShowUnreadMessages] = useState(false);
    const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);
    const messagesButtonRef = useRef<HTMLButtonElement>(null);
    const url = typeof window === 'undefined' ? '/' : window.location.pathname;

    useEffect(() => {
        if (!showUnreadMessages) return;
        const updatePosition = () => {
            const rect = messagesButtonRef.current?.getBoundingClientRect();
            if (!rect) return;
            const width = Math.min(416, window.innerWidth - 16);
            const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8));
            setDropdownPos({ top: rect.bottom + 8, left, width });
        };
        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
        };
    }, [showUnreadMessages]);

    useEffect(() => {
        if (unreadCount === 0) setShowUnreadMessages(false);
    }, [unreadCount]);


    return (
        <>
        <header className="bg-white border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                <nav className="flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap" aria-label="Main">
                    <Link
                        href="/dashboard"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition ease-in-out duration-150 ${
                            url === '/dashboard' || url.startsWith('/dashboard/')
                                ? 'bg-gray-100 text-gray-900'
                                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                    >
                        <LayoutDashboard size={16} aria-hidden="true" />
                        Dashboard
                    </Link>
                    {nav
                        .filter((page) => page.route_path !== '/messages' && page.route_path !== '/dashboard')
                        .map((page) => {
                            const active = url === page.route_path || url.startsWith(page.route_path + '/');
                            return (
                                <Link
                                    key={page.route_path}
                                    href={page.route_path}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition ease-in-out duration-150 ${
                                        active
                                            ? 'bg-gray-100 text-gray-900'
                                            : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                                    }`}
                                >
                                    <NavIcon name={page.icon} />
                                    {page.name}
                                </Link>
                            );
                        })}
                    <div className="relative">
                        <button
                            ref={messagesButtonRef}
                            type="button"
                            onClick={() => unreadCount > 0 ? setShowUnreadMessages((open) => !open) : router.visit('/messages')}
                            aria-expanded={showUnreadMessages}
                            aria-controls="unread-message-list"
                            title={unreadCount > 0 ? `${unreadCount} unread message${unreadCount === 1 ? '' : 's'}; open unread message list` : 'Messages'}
                            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition ease-in-out duration-150 ${
                                url.startsWith('/messages') || showUnreadMessages
                                    ? 'bg-gray-100 text-gray-900'
                                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                            }`}
                        >
                            <MessageCircle size={16} aria-hidden="true" />
                            Messages
                            {unreadCount > 0 && (
                                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </button>
                        {showUnreadMessages && unreadCount > 0 && dropdownPos && (
                            <div id="unread-message-list" style={{ position: 'fixed', top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }} className="z-50 overflow-hidden rounded-lg border border-gray-200 bg-white text-left shadow-xl">
                                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                                    <div>
                                        <h2 className="text-sm font-semibold text-gray-900">Unread messages</h2>
                                        <p className="text-xs text-gray-500">Choose a message to open it in the conversation.</p>
                                    </div>
                                    <button type="button" onClick={() => setShowUnreadMessages(false)} aria-label="Close unread message list" className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                                        <X size={16} aria-hidden="true" />
                                    </button>
                                </div>
                                {messages.length > 0 ? (
                                    <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
                                        {messages.map((message) => (
                                            <li key={message.messageId}>
                                                <Link href={`/messages/${message.senderId}?message=${message.messageId}`} onClick={() => setShowUnreadMessages(false)} className="block px-4 py-3 hover:bg-gray-50">
                                                    <span className="flex items-center justify-between gap-3">
                                                        <span className="truncate text-sm font-medium text-gray-900">{message.senderName}</span>
                                                        <time dateTime={message.createdAt} className="shrink-0 text-xs text-gray-400">{new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
                                                    </span>
                                                    <span className="mt-1 block truncate text-sm text-gray-600">{message.preview}</span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="px-4 py-5 text-sm text-gray-500">Loading unread messages…</p>
                                )}
                                {unreadCount > messages.length && messages.length > 0 && (
                                    <p className="border-t border-gray-100 px-4 py-2 text-xs text-gray-500">Showing the latest {messages.length} of {unreadCount} unread messages.</p>
                                )}
                                <Link href="/messages" onClick={() => setShowUnreadMessages(false)} className="block border-t border-gray-100 px-4 py-3 text-sm font-medium text-red-600 hover:bg-gray-50">
                                    Open inbox
                                </Link>
                            </div>
                        )}
                    </div>
                </nav>

                <div className="flex items-center justify-end gap-2 sm:gap-3">
                    {roles.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 sm:gap-1.5 sm:px-2 py-1 rounded-full bg-red-50 text-red-700 text-[10px] sm:text-xs font-medium uppercase tracking-wider">
                            <ShieldCheck size={13} aria-hidden="true" />
                            {roles.join(', ')}
                        </span>
                    )}

                    <Link
                        href="/profile"
                        title="Edit profile"
                        className={`max-w-24 sm:max-w-none text-sm truncate ${url.startsWith('/profile') ? 'text-gray-900 font-medium' : 'text-gray-600 hover:text-gray-900'}`}
                    >
                        {user?.name}
                    </Link>

                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="inline-flex shrink-0 items-center gap-1 px-2 sm:gap-1.5 sm:px-3 py-1.5 bg-white border border-gray-300 rounded-md font-semibold text-[10px] sm:text-xs text-gray-700 uppercase tracking-widest hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition ease-in-out duration-150"
                    >
                        <LogOut size={14} aria-hidden="true" />
                        Sign out
                    </button>
                </div>
            </div>
        </header>
        </>
    );
}
