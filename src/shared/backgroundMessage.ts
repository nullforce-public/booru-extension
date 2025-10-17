export interface IBackgroundMessage {
    action:
    "getEagle"
    | "addToEagleFromUrl"
    | "isInEagle";
    data: BodyInit | any;
}

export interface AddToEagleFromUrlMessage extends IBackgroundMessage {
    action: "addToEagleFromUrl";
    data: {
        url: string;
        name: string;
        website: string;
        tags: string[];
        annotation: string;
        folder: string;
    };
}

export interface GetEagleMessage extends IBackgroundMessage {
    action: "getEagle";
    data: BodyInit | any;
}

export interface IsInEagleMessage extends IBackgroundMessage {
    action: "isInEagle";
    data: {
        name: string;
        website: string;
    };
}

export function sendBackgroundMessage(message: IBackgroundMessage) {
    chrome.runtime.sendMessage(message);
}

export function sendBackgroundMessageWithResponse<T = any>(message: IBackgroundMessage): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        try {
            chrome.runtime.sendMessage(message, (response) => {
                const lastError = chrome.runtime.lastError;
                if (lastError) {
                    reject(lastError);
                } else {
                    resolve(response as T);
                }
            });
        } catch (error) {
            reject(error);
        }
    });
}
