const LOGGING_ENABLED = true;
const LOGGING_PREFIX = "nfDerpi: ";

export function log(message: string): void {
    if (LOGGING_ENABLED) {
        console.log(LOGGING_PREFIX + message);
    }
}

export function error(message: string, errorObj?: any): void {
    if (LOGGING_ENABLED) {
        if (errorObj) {
            console.error(LOGGING_PREFIX + message, errorObj);
        } else {
            console.error(LOGGING_PREFIX + message);
        }
    }
}

export function warn(message: string): void {
    if (LOGGING_ENABLED) {
        console.warn(LOGGING_PREFIX + message);
    }
}

export function info(message: string): void {
    if (LOGGING_ENABLED) {
        console.info(LOGGING_PREFIX + message);
    }
}

export function debug(message: string): void {
    if (LOGGING_ENABLED) {
        console.debug(LOGGING_PREFIX + message);
    }
}

export function table(data: any): void {
    if (LOGGING_ENABLED) {
        console.table(LOGGING_PREFIX + data);
    }
}

export function group(message: string): void {
    if (LOGGING_ENABLED) {
        console.group(LOGGING_PREFIX + message);
    }
}

export function groupCollapsed(message: string): void {
    if (LOGGING_ENABLED) {
        console.groupCollapsed(LOGGING_PREFIX + message);
    }
}

export function groupEnd(): void {
    if (LOGGING_ENABLED) {
        console.groupEnd();
    }
}

// Create a namespace object for logging with prefixed methods
export const logging = {
    log,
    error,
    warn,
    info,
    debug,
    table,
    group,
    groupCollapsed,
    groupEnd
};
