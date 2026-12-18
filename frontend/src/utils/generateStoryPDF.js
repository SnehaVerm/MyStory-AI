import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { getPrivatePageImage } from "../services/storyService.js";

// Convert normal or private image into JPEG data
const loadImage = async (source) => {
    if (!source) return null;

    let bitmap = null;

    try {
        let blob;

        // Retrieve personalized private image
        if (typeof source === "object" && source.isPrivate) {

            blob = await getPrivatePageImage(
                source.storyId,
                source.pageNumber
            );

        } else {

            // Retrieve normal Cloudinary image
            const response = await fetch(source, {
                signal: AbortSignal.timeout(20000)
            });

            if (!response.ok) {
                throw new Error("Image loading failed");
            }

            blob = await response.blob();
        }

        if (!blob.type?.startsWith("image/")) {
            throw new Error("Invalid image response");
        }

        bitmap = await createImageBitmap(blob);

        const canvas = document.createElement("canvas");

        canvas.width = bitmap.width;
        canvas.height = bitmap.height;

        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);

        return {
            data: canvas.toDataURL("image/jpeg", 0.85),
            width: bitmap.width,
            height: bitmap.height
        };

    } catch (error) {

        console.warn("PDF image skipped:", error.message);
        return null;

    } finally {

        if (bitmap) {
            bitmap.close();
        }

    }
};

export const generateStoryPDF = async (story) => {

    if (!story?.pages?.length) {
        throw new Error("Story content is unavailable.");
    }

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 20;
    const contentWidth = pageWidth - margin * 2;

    let missingImages = 0;

    // Add image with original aspect ratio
    const addImage = async (url, y, maxHeight) => {

        if (!url) return y;

        const image = await loadImage(url);

        if (!image) {
            missingImages++;
            return y;
        }

        const scale = Math.min(
            contentWidth / image.width,
            maxHeight / image.height
        );

        const width = image.width * scale;
        const height = image.height * scale;

        doc.addImage(
            image.data,
            "JPEG",
            (pageWidth - width) / 2,
            y,
            width,
            height
        );

        return y + height + 10;
    };

    // Page background
    const addBackground = () => {
        doc.setFillColor(250, 247, 255);
        doc.rect(0, 0, pageWidth, pageHeight, "F");
    };


    // Multilingual text with automatic page breaks
    const addText = async (text, y, fontSize = 12) => {
        const value = String(text || "");

        if (!value.trim()) return y;

        const font = doc.getFont();
        const textColor = doc.getTextColor();

        const element = document.createElement("div");

        Object.assign(element.style, {
            position: "fixed",
            left: "-10000px",
            top: "0",
            width: `${contentWidth * 96 / 25.4}px`,
            fontFamily: '"Nirmala UI", "Noto Sans Devanagari", "Noto Sans", Mangal, Arial, sans-serif',
            fontSize: `${fontSize}pt`,
            fontWeight: font.fontStyle === "bold" ? "700" : "400",
            lineHeight: "2",
            color: textColor,
            backgroundColor: "#faf7ff",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            letterSpacing: "normal",
            boxSizing: "border-box",
            padding: "12px 4px",
            margin: "0",
            overflow: "visible"
        });

        element.lang = {
            Hindi: "hi",
            English: "en",
            Japanese: "ja",
            French: "fr",
            Spanish: "es"
        }[story.language] || "en";

        element.textContent = value;

        document.body.appendChild(element);

        try {
            await document.fonts.ready;

            const canvas = await html2canvas(element, {
                scale: 3,
                backgroundColor: "#faf7ff",
                logging: false
            });

            const imageHeight =
                (canvas.height / canvas.width) * contentWidth;

            // Move text to the next page if needed
            if (y + imageHeight > pageHeight - 22) {
                doc.addPage();
                addBackground();
                y = 25;
            }

            // Fit unusually long text within the available page
            const availableHeight = pageHeight - 22 - y;

            const finalHeight = Math.min(
                imageHeight,
                availableHeight
            );

            const finalWidth =
                contentWidth * (finalHeight / imageHeight);

            doc.addImage(
                canvas.toDataURL("image/png"),
                "PNG",
                margin,
                y,
                finalWidth,
                finalHeight
            );

            return y + finalHeight + 5;

        } finally {
            element.remove();
        }
    };


    // =========================
    // COVER PAGE
    // =========================

    addBackground();

    doc.setFillColor(35, 15, 65);
    doc.rect(0, 0, pageWidth, 42, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(26);

    doc.text("MyStory AI", pageWidth / 2, 20, {
        align: "center"
    });

    doc.setFontSize(11);

    doc.text(
        "Your imagination. Your universe.",
        pageWidth / 2,
        30,
        { align: "center" }
    );

    let y = 58;

    doc.setTextColor(95, 35, 150);
    doc.setFont("helvetica", "bold");

    y = await addText(story.title, y, 24);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 90, 90);

    y = await addText(
        `${story.universe} | ${story.artStyle} | ${story.language}`,
        y,
        11
    );

    // Select normal or personalized cover
    const coverSource =
        story.isPersonalizedCover ||
            story.pages[0]?.isPersonalized
            ? {
                isPrivate: true,
                storyId: story._id,
                pageNumber: 1
            }
            : story.coverImage ||
            story.pages[0]?.imageUrl;

    y = await addImage(
        coverSource,
        y,
        100
    );

    doc.setFont("helvetica", "bold");
    doc.setTextColor(95, 35, 150);

    y = await addText(
        `Featuring: ${story.character?.name || "Main Character"}`,
        y,
        13
    );

    doc.setFont("helvetica", "normal");
    doc.setTextColor(50, 50, 50);

    y = await addText(story.summary, y, 12);

    // =========================
    // STORY PAGES
    // =========================

    for (const page of story.pages) {

        doc.addPage();
        addBackground();

        let pageY = 25;

        doc.setTextColor(130, 60, 190);
        doc.setFont("helvetica", "bold");

        pageY = await addText(
            `CHAPTER ${page.pageNumber}`,
            pageY,
            11
        );

        doc.setTextColor(40, 20, 65);

        pageY = await addText(page.title, pageY, 21);

        // Select normal or private page illustration
        const imageSource = page.isPersonalized
            ? {
                isPrivate: true,
                storyId: story._id,
                pageNumber: page.pageNumber
            }
            : page.imageUrl;

        pageY = await addImage(
            imageSource,
            pageY,
            105
        );

        doc.setFont("helvetica", "normal");
        doc.setTextColor(45, 45, 45);

        pageY = await addText(page.content, pageY, 12);
    }

    // =========================
    // ENDING PAGE
    // =========================

    doc.addPage();
    addBackground();

    doc.setTextColor(110, 40, 170);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(35);

    doc.text("The End", pageWidth / 2, 120, {
        align: "center"
    });

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");

    doc.text(
        "Every great story begins with imagination.",
        pageWidth / 2,
        138,
        { align: "center" }
    );

    doc.text(
        "Created with MyStory AI",
        pageWidth / 2,
        150,
        { align: "center" }
    );

    // =========================
    // PAGE NUMBERS & FOOTER
    // =========================

    const totalPages = doc.getNumberOfPages();

    for (let i = 1; i <= totalPages; i++) {

        doc.setPage(i);

        doc.setDrawColor(210, 195, 230);

        doc.line(
            margin,
            pageHeight - 16,
            pageWidth - margin,
            pageHeight - 16
        );

        doc.setFontSize(9);
        doc.setTextColor(120, 120, 120);

        doc.text(
            "MyStory AI",
            margin,
            pageHeight - 9
        );

        doc.text(
            `${i} / ${totalPages}`,
            pageWidth - margin,
            pageHeight - 9,
            { align: "right" }
        );
    }

    // Download PDF
    const fileName =
        story.title
            ?.replace(/[^a-zA-Z0-9 -]/g, "")
            .trim()
            .replace(/\s+/g, "-") || "MyStory-AI";

    doc.save(`${fileName}.pdf`);

    return { missingImages };
};