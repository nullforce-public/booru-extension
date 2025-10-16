import { IBackgroundMessage } from "./shared/backgroundMessage";
import { getSettings } from "./shared/settings";

const port = 41595;

chrome.runtime.onInstalled.addListener(() => {
    // When the extension is first installed or updated, set default options
    console.log("nfDerpi: Default options set.");
});

chrome.runtime.onMessage.addListener(async function (request: IBackgroundMessage) {
    console.log(`nfDerpi background onMessage: ${request}`);

    // Get settings
    const settings = await getSettings();

    switch (request.action) {
        case "addToEagleFromUrl": addToEagleFromUrl(request); break;
        case "getEagle": getEagle(settings.eagleApiToken); break;
    }
});

function addToEagleFromUrl(request: any): void {
    console.log("nfDerpi: BG addToEagleFromUrl");
    fetch(`http://localhost:${port}/api/item/addFromURL`, {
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
function getEagle(eagleApiToken: string): void {
    console.log("nfDerpi: BG getEagle");
    const url = `http://localhost:${port}/api/application/info?token=${eagleApiToken}`
    fetch(url).then(response => response.json());
}
