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

chrome.runtime.onMessage.addListener(async function (request: IBackgroundMessage) {
    console.log(`nfDerpi background onMessage: ${request}`);

    // Get settings
    const settings = await getSettings();
    const baseUrl = getEagleBaseUrl(settings);

    switch (request.action) {
        case "addToEagleFromUrl": addToEagleFromUrl(request, baseUrl); break;
        case "getEagle": getEagle(settings.eagleApiToken, baseUrl); break;
    }
});

function addToEagleFromUrl(request: any, baseUrl: string): void {
    console.log("nfDerpi: BG addToEagleFromUrl");
    fetch(`${baseUrl}/api/item/addFromURL`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: request.data
    }).then(response => console.log(response))
        .catch(error => console.log("nfDerpi Error: ", error));
}

/**
 * Readies the Eagle API for use. Calling the info endpoint will warm up the API.
 * @param eagleApiToken The Eagle API token to use.
 */
function getEagle(eagleApiToken: string, baseUrl: string): void {
    console.log("nfDerpi: BG getEagle");
    const url = `${baseUrl}/api/application/info?token=${eagleApiToken}`
    fetch(url).then(response => response.json());
}
