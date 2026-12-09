export type User = {
	id: number;
	name: string;
	email: string;
	role: string;
	created_at?: string;
};
export type Role = { id: number; name: string; is_admin: boolean };
export type Page = {
	id: number;
	name: string;
	route_path: string;
	icon: string;
	order: number;
};
export type Permission = {
	page_id: number;
	page_name: string;
	can_read: boolean;
	can_add: boolean;
	can_update: boolean;
	can_remove: boolean;
};
export type RoleGrid = {
	role_id: number;
	role_name: string;
	pages: Permission[];
};
export type NavPage = { name: string; route_path: string; icon: string; can_read: boolean; can_add: boolean; can_update: boolean; can_remove: boolean };
export type Activity = {
	id: number;
	description: string;
	event: string;
	actor: string;
	subject: string;
	attribute_changes?: Record<string, unknown>;
	created_at: string;
};
export type Message = {
	id: number;
	sender_id: number;
	receiver_id: number;
	message: string;
	is_read: boolean;
	created_at: string;
	sender_name: string;
};
export type Me = { user: User; role: string; is_admin: boolean; nav?: NavPage[]; unread_count: number };
