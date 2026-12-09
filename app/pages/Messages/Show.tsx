"use client";
import { Head, Link, router } from '../../lib/inertia-compat';
import { ArrowLeft, FileText, Paperclip, Reply, Send, Smile, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useAuthUser } from '../../components/auth';
import { Nav } from '../../components/nav';
import { api } from '../../lib/api';
import { playMessageSound } from '../../lib/message-sound';

interface User {
    id: number;
    name: string;
    email: string;
}

interface Message {
    id: number;
    sender_id: number;
    receiver_id: number;
    parent_id: number | null;
    message: string | null;
    attachment: string | null;
    attachment_type: 'image' | 'document' | null;
    original_name: string | null;
    is_read: boolean;
    created_at: string;
    sender: User | null;
    parent: (Message & { sender: User | null }) | null;
}

interface RecentUser {
    user: User;
    unread_count: number;
    last_message: Message | null;
}

interface Props {
    contact: User;
    messages: Message[];
    recent_users: RecentUser[];
    all_users: User[];
}

function csrfToken(): string {
    return (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ?? '';
}

export default function Show({ contact, messages: initialMessages, recent_users, all_users }: Props) {
    const authUser = useAuthUser();
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [text, setText] = useState('');
    const [attachment, setAttachment] = useState<File | null>(null);
    const [replyTo, setReplyTo] = useState<Message | null>(null);
    const [sending, setSending] = useState(false);
    const [socketConnected, setSocketConnected] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showNewChat, setShowNewChat] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState('');
    const [deleteTarget, setDeleteTarget] = useState<Message | null>(null);
    const [deleteContactTarget, setDeleteContactTarget] = useState<User | null>(null);
    const seenMessageIds = useRef(new Set(initialMessages.map((message) => message.id)));
    const bottomRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const textInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setMessages(initialMessages);
        seenMessageIds.current = new Set(initialMessages.map((message) => message.id));
    }, [initialMessages]);

    const initialMessageId = Math.max(0, ...initialMessages.map((message) => message.id));

    useEffect(() => {
        const configuredURL = process.env.NEXT_PUBLIC_REALTIME_URL;
        const socketURL = configuredURL
            ? new URL(configuredURL)
            : new URL('/ws/messages', `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.hostname}:8081`);
        socketURL.searchParams.set('contact', String(contact.id));
        socketURL.searchParams.set('after', String(initialMessageId));

        let socket: WebSocket | null = null;
        let reconnectTimer = 0;
        let reconnectDelay = 500;
        let closed = false;

        const connect = () => {
            setSocketConnected(false);
            socket = new WebSocket(socketURL);
            socket.addEventListener('open', () => {
                reconnectDelay = 500;
                setSocketConnected(true);
            });
            socket.addEventListener('message', (event) => {
                try {
                    const received = JSON.parse(event.data) as { type?: string; message?: Message & { sender_name?: string } };
                    if (received.type === 'conversation.deleted') {
                        router.visit('/messages');
                        return;
                    }
                    if (received.type !== 'message.created' || !received.message) return;
                    const message = received.message;
                    const incoming: Message = {
                        ...message,
                        sender: { id: message.sender_id, name: message.sender_name ?? '', email: '' },
                        parent: null,
                    };
                    if (seenMessageIds.current.has(incoming.id)) return;
                    seenMessageIds.current.add(incoming.id);
                    if (incoming.sender_id === contact.id) playMessageSound();
                    setMessages((current) => [...current, incoming]);
                } catch {
                    // Ignore malformed frames and keep the active conversation open.
                }
            });
            socket.addEventListener('close', () => {
                setSocketConnected(false);
                if (closed) return;
                reconnectTimer = window.setTimeout(connect, reconnectDelay);
                reconnectDelay = Math.min(reconnectDelay * 2, 10000);
            });
        };

        connect();
        return () => {
            closed = true;
            setSocketConnected(false);
            window.clearTimeout(reconnectTimer);
            socket?.close();
        };
    }, [contact.id, initialMessageId]);

    useEffect(() => {
        if (socketConnected) return;
        let stopped = false;

        const syncMessages = async () => {
            const afterId = Math.max(0, ...seenMessageIds.current);
            try {
                const updates = await api<(Message & { sender_name?: string })[]>(`/api/messages/${contact.id}?after=${afterId}`);
                if (stopped) return;
                const fresh: Message[] = [];
                for (const message of updates) {
                    if (seenMessageIds.current.has(message.id)) continue;
                    seenMessageIds.current.add(message.id);
                    const incoming: Message = {
                        ...message,
                        sender: { id: message.sender_id, name: message.sender_name ?? '', email: '' },
                        parent: null,
                    };
                    fresh.push(incoming);
                    if (incoming.sender_id === contact.id) playMessageSound();
                }
                if (fresh.length > 0) setMessages((current) => [...current, ...fresh]);
            } catch {
                // Realtime is primary; retry through this fallback on the next interval.
            }
        };

        void syncMessages();
        const timer = window.setInterval(() => void syncMessages(), 3000);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, [socketConnected, contact.id]);

    // Scroll to bottom when messages change.
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        const messageId = new URLSearchParams(window.location.search).get('message');
        if (!messageId) return;
        document.getElementById(`message-${messageId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [messages]);

    // Wire up emoji-picker-element's custom event.
    useEffect(() => {
        if (!showEmojiPicker) {
            return;
        }
        let picker: Element | null = null;
        const handleEmojiClick = (event: Event) => {
            const detail = (event as CustomEvent<{ unicode: string }>).detail;
            setText((current) => current + detail.unicode);
            setShowEmojiPicker(false);
            textInputRef.current?.focus();
        };
        void import('emoji-picker-element').then(() => {
            picker = emojiPickerRef.current?.querySelector('emoji-picker') ?? null;
            picker?.addEventListener('emoji-click', handleEmojiClick);
        });
        return () => {
            picker?.removeEventListener('emoji-click', handleEmojiClick);
        };
    }, [showEmojiPicker]);

    // Close emoji picker when clicking outside.
    useEffect(() => {
        if (!showEmojiPicker) {
            return;
        }

        const handleClickOutside = (e: MouseEvent) => {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
                setShowEmojiPicker(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showEmojiPicker]);

    const handleSend = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if ((!text.trim() && !attachment) || sending) {
            return;
        }

        setSending(true);

        try {
            const body = attachment
                ? (() => {
                    const form = new FormData();
                    form.set('message', text.trim());
                    form.set('attachment', attachment);
                    return form;
                })()
                : JSON.stringify({ message: text.trim() });
            const sent = await api<Message & { sender_name?: string }>(`/api/messages/${contact.id}`, {
                method: 'POST',
                body,
            });
            {
                setMessages((prev) => {
                    const incoming = { ...sent, sender: { id: sent.sender_id, name: sent.sender_name ?? authUser?.name ?? '', email: '' }, parent: null };
                    seenMessageIds.current.add(incoming.id);
                    if (prev.some((m) => m.id === incoming.id)) {
                        return prev;
                    }
                    return [...prev, incoming];
                });
                setText('');
                setAttachment(null);
                setReplyTo(null);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            }
        } catch (reason) {
            window.alert(reason instanceof Error ? reason.message : 'Could not send the message.');
        } finally {
            setSending(false);
        }
    };

    const handleDelete = async (message: Message, mode: 'me' | 'everyone') => {
        setDeleteTarget(null);

        await fetch(`/api/messages/${message.id}`, {
            method: 'DELETE',
            headers: {
                'X-CSRF-TOKEN': csrfToken(),
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify({ mode }),
        });

        // Remove immediately for the acting user; Reverb delivers the event to the other side.
        setMessages((prev) => prev.filter((m) => m.id !== message.id));
    };

    const handleStartChat = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (selectedUserId) {
            router.visit(`/messages/${parseInt(selectedUserId)}`);
        }
    };

    const formatTime = (dateStr: string) =>
        new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const formatDate = (dateStr: string) =>
        new Date(dateStr).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

    // Group messages by date.
    const groupedMessages: { date: string; items: Message[] }[] = [];
    messages.forEach((msg) => {
        const date = formatDate(msg.created_at);
        const last = groupedMessages[groupedMessages.length - 1];
        if (last && last.date === date) {
            last.items.push(msg);
        } else {
            groupedMessages.push({ date, items: [msg] });
        }
    });

    return (
        <div className="min-h-screen bg-gray-50">
            <Head title={`Chat — ${contact.name}`} />
            <Nav />

            <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-10">
                <div className="h-[calc(100dvh-8rem)] min-h-[24rem] bg-white shadow overflow-hidden sm:h-[70vh] sm:rounded-lg">
                    <div className="flex h-full min-h-0">
                                       
                        <div className="hidden w-80 border-r border-gray-200 flex-col shrink-0 lg:flex">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                                <span className="font-semibold text-gray-900">Conversations</span>
                                <button
                                    onClick={() => setShowNewChat(true)}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700 transition"
                                >
                                    + New
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto">
                                {recent_users.length === 0 ? (
                                    <p className="p-4 text-sm text-gray-400 text-center">No conversations yet.</p>
                                ) : (
                                    recent_users.map(({ user, unread_count, last_message }) => {
                                        const isActive = user.id === contact.id;
                                        return (
                                            <div
                                                key={user.id}
                                                className={`group/contact flex items-center gap-3 px-4 py-3 border-b border-gray-100 transition ${
                                                    isActive ? 'bg-red-50' : 'hover:bg-gray-50'
                                                }`}
                                            >
                                                <Link
                                                    href={`/messages/${user.id}`}
                                                    className="flex items-center gap-3 flex-1 min-w-0"
                                                >
                                                    <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                                                        <span className="text-red-700 font-semibold text-sm">
                                                            {user.name.charAt(0).toUpperCase()}
                                                        </span>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center justify-between">
                                                            <span
                                                                className={`text-sm font-medium truncate ${
                                                                    isActive ? 'text-red-700' : 'text-gray-900'
                                                                }`}
                                                            >
                                                                {user.name}
                                                            </span>
                                                            {unread_count > 0 && (
                                                                <span className="ml-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-600 text-white text-xs font-bold shrink-0">
                                                                    {unread_count}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-400 truncate mt-0.5">
                                                            {last_message?.message ??
                                                                (last_message?.attachment_type ? '📎 Attachment' : '—')}
                                                        </p>
                                                    </div>
                                                </Link>

                                                
                                                <button
                                                    onClick={() => setDeleteContactTarget(user)}
                                                    className="opacity-0 group-hover/contact:opacity-100 transition p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-500 shrink-0"
                                                    title="Delete conversation"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        
                        <div className="flex w-full flex-1 flex-col min-w-0 min-h-0">
                            
                            <div className="flex items-center justify-between gap-2 px-2 sm:px-4 py-2 sm:py-3 border-b border-gray-200 bg-white">
                                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                                    <Link
                                        href={"/messages"}
                                        className="text-gray-400 hover:text-gray-600 transition"
                                        title="Back"
                                    >
                                        <ArrowLeft size={18} />
                                    </Link>
                                    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                                        <span className="text-red-700 font-semibold text-sm">
                                            {contact.name.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">{contact.name}</p>
                                        <p className="text-xs text-gray-400 truncate" aria-live="polite">
                                            <span className="hidden sm:inline">{contact.email} · </span>{socketConnected ? 'Live' : 'Auto-sync'}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => {
                                        if (confirm('Delete this entire conversation?')) {
                                            router.delete(`/api/message-conversations/${contact.id}`);
                                        }
                                    }}
                                    aria-label="Delete conversation"
                                    title="Delete conversation"
                                    className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-md text-xs text-gray-500 hover:bg-red-50 hover:text-red-600 transition sm:px-2"
                                >
                                    <Trash2 size={14} />
                                    <span className="hidden sm:inline">Delete conversation</span>
                                </button>
                            </div>

                            
                            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 sm:px-4 py-3 sm:py-4">
                                {groupedMessages.length === 0 && (
                                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                                        No messages yet. Say hello!
                                    </div>
                                )}

                                {groupedMessages.map(({ date, items }) => (
                                    <div key={date}>
                                        <div className="flex items-center gap-2 my-4">
                                            <div className="flex-1 h-px bg-gray-100" />
                                            <span className="text-xs text-gray-400 shrink-0">{date}</span>
                                            <div className="flex-1 h-px bg-gray-100" />
                                        </div>

                                        {items.map((msg) => {
                                            const isOwn = msg.sender_id === authUser?.id;
                                            return (
                                                <div
                                                    key={msg.id}
                                                    id={`message-${msg.id}`}
                                                    className={`group flex items-end gap-2 mb-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
                                                >
                                                    
                                                    <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0 self-end mb-1">
                                                        <span className="text-gray-600 font-medium text-xs">
                                                            {(isOwn ? authUser?.name : contact.name)
                                                                ?.charAt(0)
                                                                .toUpperCase()}
                                                        </span>
                                                    </div>

                                                    
                                                    <div
                                                        className={`min-w-0 max-w-[calc(100%_-_2.25rem)] sm:max-w-xs lg:max-w-md flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                                                    >
                                                        {msg.parent && (
                                                            <div
                                                                className={`text-xs px-3 py-1.5 rounded-t-lg mb-0.5 border-l-2 ${
                                                                    isOwn
                                                                        ? 'bg-red-50 border-red-300 text-red-700'
                                                                        : 'bg-gray-100 border-gray-300 text-gray-500'
                                                                }`}
                                                            >
                                                                <span className="font-medium">
                                                                    {msg.parent.sender?.name ?? 'Unknown'}
                                                                </span>
                                                                <p className="truncate">
                                                                    {msg.parent.message ?? '📎 Attachment'}
                                                                </p>
                                                            </div>
                                                        )}

                                                        <div
                                                            className={`px-3 py-2 rounded-2xl text-sm ${msg.parent ? 'rounded-tl-none' : ''} ${
                                                                isOwn
                                                                    ? 'bg-red-600 text-white rounded-br-sm'
                                                                    : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                                                            }`}
                                                        >
                                                            {msg.message && (
                                                                <p className="whitespace-pre-wrap break-words">
                                                                    {msg.message}
                                                                </p>
                                                            )}

                                                            {msg.attachment && msg.attachment_type === 'image' && (
                                                                <a
                                            href={`/api/message-attachments/${msg.id}`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                >
                                                                    <img
                                                                        src={`/api/message-attachments/${msg.id}`}
                                                                        alt={msg.original_name ?? 'image'}
                                                                        className="mt-1 max-w-[200px] rounded-lg cursor-pointer"
                                                                        onError={(e) => {
                                                                            (e.target as HTMLImageElement).style.display =
                                                                                'none';
                                                                        }}
                                                                    />
                                                                </a>
                                                            )}

                                                            {msg.attachment && msg.attachment_type === 'document' && (
                                                                <a
                                            href={`/api/message-attachments/${msg.id}`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className={`flex items-center gap-2 mt-1 text-xs underline ${
                                                                        isOwn ? 'text-red-100' : 'text-indigo-600'
                                                                    }`}
                                                                >
                                                                    <FileText size={14} />
                                                                    {msg.original_name ?? 'Download file'}
                                                                </a>
                                                            )}

                                                            <span
                                                                className={`text-[10px] mt-1 block ${isOwn ? 'text-red-200' : 'text-gray-400'}`}
                                                            >
                                                                {formatTime(msg.created_at)}
                                                            </span>
                                                        </div>
                                                        <div
                                                            className="flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition"
                                                        >
                                                            <button
                                                                onClick={() => setReplyTo(msg)}
                                                                className="min-h-9 min-w-9 p-2 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                                title="Reply"
                                                                aria-label="Reply to message"
                                                            >
                                                                <Reply size={14} />
                                                            </button>
                                                            <button
                                                                onClick={() => setDeleteTarget(msg)}
                                                                className="min-h-9 min-w-9 p-2 rounded hover:bg-gray-100 text-gray-400 hover:text-red-600"
                                                                title="Delete"
                                                                aria-label="Delete message"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                                <div ref={bottomRef} />
                            </div>

                            
                            {replyTo && (
                                <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border-t border-red-100 text-sm">
                                    <Reply size={14} className="text-red-400 shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <span className="font-medium text-red-700">
                                            {replyTo.sender?.name ?? 'You'}
                                        </span>
                                        <p className="text-gray-500 truncate">
                                            {replyTo.message ?? '📎 Attachment'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setReplyTo(null)}
                                        className="text-gray-400 hover:text-gray-600"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            )}

                            
                            {attachment && (
                                <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 border-t border-gray-200 text-sm text-gray-600">
                                    <Paperclip size={14} className="shrink-0" />
                                    <span className="truncate flex-1">{attachment.name}</span>
                                    <button
                                        onClick={() => {
                                            setAttachment(null);
                                            if (fileInputRef.current) {
                                                fileInputRef.current.value = '';
                                            }
                                        }}
                                        className="text-gray-400 hover:text-gray-600"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            )}

                            
                            <form
                                onSubmit={handleSend}
                                className="relative flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 sm:py-3 border-t border-gray-200 bg-white"
                            >
                                
                                {showEmojiPicker && (
                                    <div
                                        ref={emojiPickerRef}
                                        className="absolute bottom-full left-4 mb-2 z-20 shadow-lg rounded-lg overflow-hidden"
                                    >
                                        {/* @ts-expect-error emoji-picker-element is a web component */}
                                        <emoji-picker></emoji-picker>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setShowEmojiPicker((v) => !v)}
                                    className={`flex min-h-10 min-w-9 items-center justify-center rounded text-gray-400 hover:text-yellow-500 transition ${showEmojiPicker ? 'text-yellow-500' : ''}`}
                                    title="Emoji"
                                >
                                    <Smile size={18} />
                                </button>

                                <label
                                    className="flex min-h-10 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded text-gray-400 hover:text-gray-600 transition"
                                    title="Attach file"
                                >
                                    <Paperclip size={18} />
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        className="hidden"
                                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
                                        onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
                                    />
                                </label>

                                <input
                                    ref={textInputRef}
                                    type="text"
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder={`Message ${contact.name}…`}
                                    className="min-w-0 flex-1 rounded-full border border-gray-300 px-3 sm:px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            void handleSend(e as unknown as React.SubmitEvent<HTMLFormElement>);
                                        }
                                    }}
                                />

                                <button
                                    type="submit"
                                    disabled={sending || (!text.trim() && !attachment)}
                                    className="flex min-h-10 min-w-10 shrink-0 items-center justify-center p-2 bg-red-600 text-white rounded-full hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    title="Send"
                                >
                                    <Send size={16} />
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 p-6">
                        <h3 className="text-base font-semibold text-gray-900 mb-1">Delete message</h3>
                        <p className="text-sm text-gray-500 mb-4">Choose how to remove this message.</p>
                        <div className="flex flex-col gap-2">
                            <button
                                onClick={() => handleDelete(deleteTarget, 'me')}
                                className="w-full px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition text-left"
                            >
                                <strong>Delete for me</strong>
                                <span className="block text-xs text-gray-400">Only removes it from your view.</span>
                            </button>
                            {deleteTarget.sender_id === authUser?.id && (
                                <button
                                    onClick={() => handleDelete(deleteTarget, 'everyone')}
                                    className="w-full px-4 py-2 text-sm text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 transition text-left"
                                >
                                    <strong>Delete for everyone</strong>
                                    <span className="block text-xs text-red-200">Removes it for both participants.</span>
                                </button>
                            )}
                        </div>
                        <button
                            onClick={() => setDeleteTarget(null)}
                            className="mt-3 w-full px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            
            {deleteContactTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 p-6">
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            Remove conversation with {deleteContactTarget.name}?
                        </h3>
                        <p className="text-sm text-gray-500 mb-4">
                            This clears the entire thread from your view and removes them from your list.
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setDeleteContactTarget(null)}
                                className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setDeleteContactTarget(null);
                                    router.delete(
                                        `/api/message-conversations/${deleteContactTarget.id}`,
                                    );
                                }}
                                className="px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700 transition"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            
            {showNewChat && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">New Message</h3>
                        <form onSubmit={handleStartChat}>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Select person</label>
                            <select
                                value={selectedUserId}
                                onChange={(e) => setSelectedUserId(e.target.value)}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                                required
                            >
                                <option value="" disabled>
                                    Choose a person…
                                </option>
                                {all_users.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name}
                                    </option>
                                ))}
                            </select>
                            <div className="flex justify-end gap-2 mt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowNewChat(false)}
                                    className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 text-sm text-white bg-red-600 rounded-md hover:bg-red-700 transition"
                                >
                                    Start chat
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
