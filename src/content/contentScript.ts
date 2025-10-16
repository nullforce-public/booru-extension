import { GetEagleMessage, IBackgroundMessage, sendBackgroundMessage } from "../shared/backgroundMessage";
import { ISettings, getSettings } from "../shared/settings.ts";

function getEagleBaseUrl(settings: ISettings): string {
    const DEFAULT_EAGLE_PORT = 41595;
    const MIN_EAGLE_PORT = 1024; // exclude privileged ports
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

function getEagle(): void {
    const message: GetEagleMessage = {
        action: "getEagle",
        data: {}
    }

    console.log("nfDerpi: Getting Eagle");
    sendBackgroundMessage(message);
}

async function isInEagle(name: string, website: string): Promise<boolean> {
    const settings = await getSettings();

    console.log(`nfDerpi: Checking Eagle for ${name}, ${website}`);

    const baseUrl = getEagleBaseUrl(settings as ISettings);
    const url = `${baseUrl}/api/item/list?name=${encodeURIComponent(name)}&token=${settings.eagleApiToken}`;
    const response = await fetch(url, { method: "GET" });
    const json = await response.json();

    console.log(`nfDerpi: ${url}`);

    if (json.status === "success") {
        for (const item of json.data) {
            console.log(`nfDerpi: Eagle item: ${item.name} ${item.url}`);
            if (item.url === website) {
                return true;
            }
        }
    }

    return false;
}

async function addToEagleFromURL(
    url: string,
    name: string,
    website: string,
    tags: string[],
    annotation: string,
    folder: string | undefined = undefined): Promise<void> {

    console.log("nfDerpi: Checking if image is already in Eagle..." + name + " " + website);
    if (await isInEagle(name, website)) {
        console.log("nfDerpi: Already in Eagle");
        return;
    }

    console.log("nfDerpi: Adding to Eagle");
    const message: IBackgroundMessage = {
        action: "addToEagleFromUrl",
        data: JSON.stringify({
            url: url,
            name: name,
            website: website,
            tags: tags,
            annotation: annotation,
            folder: folder
        })
    };
    sendBackgroundMessage(message);
}

function formatLabelAndTextParagraph(label: string, text: string) {
    const paragraphElement = document.createElement("p");
    const strongElement = document.createElement("strong");
    const strongTextNode = document.createTextNode(label);
    const textNode = document.createTextNode(text);

    // assemble
    strongElement.appendChild(strongTextNode);
    paragraphElement.appendChild(strongElement);
    paragraphElement.appendChild(textNode);

    return paragraphElement;
}

function isShowImagePage() {
    const hasImagesInUri = document.location.href.includes("images");
    const hasSearchInUri = document.location.href.includes("search");
    const imageShowContainer = document.querySelector("div.image-show-container");
    const isShowImagePage = !hasSearchInUri && (hasImagesInUri || (imageShowContainer != null));
    console.log("nfDerpi: Is show image page: " + isShowImagePage);
    return isShowImagePage;
}

function getSiteTag(): string | undefined {
    switch (document.location.hostname) {
        case "derpibooru.org":
            return "site:derpibooru";
        case "manebooru.art":
            return "site:manebooru";
        case "ponerpics.org":
            return "site:ponerpics";
        case "ponybooru.org":
            return "site:ponybooru";
        case "twibooru.org":
            return "site:twibooru";
        case "tantabus.ai":
            return "site:tantabus";
    }
    return undefined;
}

function getSitePrefix(): string {
    switch (document.location.hostname) {
        case "derpibooru.org":
            return "";
        case "manebooru.art":
            return "mb";
        case "ponerpics.org":
            return "pp";
        case "ponybooru.org":
            return "pb";
        case "twibooru.org":
            return "tb";
        case "tantabus.ai":
            return "tbai";
    }
    return "";
}

function getTags(element: HTMLElement, settings?: ISettings): string[] {
    const keywordsMeta = document.querySelector("meta[name='keywords']") as HTMLMetaElement;
    const tags = keywordsMeta
        ? keywordsMeta.content
        : element.getAttribute("data-image-tag-aliases") || "";
    const tagArray = tags.split(", ").sort();
    let excludedTags = ["小马"];
    if (settings && Array.isArray(settings.excludeTags)) {
        excludedTags = excludedTags.concat(settings.excludeTags);
    }
    const filteredTags = tagArray.filter(x => !excludedTags.includes(x));
    const siteTag = getSiteTag();

    if (siteTag) {
        return [siteTag, ...filteredTags];
    }

    return filteredTags;
}

function getArtistTags(tags: string[]) {
    // const artistTags = tags.match("artist:[^,]*");
    const artistTags = tags.filter(tag => tag.startsWith("artist:"));
    console.log("nfDerpi: Artist tags: " + artistTags);
    return artistTags;
}

function getMatchTags(tags: string[], matchArray: string[]) {
    const matchTags = tags.filter(x => matchArray.includes(x));
    console.log("nfDerpi: Match tags: " + matchTags);
    return matchTags;
}

function getTitle(element: HTMLElement) {
}

function getImageId(element: HTMLElement) {
    const id = getSitePrefix() + element.getAttribute("data-image-id");
    return id;
}

function getImageUri(element: HTMLElement): string | undefined {
    const dataUris = element.getAttribute("data-uris");

    if (dataUris) {
        const uris = JSON.parse(dataUris);
        const fullUri = uris.full.startsWith("http") ? uris.full : document.location.origin + uris.full;
        return fullUri;
    }

    return undefined;
}

function getBooruUrl() {
    const booruUrl = document.location.origin + document.location.pathname;
    return booruUrl;
}

function getEagleImageUrl(id: number): string {
    // list of hostnames that use the standard format
    const standardHostnames = [
        "derpibooru.org",
        "tantabus.ai",
    ];

    if (standardHostnames.includes(document.location.hostname)) {
        return `${document.location.origin}/images/${id}`;
    }

    return `${document.location.origin}/${id}`;
}

function getImageSource(element: HTMLElement) {
    const source = element.getAttribute("data-source-url");
    return source;
}

function getImageDescription(imageContainer: HTMLElement) {
    const descriptionLines: string[] = [];

    descriptionLines.push(`Booru: ${getBooruUrl()}`);

    const sourceUri = getImageSource(imageContainer);
    if (sourceUri) {
        descriptionLines.push(`Source: ${sourceUri}`);
    }

    const descriptionContainer = document.querySelector("div.image-description__text");

    if (descriptionContainer) {
        const descriptionElements = descriptionContainer.children;
        if (descriptionElements.length > 0) {
            descriptionLines.push("-----")
        }
        for (const node of descriptionElements) {
            descriptionLines.push(node.textContent || "");
        }

        const links = document.querySelectorAll("div.image-description__text a") as NodeListOf<HTMLAnchorElement>;
        for (const link of links) {
            descriptionLines.push(link.href);
        }
    }

    // 2024-11-02
    const descriptionContainer2 = document.querySelector("div.image-description");

    if (descriptionContainer2) {
        const paragraphs = descriptionContainer2.querySelectorAll("div.paragraph");
        if (paragraphs.length > 0) {
            descriptionLines.push("-----")
        }
        for (const paragraph of paragraphs) {
            descriptionLines.push(paragraph.textContent || "");
        }

        const links = descriptionContainer2.querySelectorAll("a") as NodeListOf<HTMLAnchorElement>;
        for (const link of links) {
            descriptionLines.push(link.href);
        }
    }

    return descriptionLines.join("\n");
}

function getDerpibooruUrlFromElsewhere(): string {
    const links = document.querySelectorAll("a.block__list__link") as NodeListOf<HTMLAnchorElement>;

    for (const link of links) {
        if (link.href.includes("derpibooru.org/images/")) {
            console.log(`nfDerpi: Found derpibooru link: ${link.href}`);
            return link.href;
        }
    }

    console.log("nfDerpi: No derpibooru link found");

    return "";
}

function getDerpibooruImageIdFromUrl(url: string): string | undefined {
    const match = url.match(/derpibooru\.org\/images\/(\d+)/);

    if (match && match[1]) {
        return match[1];
    }

    return undefined;
}

async function modifyShowImagePage(settings: ISettings): Promise<void> {
    const imageContainer = document.querySelector("div.image-show-container") as HTMLDivElement;
    const id = getImageId(imageContainer);
    const tags = getTags(imageContainer, settings);
    const uri = getImageUri(imageContainer);
    const source = getBooruUrl();
    const description = getImageDescription(imageContainer);

    // Add tags to header
    const header = document.querySelector("div.block.block__header");
    const artistTags = getArtistTags(tags);
    const matchTags = getMatchTags(tags, settings.headerTags);

    if (header) {
        if (settings.showArtist && artistTags) {
            const artistParagraph = formatLabelAndTextParagraph(
                "Artist: ",
                artistTags.join(", "));
            header.appendChild(artistParagraph);
        }

        if (settings.showTags && matchTags) {
            const tagsParagraph = formatLabelAndTextParagraph(
                "Tags: ",
                matchTags.join(", "));
            header.appendChild(tagsParagraph);
        }
    } else {
        console.warn("nfDerpi: No header found with class block block__header");
    }

    if (settings.eagleEnabled && uri) {
        let isInDerpibooru = false;

        // If we are on a different booru, try to find the derpibooru link
        if (!document.location.hostname.includes("derpibooru.org")) {
            const derpibooruUrl = getDerpibooruUrlFromElsewhere();
            const derpibooruId = getDerpibooruImageIdFromUrl(derpibooruUrl);

            if (derpibooruId) {
                console.group("Check if in Eagle via derpibooru");
                console.log("nfDerpi: Found derpibooru id: " + derpibooruId);
                if (await isInEagle(derpibooruId, derpibooruUrl)) {
                    isInDerpibooru = true;
                    console.log(`nfDerpi: Image is already in Eagle via derpibooru.org/${derpibooruId}`);
                }
                console.groupEnd();
            }
        }

        if (settings.eagleDownloadButton) {
            // Add save to Eagle button
            const links = document.querySelector("div.flex.flex--wrap.image-metabar");
            if (links) {
                const strechedMobileLinks = document.createElement("div");
                strechedMobileLinks.classList.add("stretched-mobile-links");
                const eagleButton = document.createElement("a");
                eagleButton.title = "Save to Eagle";

                if (isInDerpibooru) {
                    eagleButton.style.cssText = "color: cyan;";
                } else if (await isInEagle(id, source)) {
                    eagleButton.style.cssText = "color: limegreen;";
                } else {
                    eagleButton.style.cssText = "";
                }

                eagleButton.onclick = function () {
                    addToEagleFromURL(uri, id || "image", source, tags, description);
                    eagleButton.style.cssText = "color: limegreen;";
                };
                const iconNode = document.createElement("i");
                iconNode.classList.add("fa", "fa-download");
                const textNode = document.createTextNode(" Eagle");

                // assemble
                strechedMobileLinks.appendChild(eagleButton);
                eagleButton.appendChild(iconNode);
                eagleButton.appendChild(textNode);

                links.appendChild(strechedMobileLinks);
            }
        }

        if (settings.eagleDownloadFavorite) {
            // Add to Eagle on Fave
            const faveLink = document.querySelector("a.interaction--fave") as HTMLAnchorElement;
            if (faveLink) {
                console.log("nfDerpi: Found fave link");
                faveLink.onclick = function () {
                    addToEagleFromURL(uri, id || "image", source, tags, description);
                }
            }
        }

        if (settings.eagleAutoSave) {
            // Add to Eagle on Load
            addToEagleFromURL(uri, id || "image", source, tags, description);
        }
    }

    console.group("Image info");
    console.log("nfDerpi: Tags: " + tags);
    console.log("nfDerpi: URI: " + uri);
    console.log("nfDerpi: Description: " + description);
    console.groupEnd();
}

async function modifyPage(settings: ISettings): Promise<void> {
    // Every image is within a media-box
    // Notes: There's a data-image-id field and a style field
    // We add a green border to the style for matching tags
    const mediaBoxes = document.querySelectorAll("div.media-box") as NodeListOf<HTMLDivElement>;

    console.groupCollapsed("nfDerpi: Modifying page media boxes");
    console.log(`nfDerpi: Elements: ${mediaBoxes} (count: ${mediaBoxes.length})`);

    for (const mediaBox of mediaBoxes) {
        const imageId = mediaBox.getAttribute("data-image-id") || mediaBox.getAttribute("data-post-id");
        const contentContainer = mediaBox.querySelector("div.media-box__content") as HTMLDivElement;

        console.groupCollapsed(`nfDerpi: Media box for image ${imageId}`);
        console.log(`nfDerpi: id: ${imageId}, content: ${JSON.stringify(contentContainer)}`);

        // Have we downloaded this image already?
        if (settings.eagleEnabled && imageId) {
            console.log(`nfDerpi: Checking if image is already in Eagle...${imageId}`);
            const booruUrl = getEagleImageUrl(Number(imageId));
            if (await isInEagle(getSitePrefix() + imageId, booruUrl)) {
                console.log(`nfDerpi: Image is already in Eagle via ${booruUrl}`);

                const header = mediaBox.querySelector("div.media-box__header") as HTMLDivElement;

                if (header) {
                    header.style.color = "limegreen";
                }
            }
        }

        const imageContainer = contentContainer.querySelector("div.image-container") as HTMLDivElement;
        console.log(`nfDerpi: Image container: ${JSON.stringify(imageContainer)}`);
        if (imageContainer) {
            const tags = getTags(imageContainer, settings);
            const artistTags = getArtistTags(tags);
            const matchTags = getMatchTags(tags, settings.headerTags);
            const highlightTags = getMatchTags(tags, settings.highlightTags);

            const parent = contentContainer.parentElement;
            if (parent) {
                let target = parent;

                // Get the header
                const header = parent.querySelector("div.media-box__header") as HTMLDivElement;

                if (header) {
                    target = header;
                    if (settings.showArtist || settings.showTags) {
                        header.style.minHeight = "75px";
                        header.style.maxHeight = "75px";

                        header.parentElement.style.maxHeight = "none";
                    }
                }

                if (settings.showArtist && artistTags) {
                    const artistParagraph = formatLabelAndTextParagraph(
                        "Artist: ",
                        artistTags.join(", "));
                    target.appendChild(artistParagraph);
                }

                if (settings.showTags && matchTags) {
                    const tagsParagraph = formatLabelAndTextParagraph(
                        "Tags: ",
                        matchTags.join(", "));
                    target.appendChild(tagsParagraph);
                }
            }

            const highlight = highlightTags.length > 0;
            if (highlight) {
                contentContainer.style.border = `2px solid ${settings.color}`;
                contentContainer.style.boxSizing = "border-box";
            }
        }

        console.groupEnd();
    }

    console.groupEnd();
}

export async function main(): Promise<void> {
    getEagle();
    const settings = await getSettings();
    console.log("nfDerpi: Settings: " + JSON.stringify(settings));
    if (isShowImagePage()) {
        modifyShowImagePage(settings);
    } else {
        modifyPage(settings);
    }
}

main();
