const recentGetRequests = new Map<string, { request: Promise<unknown>; expiresAt: number }>();

export function api<T>(path: string, init?: RequestInit): Promise<T> {
	const method = (init?.method ?? "GET").toUpperCase();
	if (method === "GET") {
		const existing = recentGetRequests.get(path);
		if (existing && existing.expiresAt > Date.now()) return existing.request as Promise<T>;

		const request = performRequest<T>(path, init);
		recentGetRequests.set(path, { request, expiresAt: Date.now() + 300 });
		void request.finally(() => {
			window.setTimeout(() => {
				if (recentGetRequests.get(path)?.request === request) recentGetRequests.delete(path);
			}, 300);
		}).catch(() => undefined);
		return request;
	}

	// A mutation can change any screen's data, so the next read always goes to the API.
	recentGetRequests.clear();
	return performRequest<T>(path, init);
}

async function performRequest<T>(path: string, init?: RequestInit): Promise<T> {
	const headers = new Headers(init?.headers);
	if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}
	const response = await fetch(path, {
		...init,
		credentials: "same-origin",
		headers,
	});

	if (!response.ok) {
		const body = await response.json().catch(() => ({}));
		throw new Error(body.error || `${init?.method ?? "GET"} ${path} failed (${response.status})`);
	}

	return response.status === 204
		? (undefined as T)
		: (response.json() as Promise<T>);
}
