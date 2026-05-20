import { ISettings } from "./settings";

export function getEagleBaseUrl(settings: ISettings): string {
    const DEFAULT_BASE = `http://localhost:41595`;
    // If proxy is enabled and proxyUrl looks like a valid http(s) URL, use it
    const candidate = (settings.proxyEnabled && typeof settings.proxyUrl === "string") ? settings.proxyUrl.trim() : "";
    if (candidate) {
        try {
            const url = new URL(candidate);
            if (url.protocol === "http:" || url.protocol === "https:") {
                // Normalize: remove trailing slash
                return candidate.replace(/\/+$/, "");
            }
        } catch { /* ignore invalid URL */ }
    }
    return DEFAULT_BASE;
}
