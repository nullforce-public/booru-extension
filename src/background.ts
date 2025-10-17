import { IBackgroundMessage } from "./shared/backgroundMessage";
import { getSettings, ISettings } from "./shared/settings";

function getEagleBaseUrl(settings: ISettings): string {
    const DEFAULT_EAGLE_PORT = 41595;
    const MIN_EAGLE_PORT = 1024;
    const MAX_EAGLE_PORT = 65535;
    const PROTOCOL_HTTP = "http";
    const PROTOCOL_HTTPS = "https";

    const protocol = settings.eagleUseHttps ? PROTOCOL_HTTPS : PROTOCOL_HTTP;
    const configuredPort = settings.eagleApiPort;
    const port = (typeof configuredPort === 'number'
        && Number.isFinite(configuredPort)
        && Number.isInteger(configuredPort)
        && configuredPort >= MIN_EAGLE_PORT
        && configuredPort <= MAX_EAGLE_PORT)
        ? configuredPort
        : DEFAULT_EAGLE_PORT;
    return `${protocol}://localhost:${port}`;
}

chrome.runtime.onInstalled.addListener(() => {
    // When the extension is first installed or updated, set default options
    console.log("nfDerpi: Default options set.");
});

chrome.runtime.onMessage.addListener((request: IBackgroundMessage, sender, sendResponse) => {
    console.log("nfDerpi background onMessage:", request);

    // Wrap in async function to allow use of await
    (async () => {
        // Get settings
        const settings = await getSettings();
        const baseUrl = getEagleBaseUrl(settings);

        console.log("nfDerpi: BG message", settings, baseUrl);

        switch (request.action) {
            case "addToEagleFromUrl": await addToEagleFromUrl(request, baseUrl); break;
            case "getEagle": await getEagle(settings.eagleApiToken, baseUrl); break;
            case "isInEagle":
                {
                    const { name, website } = request.data || {};
                    try {
                        const inEagle = await isInEagleBackground(name, website, settings.eagleApiToken, baseUrl);
                        sendResponse({ ok: true, inEagle });
                    } catch (error) {
                        console.error("nfDerpi Error (isInEagle BG):", error);
                        sendResponse({ ok: false, error: String(error) });
                    }
                }
                break;
        }
    })();

    return true; // Indicate that we will send a response asynchronously
});

async function addToEagleFromUrl(request: IBackgroundMessage, baseUrl: string): Promise<void> {
    console.log("nfDerpi: BG addToEagleFromUrl", request, baseUrl);
    try {
        const response = await fetch(`${baseUrl}/api/item/addFromURL`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: request.data
        });
        console.log("nfDerpi: addFromURL response", response.status, response.statusText);
    } catch (error) {
        console.error("nfDerpi Error (addToEagleFromUrl):", error);
    }
}

/**
 * Readies the Eagle API for use. Calling the info endpoint will warm up the API.
 * @param eagleApiToken The Eagle API token to use.
 */
async function getEagle(eagleApiToken: string, baseUrl: string): Promise<void> {
    console.log("nfDerpi: BG getEagle");
    const url = `${baseUrl}/api/application/info?token=${eagleApiToken}`;
    try {
        const response = await fetch(url);
        // Warm up the API by consuming JSON; ignore content
        try { await response.json(); } catch { /* ignore parse errors */ }
    } catch (error) {
        console.error("nfDerpi Error (getEagle):", error);
    }
}

/**
 * Background check whether an item exists in Eagle by name and exact website URL.
 */
async function isInEagleBackground(name: string, website: string, eagleApiToken: string, baseUrl: string): Promise<boolean> {
    if (!name || !website) {
        return false;
    }
    try {
        const url = `${baseUrl}/api/item/list?name=${encodeURIComponent(name)}&token=${eagleApiToken}`;
        const response = await fetch(url, { method: "GET" });
        const json = await response.json();
        if (json.status === "success" && Array.isArray(json.data)) {
            for (const item of json.data) {
                if (item && item.url === website) {
                    return true;
                }
            }
        }
    } catch (error) {
        console.error("nfDerpi Error (isInEagleBackground):", error);
    }
    return false;
}
